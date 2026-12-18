import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase.ts';
import { handleFirestoreError, OperationType } from './firestore-errors.ts';
import { getMwalimuHubToolUrl } from './supabase/config.ts';
import {
  DEFAULT_SITE_SETTINGS,
  PREVIEW_ARTICLES,
  PREVIEW_COURSES,
  PREVIEW_EVENTS,
  PREVIEW_OPPORTUNITIES,
  PREVIEW_PARTNERS,
  PREVIEW_PROGRAMMES,
  PREVIEW_RESOURCES,
  PREVIEW_TEAM_SLOTS,
  PREVIEW_TESTIMONIALS,
} from '../data/previewContent.ts';
import {
  BLUEPRINT_LIMITS,
  type ArticleRecord,
  type CourseRecord,
  type EventRecord,
  type Locale,
  type OpportunityRecord,
  type PageRecord,
  type PartnerRecord,
  type ProgrammeRecord,
  type ResourceRecord,
  type SiteSettingsPublic,
  type TeamMemberRecord,
  type TestimonialRecord,
} from '../types/database.ts';

const CACHE_TTL_MS = 60_000;
const responseCache = new Map<string, { ts: number; value: unknown }>();
const inFlightRequests = new Map<string, Promise<unknown>>();

async function cachedFetch<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = responseCache.get(key);
  if (hit && now - hit.ts < CACHE_TTL_MS) {
    return hit.value as T;
  }

  const pending = inFlightRequests.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const request = fetcher()
    .then((result) => {
      responseCache.set(key, { ts: Date.now(), value: result });
      inFlightRequests.delete(key);
      return result;
    })
    .catch((err) => {
      inFlightRequests.delete(key);
      throw err;
    });

  inFlightRequests.set(key, request);
  return request;
}

export function clearPublicDataCache(): void {
  responseCache.clear();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('mwalimuhub:settings-updated'));
  }
}

function generateSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now()}_${randomPart}`;
}

export function fetchPublishedPageBySlug(
  slug: string,
  options?: { includeDrafts?: boolean },
): Promise<PageRecord | null> {
  const queryFetcher = async () => {
    try {
      const constraints = options?.includeDrafts
        ? [where('slug', '==', slug), limit(1)]
        : [where('slug', '==', slug), where('status', '==', 'published'), limit(1)];
      const snap = await getDocs(query(collection(db, 'pages'), ...constraints));
      if (snap.empty) return null;
      const d = snap.docs[0];
      return { id: d.id, ...(d.data() as Omit<PageRecord, 'id'>) };
    } catch {
      return null;
    }
  };

  if (options?.includeDrafts) {
    return queryFetcher();
  }
  return cachedFetch(`page:${slug}`, queryFetcher);
}

export function fetchPublicSettings(): Promise<SiteSettingsPublic> {
  return cachedFetch('settings:public', async () => {
    try {
      const snap = await getDoc(doc(db, 'site_settings', 'public'));
      if (snap.exists()) {
        const data = snap.data() as Partial<SiteSettingsPublic>;
        return {
          ...DEFAULT_SITE_SETTINGS,
          ...data,
          externalPlatformUrl:
            (data.externalPlatformUrl ?? '').trim() ||
            DEFAULT_SITE_SETTINGS.externalPlatformUrl ||
            getMwalimuHubToolUrl(),
          externalPlatformOpenNewTab: data.externalPlatformOpenNewTab ?? true,
        };
      }
      return {
        ...DEFAULT_SITE_SETTINGS,
        externalPlatformUrl: DEFAULT_SITE_SETTINGS.externalPlatformUrl || getMwalimuHubToolUrl(),
        externalPlatformOpenNewTab: true,
      };
    } catch {
      return {
        ...DEFAULT_SITE_SETTINGS,
        externalPlatformUrl: DEFAULT_SITE_SETTINGS.externalPlatformUrl || getMwalimuHubToolUrl(),
        externalPlatformOpenNewTab: true,
      };
    }
  });
}

async function fetchCollectionWithFallback<T extends { id: string }>(
  collectionName: string,
  fallback: T[],
  options?: { includeDrafts?: boolean; maxItems?: number },
): Promise<{ items: T[]; fromDatabase: boolean }> {
  try {
    const colRef = collection(db, collectionName);
    const q = options?.includeDrafts
      ? query(colRef, limit(options.maxItems ?? 48))
      : query(colRef, where('status', '==', 'published'), limit(options?.maxItems ?? 48));

    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return { items: fallback, fromDatabase: false };
    }
    const items = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) }) as T);
    return { items, fromDatabase: true };
  } catch {
    return { items: fallback, fromDatabase: false };
  }
}

export function fetchPublishedProgrammes(options?: { includeDrafts?: boolean }) {
  if (options?.includeDrafts) {
    return fetchCollectionWithFallback<ProgrammeRecord>('programmes', PREVIEW_PROGRAMMES, options);
  }
  return cachedFetch('collection:programmes', () =>
    fetchCollectionWithFallback<ProgrammeRecord>('programmes', PREVIEW_PROGRAMMES),
  );
}

export function fetchPublishedEvents(options?: { includeDrafts?: boolean }) {
  const load = async () => {
    const res = await fetchCollectionWithFallback<EventRecord>('events', PREVIEW_EVENTS, options);
    const sorted = [...res.items].sort(
      (a, b) => new Date(a.startAt || 0).getTime() - new Date(b.startAt || 0).getTime(),
    );
    return { items: sorted, fromDatabase: res.fromDatabase };
  };
  if (options?.includeDrafts) {
    return load();
  }
  return cachedFetch('collection:events', load);
}

export function fetchPublishedArticles(options?: { includeDrafts?: boolean }) {
  const load = async () => {
    const res = await fetchCollectionWithFallback<ArticleRecord>('articles', PREVIEW_ARTICLES, options);
    const sorted = [...res.items].sort(
      (a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime(),
    );
    return { items: sorted, fromDatabase: res.fromDatabase };
  };
  if (options?.includeDrafts) {
    return load();
  }
  return cachedFetch('collection:articles', load);
}

export function fetchPublishedOpportunities(options?: { includeDrafts?: boolean }) {
  const load = async () => {
    const res = await fetchCollectionWithFallback<OpportunityRecord>(
      'opportunities',
      PREVIEW_OPPORTUNITIES,
      options,
    );
    const sorted = [...res.items].sort(
      (a, b) => new Date(a.deadline || 0).getTime() - new Date(b.deadline || 0).getTime(),
    );
    return { items: sorted, fromDatabase: res.fromDatabase };
  };
  if (options?.includeDrafts) {
    return load();
  }
  return cachedFetch('collection:opportunities', load);
}

export function fetchPublishedResources(options?: { includeDrafts?: boolean }) {
  if (options?.includeDrafts) {
    return fetchCollectionWithFallback<ResourceRecord>('resources', PREVIEW_RESOURCES, options);
  }
  return cachedFetch('collection:resources', () =>
    fetchCollectionWithFallback<ResourceRecord>('resources', PREVIEW_RESOURCES),
  );
}

export function fetchPublishedCourses(options?: { includeDrafts?: boolean }) {
  if (options?.includeDrafts) {
    return fetchCollectionWithFallback<CourseRecord>('courses', PREVIEW_COURSES, options);
  }
  return cachedFetch('collection:courses', () =>
    fetchCollectionWithFallback<CourseRecord>('courses', PREVIEW_COURSES),
  );
}

export function fetchPublishedTeam() {
  return cachedFetch('collection:team', async () => {
    const res = await fetchCollectionWithFallback<TeamMemberRecord>('team_members', PREVIEW_TEAM_SLOTS);
    const sorted = [...res.items].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return { items: sorted, fromDatabase: res.fromDatabase };
  });
}

export function fetchVerifiedPartners(): Promise<{
  items: PartnerRecord[];
  fromDatabase: boolean;
}> {
  return cachedFetch('collection:partners', async () => {
    try {
      const q = query(
        collection(db, 'partners'),
        where('status', '==', 'published'),
        where('verified', '==', true),
        limit(24),
      );
      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        return { items: PREVIEW_PARTNERS, fromDatabase: false };
      }
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PartnerRecord, 'id'>) }) as PartnerRecord)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      return { items, fromDatabase: true };
    } catch {
      return { items: PREVIEW_PARTNERS, fromDatabase: false };
    }
  });
}

export function fetchPublishedTestimonials(): Promise<{
  items: TestimonialRecord[];
  fromDatabase: boolean;
}> {
  return cachedFetch('collection:testimonials', async () => {
    try {
      const q = query(
        collection(db, 'testimonials'),
        where('status', '==', 'published'),
        where('approved', '==', true),
        limit(12),
      );
      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        return { items: PREVIEW_TESTIMONIALS, fromDatabase: false };
      }
      const items = snapshot.docs.map(
        (d) => ({ id: d.id, ...(d.data() as Omit<TestimonialRecord, 'id'>) }) as TestimonialRecord,
      );
      return { items, fromDatabase: true };
    } catch {
      return { items: PREVIEW_TESTIMONIALS, fromDatabase: false };
    }
  });
}

export interface ContactSubmissionInput {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

export async function submitContactMessage(input: ContactSubmissionInput): Promise<void> {
  const name = input.name.trim().slice(0, BLUEPRINT_LIMITS.nameMax);
  const email = input.email.trim().toLowerCase().slice(0, BLUEPRINT_LIMITS.emailMax);
  const phone = (input.phone ?? '').trim().slice(0, BLUEPRINT_LIMITS.phoneMax);
  const subject = input.subject.trim().slice(0, BLUEPRINT_LIMITS.subjectMax);
  const message = input.message.trim().slice(0, BLUEPRINT_LIMITS.messageMax);

  if (
    name.length < 2 ||
    !BLUEPRINT_LIMITS.emailPattern.test(email) ||
    subject.length < 2 ||
    message.length < BLUEPRINT_LIMITS.messageMin
  ) {
    throw new Error('VALIDATION_ERROR');
  }

  const id = generateSafeId('msg');
  const path = `contact_messages/${id}`;
  const payload: Record<string, unknown> = {
    name,
    email,
    subject,
    message,
    status: 'unread',
    createdAt: serverTimestamp(),
  };
  if (phone.length > 0) {
    payload.phone = phone;
  }

  try {
    await setDoc(doc(db, 'contact_messages', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function subscribeNewsletter(
  emailRaw: string,
  preferredLanguage: Locale,
  consentGiven: boolean,
  consentSource = 'website-form',
): Promise<{
  subscribed: boolean;
  emailDelivered: boolean;
  emailConfigured: boolean;
  message?: string;
}> {
  const email = emailRaw.trim().toLowerCase().slice(0, BLUEPRINT_LIMITS.emailMax);
  if (!consentGiven || !BLUEPRINT_LIMITS.emailPattern.test(email)) {
    throw new Error('VALIDATION_ERROR');
  }

  const safeEmailSlug = email.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `newsletter_subscribers/${safeEmailSlug}`;
  const unsubscribeToken = generateSafeId('unsub');

  try {
    await setDoc(doc(db, 'newsletter_subscribers', safeEmailSlug), {
      email,
      preferredLanguage,
      consentGiven: true,
      consentSource: consentSource.slice(0, 120),
      consentTimestamp: new Date().toISOString(),
      unsubscribeToken,
      status: 'active',
      createdAt: serverTimestamp(),
    });
    return {
      subscribed: true,
      emailDelivered: false,
      emailConfigured: false,
      message:
        'Subscription consent saved to Firestore. Automated confirmation emails require connecting an email delivery provider.',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return {
      subscribed: false,
      emailDelivered: false,
      emailConfigured: false,
    };
  }
}
