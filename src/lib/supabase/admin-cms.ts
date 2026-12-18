import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import { getApp } from 'firebase/app';
import { auth, db } from '../firebase.ts';
import { handleFirestoreError, OperationType } from '../firestore-errors.ts';
import { clearPublicDataCache } from '../public-data.ts';
import { isCmsOwnerEmail, OWNER_CMS_EMAIL, syncFirebaseUserDocuments } from './auth.ts';

export type CmsTableName =
  | 'pages'
  | 'team_members'
  | 'programmes'
  | 'partners'
  | 'articles'
  | 'courses'
  | 'opportunities'
  | 'resources'
  | 'testimonials'
  | 'events';

export type CmsStatusValue = 'draft' | 'scheduled' | 'published' | 'archived';

export interface AdminOverviewMetrics {
  totalMembers: number;
  publishedEvents: number;
  upcomingEvents: number;
  totalRegistrations: number;
  ticketsIssued: number;
  revenueReceivedKes: number;
  pendingPayments: number;
  failedPayments: number;
  pages: number;
  teamMembers: number;
  programmes: number;
  partners: number;
  verifiedPartners: number;
  articles: number;
  opportunities: number;
  resources: number;
  testimonials: number;
  events: number;
  unreadMessages: number;
  activeSubscribers: number;
  mediaAssets: number;
}

export interface RegistrationTrendPoint {
  dateKey: string;
  label: string;
  count: number;
  revenueKes: number;
}

export interface RecentRegistrationSummary {
  id: string;
  memberName: string;
  memberEmail: string;
  eventTitle: string;
  quantity: number;
  totalAmountKes: number;
  paymentStatus: string;
  status: string;
  createdAt: string;
}

export interface UpcomingEventSummary {
  id: string;
  slug: string;
  titleEn: string;
  startAt: string;
  format: string;
  capacity: number;
  registeredCount: number;
  status: string;
}

export interface AdminDirectoryUserRow {
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  preferred_language: 'en' | 'sw';
  newsletter_subscribed: boolean;
  roles: ('member' | 'admin')[];
  created_at: string;
}

export interface SiteSettingsAdminRow {
  id: string;
  organisation_name: string;
  tagline_en: string;
  tagline_sw: string;
  support_message_en: string | null;
  support_message_sw: string | null;
  mission_en: string | null;
  mission_sw: string | null;
  vision_en: string | null;
  vision_sw: string | null;
  logo_url: string | null;
  external_platform_url: string | null;
  external_platform_open_new_tab: boolean;
  contact_email: string | null;
  contact_phone: string | null;
  location_en: string | null;
  location_sw: string | null;
  social_links: Record<string, string>;
  seo_settings: Record<string, string>;
  updated_at?: string;
}

export interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'resolved';
  preferred_language?: 'en' | 'sw';
  admin_notes?: string | null;
  replied_at?: string | null;
  resolved_at?: string | null;
  created_at: string;
}

export interface NewsletterSubscriberRow {
  id: string;
  email: string;
  preferred_language: 'en' | 'sw';
  consent_given: boolean;
  consent_timestamp?: string | null;
  consent_source?: string | null;
  confirmation_sent_at?: string | null;
  last_email_error?: string | null;
  status: 'active' | 'unsubscribed';
  created_at: string;
}

export interface NewsletterCampaignRow {
  id: string;
  subject_en: string;
  subject_sw: string;
  body_en: string;
  body_sw: string;
  target_language: 'all' | 'en' | 'sw';
  status: 'draft' | 'scheduled' | 'failed' | 'sent';
  recipient_count: number;
  sent_count: number;
  failed_count: number;
  last_error: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at?: string;
}

export interface MediaAssetRow {
  id: string;
  file_name: string;
  url: string;
  media_type: 'image' | 'video' | 'document';
  alt_en: string | null;
  alt_sw: string | null;
  caption_en: string | null;
  caption_sw: string | null;
  storage_bucket: string;
  storage_path: string | null;
  is_public: boolean;
  created_at: string;
}

export interface ActivityLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AdminCouponRow {
  id: string;
  code: string;
  event_id: string;
  discount_type: 'percentage' | 'fixed_kes';
  discount_value: number;
  max_uses: number;
  used_count: number;
  expires_at: string | null;
  active: boolean;
  created_at: string;
  updated_at?: string;
}

export type TicketTierKind = 'free' | 'early-bird' | 'standard' | 'vip' | 'group';

export interface AdminTicketTypeRow {
  id: string;
  event_id: string;
  name_en: string;
  name_sw: string;
  description_en: string | null;
  description_sw: string | null;
  tier: TicketTierKind;
  price_kes: number;
  quantity_total: number;
  quantity_sold: number;
  min_quantity: number;
  max_quantity: number;
  sales_end_at: string | null;
  status: 'active' | 'paused' | 'sold-out';
  created_at: string;
}

export interface AdminRegistrationRow {
  id: string;
  event_id: string;
  user_id: string;
  ticket_type_id: string;
  quantity: number;
  total_amount_kes: number;
  payment_status: string;
  status: string;
  created_at: string;
  attendee_name: string;
  attendee_email: string;
  attendee_phone: string;
  tier_name_en: string;
  tier_kind: string;
  tickets: {
    id: string;
    ticket_code: string;
    attendee_name: string;
    check_in_status: string;
    checked_in_at: string | null;
  }[];
}

export type CheckInOutcome = 'valid' | 'invalid' | 'already-used' | 'cancelled' | 'unpaid';

export interface CheckInVerificationResult {
  result: CheckInOutcome;
  reason: string;
  ticket_id?: string;
  ticket_code?: string;
  attendee_name?: string;
  ticket_category?: string;
  payment_status?: string;
  checked_in_at?: string | null;
  scanned_at?: string;
}

export interface EventAttendanceStats {
  event_id: string;
  capacity: number;
  registered_count: number;
  confirmed_registrations: number;
  pending_registrations: number;
  cancelled_registrations: number;
  issued_tickets: number;
  checked_in_tickets: number;
  unused_valid_tickets: number;
  unpaid_tickets: number;
  cancelled_tickets: number;
  total_scan_attempts: number;
  valid_scans: number;
  already_used_scans: number;
  invalid_scans: number;
  unpaid_scans: number;
  cancelled_scans: number;
  confirmed_revenue_kes: number;
  refunded_amount_kes: number;
}

export interface AdminCheckInLogRow {
  id: string;
  ticket_id: string;
  ticket_code: string;
  attendee_name: string;
  ticket_category: string;
  result: CheckInOutcome;
  operator_id: string;
  operator_name: string;
  scanned_at: string;
}

export interface AdminPaymentRow {
  id: string;
  registration_id: string;
  user_id: string;
  event_id: string | null;
  event_title_en: string;
  attendee_name: string;
  attendee_email: string;
  provider: 'mpesa' | 'card' | 'free';
  provider_reference: string;
  gateway_checkout_id: string | null;
  mpesa_receipt_number: string | null;
  payer_phone: string | null;
  amount_kes: number;
  currency: string;
  status: 'initiated' | 'confirmed' | 'failed' | 'refunded';
  failure_reason: string | null;
  refund_amount_kes: number;
  refund_reference: string | null;
  refund_reason: string | null;
  refunded_at: string | null;
  reconciled_at: string | null;
  created_at: string;
}

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toDate' in val &&
    typeof (val as { toDate: () => Date }).toDate === 'function'
  ) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function generateSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now()}_${rand}`;
}

function generateRandomHex(length = 32): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(Math.ceil(length / 2));
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, length);
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`.slice(0, length);
}

function sanitizeOptionalFields(
  raw: Record<string, unknown>,
  forUpdate = false,
): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === undefined || v === null || v === '') {
      if (forUpdate) {
        clean[k] = deleteField();
      }
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

export function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function isSafeHttpOrRelativeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function recordAdminActivity(
  action: string,
  entityType: string,
  entityId: string,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  const actorUid = auth.currentUser?.uid;
  if (!actorUid || !isCmsOwnerEmail(auth.currentUser?.email)) return;
  const logId = generateSafeId('log');
  try {
    await setDoc(doc(db, 'activity_logs', logId), {
      actorUid,
      action: action.slice(0, 120),
      entityType: entityType.slice(0, 80),
      entityId: entityId.slice(0, 128),
      metadata,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit log
  }
}

export async function checkSupabaseSchemaReady(): Promise<{
  ready: boolean;
  message?: string;
}> {
  return { ready: true };
}

export async function bootstrapOwnerAdminIfEligible(): Promise<{
  bootstrapped: boolean;
  error?: string;
}> {
  const current = auth.currentUser;
  if (!current || !isCmsOwnerEmail(current.email)) {
    return { bootstrapped: false };
  }
  if (!current.emailVerified) {
    return {
      bootstrapped: false,
      error: 'Please verify your owner email address or sign in with Google.',
    };
  }
  try {
    await syncFirebaseUserDocuments(current);
    return { bootstrapped: true };
  } catch (err) {
    return {
      bootstrapped: false,
      error: err instanceof Error ? err.message : 'Unable to verify owner document.',
    };
  }
}

// ---------------------------------------------------------
// Bidirectional Mappers (Firestore CamelCase <-> Admin UI SnakeCase)
// ---------------------------------------------------------

function cmsDocToUiRow(table: CmsTableName, id: string, data: Record<string, unknown>): Record<string, unknown> {
  switch (table) {
    case 'pages':
      return {
        id,
        slug: data.slug ?? id,
        title_en: data.titleEn ?? '',
        title_sw: data.titleSw ?? '',
        body_en: data.bodyEn ?? '',
        body_sw: data.bodySw ?? '',
        status: data.status ?? 'draft',
        scheduled_publish_at: data.scheduledPublishAt ?? null,
        is_placeholder: Boolean(data.isPlaceholder),
        updated_at: tsToIso(data.updatedAt),
      };
    case 'team_members':
      return {
        id,
        full_name: data.name ?? '',
        role_en: data.roleEn ?? '',
        role_sw: data.roleSw ?? '',
        bio_en: data.bioEn ?? '',
        bio_sw: data.bioSw ?? '',
        photo_url: data.photoUrl ?? '',
        sort_order: Number(data.sortOrder ?? 0),
        status: data.status ?? 'draft',
        is_placeholder: Boolean(data.isPlaceholder),
        created_at: tsToIso(data.createdAt),
        updated_at: tsToIso(data.updatedAt),
      };
    case 'programmes':
      return {
        id,
        slug: data.slug ?? id,
        category: data.category ?? 'teacher-development',
        title_en: data.titleEn ?? '',
        title_sw: data.titleSw ?? '',
        summary_en: data.summaryEn ?? '',
        summary_sw: data.summarySw ?? '',
        description_en: data.descriptionEn ?? '',
        description_sw: data.descriptionSw ?? '',
        image_url: data.imageUrl ?? '',
        status: data.status ?? 'draft',
        scheduled_publish_at: data.scheduledPublishAt ?? null,
        is_placeholder: Boolean(data.isPlaceholder),
        created_at: tsToIso(data.createdAt),
        updated_at: tsToIso(data.updatedAt),
      };
    case 'partners':
      return {
        id,
        name: data.name ?? '',
        description_en: data.descriptionEn ?? '',
        description_sw: data.descriptionSw ?? '',
        logo_url: data.logoUrl ?? '',
        website_url: data.websiteUrl ?? '',
        verified: Boolean(data.verified),
        status: data.status ?? 'draft',
        sort_order: Number(data.sortOrder ?? 0),
        created_at: tsToIso(data.createdAt),
      };
    case 'events':
      return {
        id,
        slug: data.slug ?? id,
        title_en: data.titleEn ?? '',
        title_sw: data.titleSw ?? '',
        description_en: data.descriptionEn ?? '',
        description_sw: data.descriptionSw ?? '',
        organiser_name: data.organiserName ?? 'Mwalimu Hub Kenya',
        partner_name: data.partnerName ?? '',
        category: data.category ?? 'Forum',
        format: data.format ?? 'hybrid',
        start_at: data.startAt ?? new Date().toISOString(),
        end_at: data.endAt ?? null,
        registration_deadline: data.registrationDeadline ?? null,
        venue_en: data.venueEn ?? '',
        venue_sw: data.venueSw ?? '',
        agenda_en: Array.isArray(data.agendaEn) ? data.agendaEn : [],
        agenda_sw: Array.isArray(data.agendaSw) ? data.agendaSw : [],
        image_url: data.imageUrl ?? '',
        video_url: data.videoUrl ?? '',
        capacity: Number(data.capacity ?? 0),
        registered_count: Number(data.registeredCount ?? 0),
        featured: Boolean(data.featured),
        status: data.status ?? 'draft',
        scheduled_publish_at: data.scheduledPublishAt ?? null,
        ticket_summary_en: data.ticketSummaryEn ?? '',
        ticket_summary_sw: data.ticketSummarySw ?? '',
        is_placeholder: Boolean(data.isPlaceholder),
        created_at: tsToIso(data.createdAt),
        updated_at: tsToIso(data.updatedAt),
      };
    case 'articles':
      return {
        id,
        slug: data.slug ?? id,
        category: data.category ?? 'news',
        title_en: data.titleEn ?? '',
        title_sw: data.titleSw ?? '',
        excerpt_en: data.excerptEn ?? '',
        excerpt_sw: data.excerptSw ?? '',
        body_en: data.bodyEn ?? '',
        body_sw: data.bodySw ?? '',
        author_name: data.authorName ?? '',
        image_url: data.imageUrl ?? '',
        published_at: data.publishedAt ?? null,
        status: data.status ?? 'draft',
        is_placeholder: Boolean(data.isPlaceholder),
        created_at: tsToIso(data.createdAt),
        updated_at: tsToIso(data.updatedAt),
      };
    case 'courses':
      return {
        id,
        slug: data.slug ?? id,
        category: data.category ?? 'english-communication',
        title_en: data.titleEn ?? '',
        title_sw: data.titleSw ?? '',
        summary_en: data.summaryEn ?? '',
        summary_sw: data.summarySw ?? '',
        description_en: data.descriptionEn ?? '',
        description_sw: data.descriptionSw ?? '',
        instructor_name: data.instructorName ?? '',
        delivery_method: data.deliveryMethod ?? 'online-live',
        availability: data.availability ?? 'enquire',
        duration_label: data.durationLabel ?? '',
        image_url: data.imageUrl ?? '',
        enquiry_url: data.enquiryUrl ?? '',
        status: data.status ?? 'draft',
        scheduled_publish_at: data.scheduledPublishAt ?? null,
        is_placeholder: Boolean(data.isPlaceholder),
        created_at: tsToIso(data.createdAt),
        updated_at: tsToIso(data.updatedAt),
      };
    case 'opportunities':
      return {
        id,
        slug: data.slug ?? id,
        opportunity_type: data.type ?? 'call',
        title_en: data.titleEn ?? '',
        title_sw: data.titleSw ?? '',
        summary_en: data.summaryEn ?? '',
        summary_sw: data.summarySw ?? '',
        deadline: data.deadline ?? new Date().toISOString(),
        external_url: data.externalUrl ?? '',
        status: data.status ?? 'draft',
        is_placeholder: Boolean(data.isPlaceholder),
        created_at: tsToIso(data.createdAt),
        updated_at: tsToIso(data.updatedAt),
      };
    case 'resources':
      return {
        id,
        slug: data.slug ?? id,
        category: data.category ?? 'guide',
        title_en: data.titleEn ?? '',
        title_sw: data.titleSw ?? '',
        description_en: data.descriptionEn ?? '',
        description_sw: data.descriptionSw ?? '',
        file_url: data.fileUrl ?? '',
        file_type: data.fileType ?? 'PDF',
        status: data.status ?? 'draft',
        is_placeholder: Boolean(data.isPlaceholder),
        created_at: tsToIso(data.createdAt),
        updated_at: tsToIso(data.updatedAt),
      };
    case 'testimonials':
      return {
        id,
        author_name: data.authorName ?? '',
        author_role_en: data.authorRoleEn ?? '',
        author_role_sw: data.authorRoleSw ?? '',
        organisation: data.organisation ?? '',
        quote_en: data.quoteEn ?? '',
        quote_sw: data.quoteSw ?? '',
        photo_url: data.photoUrl ?? '',
        approved: Boolean(data.approved),
        status: data.status ?? 'draft',
        is_placeholder: Boolean(data.isPlaceholder),
        created_at: tsToIso(data.createdAt),
      };
  }
}

function uiPayloadToFirestore(
  table: CmsTableName,
  payload: Record<string, unknown>,
  isCreate: boolean,
): Record<string, unknown> {
  const slug = sanitizeSlug(String(payload.slug ?? payload.title_en ?? table));

  switch (table) {
    case 'pages': {
      const base: Record<string, unknown> = {
        slug: slug || 'page',
        titleEn: String(payload.title_en ?? '').trim(),
        titleSw: String(payload.title_sw ?? payload.title_en ?? '').trim(),
        bodyEn: String(payload.body_en ?? '').trim(),
        bodySw: String(payload.body_sw ?? payload.body_en ?? '').trim(),
        status: payload.status ?? 'draft',
        scheduledPublishAt: payload.scheduled_publish_at || undefined,
        isPlaceholder: Boolean(payload.is_placeholder),
        updatedAt: serverTimestamp(),
      };
      return sanitizeOptionalFields(base, !isCreate);
    }
    case 'team_members': {
      const base: Record<string, unknown> = {
        name: String(payload.full_name ?? '').trim(),
        roleEn: String(payload.role_en ?? '').trim(),
        roleSw: String(payload.role_sw ?? payload.role_en ?? '').trim(),
        bioEn: String(payload.bio_en ?? '').trim() || undefined,
        bioSw: String(payload.bio_sw ?? '').trim() || undefined,
        photoUrl: String(payload.photo_url ?? '').trim() || undefined,
        sortOrder: Number(payload.sort_order ?? 0),
        status: payload.status === 'published' ? 'published' : 'draft',
        isPlaceholder: Boolean(payload.is_placeholder),
        updatedAt: serverTimestamp(),
      };
      if (isCreate) base.createdAt = serverTimestamp();
      return sanitizeOptionalFields(base, !isCreate);
    }
    case 'programmes': {
      const base: Record<string, unknown> = {
        slug: slug || `programme-${Date.now()}`,
        category: payload.category ?? 'teacher-development',
        titleEn: String(payload.title_en ?? '').trim(),
        titleSw: String(payload.title_sw ?? payload.title_en ?? '').trim(),
        summaryEn: String(payload.summary_en ?? '').trim(),
        summarySw: String(payload.summary_sw ?? payload.summary_en ?? '').trim(),
        descriptionEn: String(payload.description_en ?? '').trim() || undefined,
        descriptionSw: String(payload.description_sw ?? '').trim() || undefined,
        imageUrl: String(payload.image_url ?? '').trim() || undefined,
        status: payload.status ?? 'draft',
        scheduledPublishAt: payload.scheduled_publish_at || undefined,
        isPlaceholder: Boolean(payload.is_placeholder),
        updatedAt: serverTimestamp(),
      };
      if (isCreate) base.createdAt = serverTimestamp();
      return sanitizeOptionalFields(base, !isCreate);
    }
    case 'partners': {
      const base: Record<string, unknown> = {
        name: String(payload.name ?? '').trim(),
        descriptionEn: String(payload.description_en ?? '').trim() || undefined,
        descriptionSw: String(payload.description_sw ?? '').trim() || undefined,
        logoUrl: String(payload.logo_url ?? '').trim() || undefined,
        websiteUrl: String(payload.website_url ?? '').trim() || undefined,
        verified: Boolean(payload.verified),
        status: payload.status === 'published' ? 'published' : 'draft',
        sortOrder: Number(payload.sort_order ?? 0),
      };
      if (isCreate) base.createdAt = serverTimestamp();
      return sanitizeOptionalFields(base, !isCreate);
    }
    case 'events': {
      const base: Record<string, unknown> = {
        slug: slug || `event-${Date.now()}`,
        titleEn: String(payload.title_en ?? '').trim(),
        titleSw: String(payload.title_sw ?? payload.title_en ?? '').trim(),
        descriptionEn: String(payload.description_en ?? '').trim(),
        descriptionSw: String(payload.description_sw ?? payload.description_en ?? '').trim(),
        organiserName: String(payload.organiser_name ?? 'Mwalimu Hub Kenya').trim(),
        partnerName: String(payload.partner_name ?? '').trim() || undefined,
        category: String(payload.category ?? 'Forum').trim(),
        format: payload.format ?? 'hybrid',
        startAt: payload.start_at ? new Date(String(payload.start_at)).toISOString() : new Date().toISOString(),
        endAt: payload.end_at ? new Date(String(payload.end_at)).toISOString() : undefined,
        registrationDeadline: payload.registration_deadline
          ? new Date(String(payload.registration_deadline)).toISOString()
          : undefined,
        venueEn: String(payload.venue_en ?? '').trim() || undefined,
        venueSw: String(payload.venue_sw ?? '').trim() || undefined,
        imageUrl: String(payload.image_url ?? '').trim() || undefined,
        videoUrl: String(payload.video_url ?? '').trim() || undefined,
        agendaEn: Array.isArray(payload.agenda_en) && payload.agenda_en.length > 0 ? payload.agenda_en : undefined,
        agendaSw: Array.isArray(payload.agenda_sw) && payload.agenda_sw.length > 0 ? payload.agenda_sw : undefined,
        ticketSummaryEn: String(payload.ticket_summary_en ?? '').trim() || undefined,
        ticketSummarySw: String(payload.ticket_summary_sw ?? '').trim() || undefined,
        capacity: Math.max(0, Number(payload.capacity ?? 0)),
        registeredCount: Math.max(0, Number(payload.registered_count ?? 0)),
        featured: Boolean(payload.featured),
        status: payload.status ?? 'draft',
        scheduledPublishAt: payload.scheduled_publish_at || undefined,
        isPlaceholder: Boolean(payload.is_placeholder),
        updatedAt: serverTimestamp(),
      };
      if (isCreate) base.createdAt = serverTimestamp();
      return sanitizeOptionalFields(base, !isCreate);
    }
    case 'articles': {
      const base: Record<string, unknown> = {
        slug: slug || `article-${Date.now()}`,
        category: payload.category ?? 'news',
        titleEn: String(payload.title_en ?? '').trim(),
        titleSw: String(payload.title_sw ?? payload.title_en ?? '').trim(),
        excerptEn: String(payload.excerpt_en ?? '').trim(),
        excerptSw: String(payload.excerpt_sw ?? payload.excerpt_en ?? '').trim(),
        bodyEn: String(payload.body_en ?? '').trim(),
        bodySw: String(payload.body_sw ?? payload.body_en ?? '').trim(),
        authorName: String(payload.author_name ?? '').trim() || undefined,
        imageUrl: String(payload.image_url ?? '').trim() || undefined,
        publishedAt: payload.published_at ? new Date(String(payload.published_at)).toISOString() : undefined,
        status: payload.status ?? 'draft',
        isPlaceholder: Boolean(payload.is_placeholder),
        updatedAt: serverTimestamp(),
      };
      if (isCreate) base.createdAt = serverTimestamp();
      return sanitizeOptionalFields(base, !isCreate);
    }
    case 'courses': {
      const base: Record<string, unknown> = {
        slug: slug || `course-${Date.now()}`,
        category: payload.category ?? 'english-communication',
        titleEn: String(payload.title_en ?? '').trim(),
        titleSw: String(payload.title_sw ?? payload.title_en ?? '').trim(),
        summaryEn: String(payload.summary_en ?? '').trim(),
        summarySw: String(payload.summary_sw ?? payload.summary_en ?? '').trim(),
        descriptionEn: String(payload.description_en ?? '').trim() || undefined,
        descriptionSw: String(payload.description_sw ?? '').trim() || undefined,
        instructorName: String(payload.instructor_name ?? '').trim() || undefined,
        deliveryMethod: payload.delivery_method ?? 'online-live',
        availability: payload.availability ?? 'enquire',
        durationLabel: String(payload.duration_label ?? '').trim() || undefined,
        imageUrl: String(payload.image_url ?? '').trim() || undefined,
        enquiryUrl: String(payload.enquiry_url ?? '').trim() || undefined,
        status: payload.status ?? 'draft',
        scheduledPublishAt: payload.scheduled_publish_at || undefined,
        isPlaceholder: Boolean(payload.is_placeholder),
        updatedAt: serverTimestamp(),
      };
      if (isCreate) base.createdAt = serverTimestamp();
      return sanitizeOptionalFields(base, !isCreate);
    }
    case 'opportunities': {
      const base: Record<string, unknown> = {
        slug: slug || `opportunity-${Date.now()}`,
        type: payload.opportunity_type ?? 'call',
        titleEn: String(payload.title_en ?? '').trim(),
        titleSw: String(payload.title_sw ?? payload.title_en ?? '').trim(),
        summaryEn: String(payload.summary_en ?? '').trim(),
        summarySw: String(payload.summary_sw ?? payload.summary_en ?? '').trim(),
        deadline: payload.deadline ? new Date(String(payload.deadline)).toISOString() : new Date().toISOString(),
        externalUrl: String(payload.external_url ?? '').trim() || undefined,
        status: payload.status === 'published' || payload.status === 'archived' ? payload.status : 'draft',
        isPlaceholder: Boolean(payload.is_placeholder),
        updatedAt: serverTimestamp(),
      };
      if (isCreate) base.createdAt = serverTimestamp();
      return sanitizeOptionalFields(base, !isCreate);
    }
    case 'resources': {
      const base: Record<string, unknown> = {
        slug: slug || `resource-${Date.now()}`,
        category: payload.category ?? 'guide',
        titleEn: String(payload.title_en ?? '').trim(),
        titleSw: String(payload.title_sw ?? payload.title_en ?? '').trim(),
        descriptionEn: String(payload.description_en ?? '').trim(),
        descriptionSw: String(payload.description_sw ?? payload.description_en ?? '').trim(),
        fileUrl: String(payload.file_url ?? '').trim() || undefined,
        fileType: String(payload.file_type ?? '').trim() || undefined,
        status: payload.status === 'published' ? 'published' : 'draft',
        isPlaceholder: Boolean(payload.is_placeholder),
        updatedAt: serverTimestamp(),
      };
      if (isCreate) base.createdAt = serverTimestamp();
      return sanitizeOptionalFields(base, !isCreate);
    }
    case 'testimonials': {
      const base: Record<string, unknown> = {
        authorName: String(payload.author_name ?? '').trim(),
        authorRoleEn: String(payload.author_role_en ?? '').trim(),
        authorRoleSw: String(payload.author_role_sw ?? payload.author_role_en ?? '').trim(),
        organisation: String(payload.organisation ?? '').trim() || undefined,
        quoteEn: String(payload.quote_en ?? '').trim(),
        quoteSw: String(payload.quote_sw ?? payload.quote_en ?? '').trim(),
        photoUrl: String(payload.photo_url ?? '').trim() || undefined,
        approved: Boolean(payload.approved),
        status: payload.status === 'published' ? 'published' : 'draft',
        isPlaceholder: Boolean(payload.is_placeholder),
      };
      if (isCreate) base.createdAt = serverTimestamp();
      return sanitizeOptionalFields(base, !isCreate);
    }
  }
}

export async function fetchAdminOverview(): Promise<{
  metrics: AdminOverviewMetrics;
  recentLogs: ActivityLogRow[];
  registrationTrends: RegistrationTrendPoint[];
  recentRegistrations: RecentRegistrationSummary[];
  upcomingEventsList: UpcomingEventSummary[];
  recentMessages: ContactMessageRow[];
}> {
  const nowMs = Date.now();
  const fourteenDaysAgo = new Date(nowMs - 13 * 24 * 60 * 60 * 1000);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const [
    usersSnap,
    pagesSnap,
    teamSnap,
    programmesSnap,
    partnersSnap,
    articlesSnap,
    opportunitiesSnap,
    resourcesSnap,
    testimonialsSnap,
    eventsSnap,
    regsSnap,
    ticketsSnap,
    paymentsSnap,
    messagesSnap,
    subscribersSnap,
    mediaSnap,
    logsSnap,
  ] = await Promise.all([
    getDocs(collection(db, 'users')),
    getDocs(collection(db, 'pages')),
    getDocs(collection(db, 'team_members')),
    getDocs(collection(db, 'programmes')),
    getDocs(collection(db, 'partners')),
    getDocs(collection(db, 'articles')),
    getDocs(collection(db, 'opportunities')),
    getDocs(collection(db, 'resources')),
    getDocs(collection(db, 'testimonials')),
    getDocs(collection(db, 'events')),
    getDocs(collection(db, 'registrations')),
    getDocs(collection(db, 'tickets')),
    getDocs(collection(db, 'payments')),
    getDocs(collection(db, 'contact_messages')),
    getDocs(collection(db, 'newsletter_subscribers')),
    getDocs(collection(db, 'media')),
    getDocs(query(collection(db, 'activity_logs'), limit(30))),
  ]);

  const eventsMap = new Map<string, Record<string, unknown>>();
  let publishedEvents = 0;
  let upcomingEvents = 0;
  const upcomingEventsList: UpcomingEventSummary[] = [];

  eventsSnap.docs.forEach((d) => {
    const data = d.data() as Record<string, unknown>;
    eventsMap.set(d.id, data);
    const status = String(data.status ?? 'draft');
    if (status === 'published') publishedEvents += 1;
    const startMs = new Date(String(data.startAt ?? '')).getTime();
    if (!Number.isNaN(startMs) && startMs >= nowMs) {
      if (status === 'published' || status === 'scheduled') upcomingEvents += 1;
      upcomingEventsList.push({
        id: d.id,
        slug: String(data.slug ?? d.id),
        titleEn: String(data.titleEn ?? 'Event'),
        startAt: String(data.startAt ?? ''),
        format: String(data.format ?? 'hybrid'),
        capacity: Number(data.capacity ?? 0),
        registeredCount: Number(data.registeredCount ?? 0),
        status,
      });
    }
  });
  upcomingEventsList.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

  let revenueReceivedKes = 0;
  let pendingPayments = 0;
  let failedPayments = 0;
  paymentsSnap.docs.forEach((d) => {
    const p = d.data() as Record<string, unknown>;
    if (p.status === 'confirmed') revenueReceivedKes += Number(p.amountKes ?? 0);
    else if (p.status === 'initiated') pendingPayments += 1;
    else if (p.status === 'failed') failedPayments += 1;
  });

  const bucketMap = new Map<string, { label: string; count: number; revenueKes: number }>();
  for (let i = 0; i < 14; i++) {
    const d = new Date(fourteenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-KE', { month: 'short', day: 'numeric' });
    bucketMap.set(key, { label, count: 0, revenueKes: 0 });
  }

  const allRegs = regsSnap.docs
    .map((d): Record<string, unknown> & { id: string; _iso: string } => {
      const data = d.data() as Record<string, unknown>;
      return { id: d.id, ...data, _iso: tsToIso(data.createdAt) };
    })
    .sort((a, b) => b._iso.localeCompare(a._iso));

  for (const r of allRegs) {
    const key = r._iso.slice(0, 10);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.count += 1;
      if (r.paymentStatus === 'paid') {
        bucket.revenueKes += Number(r.totalAmountKes ?? 0);
      }
    }
  }

  const recentRegistrations: RecentRegistrationSummary[] = allRegs.slice(0, 5).map((r) => {
    const evt = eventsMap.get(String(r.eventId ?? ''));
    return {
      id: r.id,
      memberName: String(r.attendeeName ?? 'Member'),
      memberEmail: String(r.attendeeEmail ?? ''),
      eventTitle: String(evt?.titleEn ?? 'Event Registration'),
      quantity: Number(r.quantity ?? 1),
      totalAmountKes: Number(r.totalAmountKes ?? 0),
      paymentStatus: String(r.paymentStatus ?? 'pending'),
      status: String(r.status ?? 'pending'),
      createdAt: r._iso,
    };
  });

  const verifiedPartners = partnersSnap.docs.filter((d) => Boolean(d.data().verified)).length;
  const unreadMessages = messagesSnap.docs.filter((d) => d.data().status === 'unread').length;
  const activeSubscribers = subscribersSnap.docs.filter((d) => d.data().status === 'active').length;

  const recentMessages: ContactMessageRow[] = messagesSnap.docs
    .map((d) => {
      const m = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        name: String(m.name ?? ''),
        email: String(m.email ?? ''),
        phone: m.phone ? String(m.phone) : null,
        subject: String(m.subject ?? ''),
        message: String(m.message ?? ''),
        status: (m.status as ContactMessageRow['status']) || 'unread',
        created_at: tsToIso(m.createdAt),
      };
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 5);

  const recentLogs: ActivityLogRow[] = logsSnap.docs
    .map((d) => {
      const l = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        actor_id: l.actorUid ? String(l.actorUid) : null,
        action: String(l.action ?? ''),
        entity_type: String(l.entityType ?? ''),
        entity_id: String(l.entityId ?? ''),
        metadata: (l.metadata as Record<string, unknown>) ?? {},
        created_at: tsToIso(l.createdAt),
      };
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 8);

  return {
    metrics: {
      totalMembers: usersSnap.size,
      publishedEvents,
      upcomingEvents,
      totalRegistrations: regsSnap.size,
      ticketsIssued: ticketsSnap.size,
      revenueReceivedKes,
      pendingPayments,
      failedPayments,
      pages: pagesSnap.size,
      teamMembers: teamSnap.size,
      programmes: programmesSnap.size,
      partners: partnersSnap.size,
      verifiedPartners,
      articles: articlesSnap.size,
      opportunities: opportunitiesSnap.size,
      resources: resourcesSnap.size,
      testimonials: testimonialsSnap.size,
      events: eventsSnap.size,
      unreadMessages,
      activeSubscribers,
      mediaAssets: mediaSnap.size,
    },
    recentLogs,
    registrationTrends: Array.from(bucketMap.entries()).map(([dateKey, val]) => ({
      dateKey,
      label: val.label,
      count: val.count,
      revenueKes: val.revenueKes,
    })),
    recentRegistrations,
    upcomingEventsList: upcomingEventsList.slice(0, 5),
    recentMessages,
  };
}

export async function fetchAdminUsersDirectory(): Promise<AdminDirectoryUserRow[]> {
  try {
    const snap = await getDocs(collection(db, 'users'));
    const rows = await Promise.all(
      snap.docs.map(async (d) => {
        const u = d.data() as Record<string, unknown>;
        let email = '';
        let phone: string | null = null;
        let fullName = String(u.displayName ?? 'Member');
        try {
          const privSnap = await getDoc(doc(db, 'users', d.id, 'private', 'info'));
          if (privSnap.exists()) {
            const p = privSnap.data() as Record<string, unknown>;
            email = String(p.email ?? '');
            phone = p.phone ? String(p.phone) : null;
            if (p.fullName) fullName = String(p.fullName);
          }
        } catch {
          // ignore if missing
        }
        const isOwner = isCmsOwnerEmail(email);
        return {
          user_id: d.id,
          full_name: fullName,
          email: email || '—',
          phone,
          preferred_language: (u.preferredLanguage === 'sw' ? 'sw' : 'en') as 'en' | 'sw',
          newsletter_subscribed: Boolean(u.newsletterSubscribed),
          roles: (isOwner ? ['admin'] : ['member']) as ('member' | 'admin')[],
          created_at: tsToIso(u.createdAt),
        };
      }),
    );
    return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
    return [];
  }
}

export async function assignAdminUserRole(
  _userId: string,
  _role: 'member' | 'admin',
): Promise<void> {
  throw new Error(
    `CMS Administrator access is strictly locked to ${OWNER_CMS_EMAIL}. All other signed-in users are Members.`,
  );
}

export async function revokeAdminUserRole(
  _userId: string,
  _role: 'member' | 'admin',
): Promise<void> {
  throw new Error(
    `CMS Administrator access is strictly locked to ${OWNER_CMS_EMAIL}.`,
  );
}

export async function deleteMemberAccountAdmin(userId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', userId, 'private', 'info')).catch(() => {});
    await deleteDoc(doc(db, 'users', userId));
    await recordAdminActivity('member_account_deleted', 'users', userId, {});
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${userId}`);
  }
}

export async function purgeNonOwnerAccountsAdmin(): Promise<number> {
  const users = await fetchAdminUsersDirectory();
  let deleted = 0;
  for (const row of users) {
    if (!isCmsOwnerEmail(row.email) && row.user_id !== auth.currentUser?.uid) {
      await deleteMemberAccountAdmin(row.user_id);
      deleted += 1;
    }
  }
  await recordAdminActivity('non_owner_accounts_purged', 'users', 'bulk', {
    deleted_count: deleted,
  });
  return deleted;
}

export async function listCmsRecords(
  table: CmsTableName,
  orderColumn = 'created_at',
  ascending = false,
): Promise<Record<string, unknown>[]> {
  try {
    const snap = await getDocs(collection(db, table));
    const rows = snap.docs.map((d) => cmsDocToUiRow(table, d.id, d.data() as Record<string, unknown>));
    rows.sort((a, b) => {
      const va = a[orderColumn];
      const vb = b[orderColumn];
      if (typeof va === 'number' && typeof vb === 'number') {
        return ascending ? va - vb : vb - va;
      }
      const sa = String(va ?? '');
      const sb = String(vb ?? '');
      return ascending ? sa.localeCompare(sb) : sb.localeCompare(sa);
    });
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, table);
    return [];
  }
}

export async function createCmsRecord(
  table: CmsTableName,
  payload: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const slugCandidate = sanitizeSlug(String(payload.slug ?? payload.title_en ?? payload.full_name ?? table));
  const id =
    slugCandidate && slugCandidate.length >= 2 && table !== 'team_members' && table !== 'partners' && table !== 'testimonials'
      ? `${slugCandidate}-${Date.now().toString(36).slice(-4)}`.slice(0, 120)
      : generateSafeId(table.slice(0, 6));

  const fsPayload = uiPayloadToFirestore(table, payload, true);
  try {
    await setDoc(doc(db, table, id), fsPayload);
    const snap = await getDoc(doc(db, table, id));
    const uiRow = cmsDocToUiRow(table, id, (snap.data() ?? {}) as Record<string, unknown>);
    await recordAdminActivity(`${table}_created`, table, id, {
      status: String(uiRow.status ?? ''),
    });
    clearPublicDataCache();
    return uiRow;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${table}/${id}`);
    return {};
  }
}

export async function updateCmsRecord(
  table: CmsTableName,
  id: string,
  payload: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const fsPayload = uiPayloadToFirestore(table, payload, false);
  try {
    await updateDoc(doc(db, table, id), fsPayload);
    const snap = await getDoc(doc(db, table, id));
    const uiRow = cmsDocToUiRow(table, id, (snap.data() ?? {}) as Record<string, unknown>);
    await recordAdminActivity(`${table}_updated`, table, id, {
      status: String(uiRow.status ?? ''),
    });
    clearPublicDataCache();
    return uiRow;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${table}/${id}`);
    return {};
  }
}

export async function updateCmsPublicationStatus(
  table: CmsTableName,
  id: string,
  status: CmsStatusValue,
  scheduledAt?: string | null,
): Promise<Record<string, unknown>> {
  const updates: Record<string, unknown> = { status };
  if (table !== 'partners' && table !== 'testimonials') {
    updates.updatedAt = serverTimestamp();
  }
  if (table === 'articles' && status === 'published') {
    updates.publishedAt = new Date().toISOString();
  }
  if (['pages', 'programmes', 'events', 'courses'].includes(table)) {
    if (status === 'scheduled') {
      if (!scheduledAt) {
        throw new Error('Please choose a future date and time for scheduled publication.');
      }
      updates.scheduledPublishAt = new Date(scheduledAt).toISOString();
    } else if (status !== 'archived') {
      updates.scheduledPublishAt = deleteField();
    }
  }

  try {
    await updateDoc(doc(db, table, id), updates);
    const snap = await getDoc(doc(db, table, id));
    const uiRow = cmsDocToUiRow(table, id, (snap.data() ?? {}) as Record<string, unknown>);
    await recordAdminActivity(`${table}_status_${status}`, table, id, {});
    clearPublicDataCache();
    return uiRow;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${table}/${id}`);
    return {};
  }
}

export async function deleteCmsRecord(table: CmsTableName, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, table, id));
    await recordAdminActivity(`${table}_deleted`, table, id, {});
    clearPublicDataCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${table}/${id}`);
  }
}

export async function fetchPageBySlugAdmin(slug: string): Promise<Record<string, unknown> | null> {
  const cleanSlug = sanitizeSlug(slug);
  try {
    const directSnap = await getDoc(doc(db, 'pages', cleanSlug));
    if (directSnap.exists()) {
      return cmsDocToUiRow('pages', directSnap.id, directSnap.data() as Record<string, unknown>);
    }
    const qSnap = await getDocs(query(collection(db, 'pages'), where('slug', '==', cleanSlug), limit(1)));
    if (qSnap.empty) return null;
    const d = qSnap.docs[0];
    return cmsDocToUiRow('pages', d.id, d.data() as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `pages/${cleanSlug}`);
    return null;
  }
}

export async function upsertPageBySlugAdmin(input: {
  slug: string;
  title_en: string;
  title_sw: string;
  body_en: string;
  body_sw: string;
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  scheduled_publish_at?: string | null;
  is_placeholder?: boolean;
}): Promise<Record<string, unknown>> {
  const cleanSlug = sanitizeSlug(input.slug);
  const docId = cleanSlug || 'page';
  const payload = sanitizeOptionalFields(
    {
      slug: cleanSlug,
      titleEn: input.title_en.trim(),
      titleSw: input.title_sw.trim() || input.title_en.trim(),
      bodyEn: input.body_en.trim(),
      bodySw: input.body_sw.trim() || input.body_en.trim(),
      status: input.status,
      scheduledPublishAt:
        input.status === 'scheduled' && input.scheduled_publish_at
          ? new Date(input.scheduled_publish_at).toISOString()
          : undefined,
      isPlaceholder: Boolean(input.is_placeholder),
      updatedAt: serverTimestamp(),
    },
    false,
  );

  try {
    await setDoc(doc(db, 'pages', docId), payload);
    const snap = await getDoc(doc(db, 'pages', docId));
    await recordAdminActivity('page_saved', 'pages', docId, {
      slug: cleanSlug,
      status: input.status,
    });
    clearPublicDataCache();
    return cmsDocToUiRow('pages', docId, (snap.data() ?? {}) as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `pages/${docId}`);
    return {};
  }
}

export async function fetchSiteSettingsAdmin(): Promise<SiteSettingsAdminRow | null> {
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'public'));
    if (!snap.exists()) return null;
    const d = snap.data() as Record<string, unknown>;
    return {
      id: snap.id,
      organisation_name: String(d.organisationName ?? 'Mwalimu Hub Kenya'),
      tagline_en: String(d.taglineEn ?? 'Reimagining the Future of Education.'),
      tagline_sw: String(d.taglineSw ?? 'Kubuni Upya Mustakabali wa Elimu.'),
      support_message_en: d.supportMessageEn ? String(d.supportMessageEn) : null,
      support_message_sw: d.supportMessageSw ? String(d.supportMessageSw) : null,
      mission_en: d.missionEn ? String(d.missionEn) : null,
      mission_sw: d.missionSw ? String(d.missionSw) : null,
      vision_en: d.visionEn ? String(d.visionEn) : null,
      vision_sw: d.visionSw ? String(d.visionSw) : null,
      logo_url: d.logoUrl ? String(d.logoUrl) : null,
      external_platform_url: d.externalPlatformUrl ? String(d.externalPlatformUrl) : null,
      external_platform_open_new_tab:
        typeof d.externalPlatformOpenNewTab === 'boolean' ? d.externalPlatformOpenNewTab : true,
      contact_email: d.contactEmail ? String(d.contactEmail) : null,
      contact_phone: d.contactPhone ? String(d.contactPhone) : null,
      location_en: d.locationEn ? String(d.locationEn) : null,
      location_sw: d.locationSw ? String(d.locationSw) : null,
      social_links: (d.socialLinks as Record<string, string>) ?? {},
      seo_settings: d.seoTitleSuffix ? { title_suffix: String(d.seoTitleSuffix) } : {},
      updated_at: tsToIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'site_settings/public');
    return null;
  }
}

export async function upsertSiteSettingsAdmin(
  payload: Partial<SiteSettingsAdminRow>,
): Promise<SiteSettingsAdminRow> {
  if (payload.external_platform_url && !isSafeHttpOrRelativeUrl(payload.external_platform_url)) {
    throw new Error('Mwalimu Hub Tool URL must begin with https://, http://, or /');
  }
  if (payload.logo_url && !isSafeHttpOrRelativeUrl(payload.logo_url)) {
    throw new Error('Logo URL must be an https://, http://, or relative / path');
  }

  const record = sanitizeOptionalFields(
    {
      status: 'published',
      organisationName: (payload.organisation_name ?? 'Mwalimu Hub Kenya').trim(),
      taglineEn: (payload.tagline_en ?? 'Reimagining the Future of Education.').trim(),
      taglineSw: (payload.tagline_sw ?? 'Kubuni Upya Mustakabali wa Elimu.').trim(),
      supportMessageEn: payload.support_message_en?.trim() || undefined,
      supportMessageSw: payload.support_message_sw?.trim() || undefined,
      missionEn: payload.mission_en?.trim() || undefined,
      missionSw: payload.mission_sw?.trim() || undefined,
      visionEn: payload.vision_en?.trim() || undefined,
      visionSw: payload.vision_sw?.trim() || undefined,
      logoUrl: payload.logo_url?.trim() || undefined,
      externalPlatformUrl: payload.external_platform_url?.trim() || undefined,
      externalPlatformOpenNewTab:
        typeof payload.external_platform_open_new_tab === 'boolean'
          ? payload.external_platform_open_new_tab
          : true,
      contactEmail: payload.contact_email?.trim() || undefined,
      contactPhone: payload.contact_phone?.trim() || undefined,
      locationEn: payload.location_en?.trim() || undefined,
      locationSw: payload.location_sw?.trim() || undefined,
      socialLinks:
        payload.social_links && Object.keys(payload.social_links).length > 0
          ? payload.social_links
          : undefined,
      seoTitleSuffix: payload.seo_settings?.title_suffix?.trim() || undefined,
      updatedAt: serverTimestamp(),
    },
    false,
  );

  try {
    await setDoc(doc(db, 'site_settings', 'public'), record);
    await recordAdminActivity('site_settings_updated', 'site_settings', 'public', {});
    clearPublicDataCache();
    return (await fetchSiteSettingsAdmin()) as SiteSettingsAdminRow;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site_settings/public');
    throw err;
  }
}

export async function listMediaAssetsAdmin(): Promise<MediaAssetRow[]> {
  try {
    const snap = await getDocs(collection(db, 'media'));
    return snap.docs
      .map((d) => {
        const m = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          file_name: String(m.fileName ?? ''),
          url: String(m.url ?? ''),
          media_type: (m.mediaType as MediaAssetRow['media_type']) || 'image',
          alt_en: m.altEn ? String(m.altEn) : null,
          alt_sw: m.altSw ? String(m.altSw) : null,
          caption_en: m.captionEn ? String(m.captionEn) : null,
          caption_sw: m.captionSw ? String(m.captionSw) : null,
          storage_bucket: String(m.storageBucket ?? 'firebase-storage'),
          storage_path: m.storagePath ? String(m.storagePath) : null,
          is_public: Boolean(m.isPublic ?? true),
          created_at: tsToIso(m.createdAt),
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'media');
    return [];
  }
}

export async function uploadMediaAssetAdmin(input: {
  file: File;
  bucket: 'public-media' | 'private-documents';
  mediaType: 'image' | 'video' | 'document';
  altEn?: string;
  altSw?: string;
  captionEn?: string;
  captionSw?: string;
}): Promise<MediaAssetRow> {
  const maxBytes = input.mediaType === 'video' ? 50 * 1024 * 1024 : 15 * 1024 * 1024;
  if (input.file.size > maxBytes) {
    throw new Error(`File exceeds the ${maxBytes / (1024 * 1024)}MB upload limit.`);
  }

  const safeName = input.file.name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const storagePath = `${input.bucket}/${new Date().toISOString().slice(0, 10)}/${Date.now()}-${safeName}`;

  let url = '';
  try {
    const storage = getStorage(getApp());
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, input.file, {
      contentType: input.file.type || undefined,
    });
    url = await getDownloadURL(storageRef);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Storage upload failed.';
    throw new Error(
      `Firebase Storage upload unavailable (${msg}). You can paste a direct HTTPS image or video URL directly in the Event/Article URL field instead.`,
    );
  }

  const mediaId = generateSafeId('med');
  const payload = sanitizeOptionalFields(
    {
      fileName: input.file.name.slice(0, 220),
      url: url.slice(0, 500),
      mediaType: input.mediaType,
      altEn: input.altEn?.trim() || undefined,
      altSw: input.altSw?.trim() || undefined,
      captionEn: input.captionEn?.trim() || undefined,
      captionSw: input.captionSw?.trim() || undefined,
      storageBucket: input.bucket,
      storagePath,
      isPublic: input.bucket === 'public-media',
      uploadedBy: auth.currentUser?.uid,
      status: 'published',
      createdAt: serverTimestamp(),
    },
    false,
  );

  try {
    await setDoc(doc(db, 'media', mediaId), payload);
    await recordAdminActivity('media_uploaded', 'media', mediaId, { file_name: input.file.name });
    return {
      id: mediaId,
      file_name: input.file.name,
      url,
      media_type: input.mediaType,
      alt_en: input.altEn?.trim() || null,
      alt_sw: input.altSw?.trim() || null,
      caption_en: input.captionEn?.trim() || null,
      caption_sw: input.captionSw?.trim() || null,
      storage_bucket: input.bucket,
      storage_path: storagePath,
      is_public: input.bucket === 'public-media',
      created_at: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `media/${mediaId}`);
    throw err;
  }
}

export async function deleteMediaAssetAdmin(asset: MediaAssetRow): Promise<void> {
  if (asset.storage_path) {
    try {
      const storage = getStorage(getApp());
      await deleteObject(ref(storage, asset.storage_path));
    } catch {
      // Continue deleting metadata record even if storage file is absent
    }
  }
  try {
    await deleteDoc(doc(db, 'media', asset.id));
    await recordAdminActivity('media_deleted', 'media', asset.id, {
      file_name: asset.file_name,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `media/${asset.id}`);
  }
}

export async function listContactMessagesAdmin(): Promise<ContactMessageRow[]> {
  try {
    const snap = await getDocs(collection(db, 'contact_messages'));
    return snap.docs
      .map((d) => {
        const m = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          name: String(m.name ?? ''),
          email: String(m.email ?? ''),
          phone: m.phone ? String(m.phone) : null,
          subject: String(m.subject ?? ''),
          message: String(m.message ?? ''),
          status: (m.status as ContactMessageRow['status']) || 'unread',
          preferred_language: m.preferredLanguage === 'sw' ? 'sw' : 'en',
          admin_notes: m.adminNotes ? String(m.adminNotes) : null,
          replied_at: m.repliedAt ? String(m.repliedAt) : null,
          resolved_at: m.resolvedAt ? String(m.resolvedAt) : null,
          created_at: tsToIso(m.createdAt),
        } satisfies ContactMessageRow;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'contact_messages');
    return [];
  }
}

export async function updateContactMessageStatusAdmin(
  id: string,
  status: 'unread' | 'read' | 'resolved',
  options?: { adminNotes?: string; markReplied?: boolean },
): Promise<void> {
  const updates: Record<string, unknown> = { status };
  if (status === 'resolved') {
    updates.resolvedAt = new Date().toISOString();
  } else if (status === 'unread') {
    updates.resolvedAt = deleteField();
  }
  if (typeof options?.adminNotes === 'string') {
    updates.adminNotes = options.adminNotes.trim() || deleteField();
  }
  if (options?.markReplied) {
    updates.repliedAt = new Date().toISOString();
  }
  try {
    await updateDoc(doc(db, 'contact_messages', id), updates);
    await recordAdminActivity(`contact_message_${status}`, 'contact_messages', id, {});
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `contact_messages/${id}`);
  }
}

export async function updateContactMessageNotesAdmin(
  id: string,
  adminNotes: string,
  markReplied = false,
): Promise<void> {
  const updates: Record<string, unknown> = {
    adminNotes: adminNotes.trim() || deleteField(),
  };
  if (markReplied) {
    updates.repliedAt = new Date().toISOString();
  }
  try {
    await updateDoc(doc(db, 'contact_messages', id), updates);
    await recordAdminActivity('contact_message_note_saved', 'contact_messages', id, {
      mark_replied: markReplied,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `contact_messages/${id}`);
  }
}

export async function deleteContactMessageAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'contact_messages', id));
    await recordAdminActivity('contact_message_deleted', 'contact_messages', id, {});
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `contact_messages/${id}`);
  }
}

export async function listSubscribersAdmin(): Promise<NewsletterSubscriberRow[]> {
  try {
    const snap = await getDocs(collection(db, 'newsletter_subscribers'));
    return snap.docs
      .map((d) => {
        const s = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          email: String(s.email ?? ''),
          preferred_language: (s.preferredLanguage === 'sw' ? 'sw' : 'en') as 'en' | 'sw',
          consent_given: Boolean(s.consentGiven),
          consent_timestamp: s.consentTimestamp ? String(s.consentTimestamp) : null,
          consent_source: s.consentSource ? String(s.consentSource) : null,
          confirmation_sent_at: s.confirmationSentAt ? String(s.confirmationSentAt) : null,
          last_email_error: s.lastEmailError ? String(s.lastEmailError) : null,
          status: (s.status as 'active' | 'unsubscribed') || 'active',
          created_at: tsToIso(s.createdAt),
        } satisfies NewsletterSubscriberRow;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'newsletter_subscribers');
    return [];
  }
}

export async function updateSubscriberStatusAdmin(
  id: string,
  status: 'active' | 'unsubscribed',
): Promise<void> {
  const updates =
    status === 'unsubscribed'
      ? { status, unsubscribedAt: new Date().toISOString() }
      : { status, unsubscribedAt: deleteField() };
  try {
    await updateDoc(doc(db, 'newsletter_subscribers', id), updates);
    await recordAdminActivity(`subscriber_${status}`, 'newsletter_subscribers', id, {});
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `newsletter_subscribers/${id}`);
  }
}

export async function deleteSubscriberAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'newsletter_subscribers', id));
    await recordAdminActivity('subscriber_deleted', 'newsletter_subscribers', id, {});
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `newsletter_subscribers/${id}`);
  }
}

export async function listActivityLogsAdmin(limitCount = 60): Promise<ActivityLogRow[]> {
  try {
    const snap = await getDocs(query(collection(db, 'activity_logs'), limit(limitCount)));
    return snap.docs
      .map((d) => {
        const l = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          actor_id: l.actorUid ? String(l.actorUid) : null,
          action: String(l.action ?? ''),
          entity_type: String(l.entityType ?? ''),
          entity_id: String(l.entityId ?? ''),
          metadata: (l.metadata as Record<string, unknown>) ?? {},
          created_at: tsToIso(l.createdAt),
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'activity_logs');
    return [];
  }
}

// ---------------------------------------------------------
// Ticket Tiers, Coupons, Registrations & Atomic Check-In
// ---------------------------------------------------------

export async function listEventTicketTypesAdmin(eventId: string): Promise<AdminTicketTypeRow[]> {
  try {
    const snap = await getDocs(collection(db, 'events', eventId, 'ticket_types'));
    return snap.docs
      .map((d) => {
        const row = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          event_id: String(row.eventId ?? eventId),
          name_en: String(row.nameEn ?? ''),
          name_sw: String(row.nameSw ?? ''),
          description_en: row.descriptionEn ? String(row.descriptionEn) : null,
          description_sw: row.descriptionSw ? String(row.descriptionSw) : null,
          tier: (row.tier as TicketTierKind) || 'standard',
          price_kes: Number(row.priceKes ?? 0),
          quantity_total: Number(row.quantityTotal ?? 0),
          quantity_sold: Number(row.quantitySold ?? 0),
          min_quantity: Number(row.minQuantity ?? 1),
          max_quantity: Number(row.maxQuantity ?? 10),
          sales_end_at: row.salesEndAt ? String(row.salesEndAt) : null,
          status: (row.status as 'active' | 'paused' | 'sold-out') || 'active',
          created_at: tsToIso(row.createdAt),
        };
      })
      .sort((a, b) => a.price_kes - b.price_kes);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `events/${eventId}/ticket_types`);
    return [];
  }
}

export async function upsertTicketTypeAdmin(input: {
  id?: string;
  event_id: string;
  name_en: string;
  name_sw: string;
  description_en?: string;
  description_sw?: string;
  tier: TicketTierKind;
  price_kes: number;
  quantity_total: number;
  min_quantity?: number;
  max_quantity?: number;
  sales_end_at?: string | null;
  status: 'active' | 'paused' | 'sold-out';
}): Promise<AdminTicketTypeRow> {
  const normalizedPrice = input.tier === 'free' ? 0 : Math.max(0, Number(input.price_kes) || 0);
  if (input.tier !== 'free' && normalizedPrice <= 0) {
    throw new Error('Paid ticket tiers must have a KES price greater than 0.');
  }

  const minQty = Math.max(1, Number(input.min_quantity) || (input.tier === 'group' ? 3 : 1));
  const maxQty = Math.max(minQty, Math.min(50, Number(input.max_quantity) || 10));
  const tierId = input.id || generateSafeId('tier');

  let existingQuantitySold = 0;
  if (input.id) {
    const existingSnap = await getDoc(doc(db, 'events', input.event_id, 'ticket_types', input.id));
    if (existingSnap.exists()) {
      existingQuantitySold = Number((existingSnap.data() as Record<string, unknown>).quantitySold ?? 0);
    }
  }

  const payload = sanitizeOptionalFields(
    {
      eventId: input.event_id,
      nameEn: input.name_en.trim(),
      nameSw: input.name_sw.trim() || input.name_en.trim(),
      descriptionEn: input.description_en?.trim() || undefined,
      descriptionSw: input.description_sw?.trim() || undefined,
      tier: input.tier,
      priceKes: normalizedPrice,
      quantityTotal: Math.max(1, Number(input.quantity_total) || 1),
      quantitySold: existingQuantitySold,
      minQuantity: minQty,
      maxQuantity: maxQty,
      salesEndAt: input.sales_end_at ? new Date(input.sales_end_at).toISOString() : undefined,
      status: input.status,
      ...(input.id ? {} : { createdAt: serverTimestamp() }),
    },
    Boolean(input.id),
  );

  const path = `events/${input.event_id}/ticket_types/${tierId}`;
  try {
    if (input.id) {
      await updateDoc(doc(db, 'events', input.event_id, 'ticket_types', tierId), payload);
      await recordAdminActivity('ticket_type_updated', 'ticket_types', tierId, {
        tier: input.tier,
        price_kes: normalizedPrice,
      });
    } else {
      await setDoc(doc(db, 'events', input.event_id, 'ticket_types', tierId), payload);
      await recordAdminActivity('ticket_type_created', 'ticket_types', tierId, {
        event_id: input.event_id,
        tier: input.tier,
        price_kes: normalizedPrice,
      });
    }
    const rows = await listEventTicketTypesAdmin(input.event_id);
    return rows.find((r) => r.id === tierId) ?? rows[0];
  } catch (err) {
    handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
    throw err;
  }
}

export async function deleteTicketTypeAdmin(id: string, eventId?: string): Promise<void> {
  if (eventId) {
    try {
      await deleteDoc(doc(db, 'events', eventId, 'ticket_types', id));
      await recordAdminActivity('ticket_type_deleted', 'ticket_types', id, { event_id: eventId });
      return;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `events/${eventId}/ticket_types/${id}`);
    }
  }

  const eventsSnap = await getDocs(collection(db, 'events'));
  for (const ev of eventsSnap.docs) {
    const tierRef = doc(db, 'events', ev.id, 'ticket_types', id);
    const snap = await getDoc(tierRef);
    if (snap.exists()) {
      await deleteDoc(tierRef);
      await recordAdminActivity('ticket_type_deleted', 'ticket_types', id, { event_id: ev.id });
      return;
    }
  }
}

export async function listCouponsAdmin(): Promise<AdminCouponRow[]> {
  try {
    const snap = await getDocs(collection(db, 'coupons'));
    return snap.docs
      .map((d) => {
        const c = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          code: String(c.code ?? d.id),
          event_id: String(c.eventId ?? 'ALL'),
          discount_type: c.discountType === 'percentage' ? 'percentage' : 'fixed_kes',
          discount_value: Number(c.discountValue ?? 0),
          max_uses: Number(c.maxUses ?? 0),
          used_count: Number(c.usedCount ?? 0),
          expires_at: c.expiresAt ? String(c.expiresAt) : null,
          active: Boolean(c.active),
          created_at: tsToIso(c.createdAt),
          updated_at: tsToIso(c.updatedAt),
        } satisfies AdminCouponRow;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'coupons');
    return [];
  }
}

export async function upsertCouponAdmin(input: {
  isEdit?: boolean;
  code: string;
  event_id: string;
  discount_type: 'percentage' | 'fixed_kes';
  discount_value: number;
  max_uses: number;
  expires_at?: string | null;
  active: boolean;
}): Promise<AdminCouponRow> {
  const code = input.code.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{2,40}$/.test(code)) {
    throw new Error('Coupon code must be 2–40 characters using letters, numbers, underscores, or dashes.');
  }
  const discountValue = Math.max(0, Number(input.discount_value) || 0);
  if (input.discount_type === 'percentage' && discountValue > 100) {
    throw new Error('Percentage discount cannot exceed 100%.');
  }

  let existingUsed = 0;
  const refDoc = doc(db, 'coupons', code);
  const existingSnap = await getDoc(refDoc);
  if (existingSnap.exists()) {
    existingUsed = Number((existingSnap.data() as Record<string, unknown>).usedCount ?? 0);
  }

  const payload = sanitizeOptionalFields(
    {
      code,
      eventId: (input.event_id || 'ALL').trim(),
      discountType: input.discount_type,
      discountValue,
      maxUses: Math.max(0, Math.floor(Number(input.max_uses) || 0)),
      usedCount: existingUsed,
      expiresAt: input.expires_at ? new Date(input.expires_at).toISOString() : undefined,
      active: Boolean(input.active),
      updatedAt: serverTimestamp(),
      ...(existingSnap.exists() ? {} : { createdAt: serverTimestamp() }),
    },
    existingSnap.exists(),
  );

  try {
    if (existingSnap.exists()) {
      await updateDoc(refDoc, payload);
      await recordAdminActivity('coupon_updated', 'coupons', code, {});
    } else {
      await setDoc(refDoc, payload);
      await recordAdminActivity('coupon_created', 'coupons', code, {});
    }
    const list = await listCouponsAdmin();
    return list.find((c) => c.code === code)!;
  } catch (err) {
    handleFirestoreError(err, existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE, `coupons/${code}`);
    throw err;
  }
}

export async function deleteCouponAdmin(code: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', code));
    await recordAdminActivity('coupon_deleted', 'coupons', code, {});
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `coupons/${code}`);
  }
}

export async function listEventRegistrationsAdmin(eventId: string): Promise<AdminRegistrationRow[]> {
  try {
    const [regsSnap, tiersSnap, ticketsSnap] = await Promise.all([
      getDocs(query(collection(db, 'registrations'), where('eventId', '==', eventId))),
      getDocs(collection(db, 'events', eventId, 'ticket_types')),
      getDocs(query(collection(db, 'tickets'), where('eventId', '==', eventId))),
    ]);

    const tierMap = new Map<string, Record<string, unknown>>();
    tiersSnap.docs.forEach((d) => tierMap.set(d.id, d.data() as Record<string, unknown>));

    const ticketsByReg = new Map<string, AdminRegistrationRow['tickets']>();
    ticketsSnap.docs.forEach((d) => {
      const t = d.data() as Record<string, unknown>;
      const regId = String(t.registrationId ?? '');
      const list = ticketsByReg.get(regId) ?? [];
      list.push({
        id: d.id,
        ticket_code: String(t.ticketCode ?? ''),
        attendee_name: String(t.attendeeName ?? ''),
        check_in_status: String(t.checkInStatus ?? 'unused'),
        checked_in_at: t.checkedInAt ? tsToIso(t.checkedInAt) : null,
      });
      ticketsByReg.set(regId, list);
    });

    return regsSnap.docs
      .map((d) => {
        const r = d.data() as Record<string, unknown>;
        const tier = tierMap.get(String(r.ticketTypeId ?? ''));
        return {
          id: d.id,
          event_id: String(r.eventId ?? eventId),
          user_id: String(r.userId ?? ''),
          ticket_type_id: String(r.ticketTypeId ?? ''),
          quantity: Number(r.quantity ?? 1),
          total_amount_kes: Number(r.totalAmountKes ?? 0),
          payment_status: String(r.paymentStatus ?? 'pending'),
          status: String(r.status ?? 'pending'),
          created_at: tsToIso(r.createdAt),
          attendee_name: String(r.attendeeName ?? 'Registered Member'),
          attendee_email: String(r.attendeeEmail ?? '—'),
          attendee_phone: String(r.attendeePhone ?? '—'),
          tier_name_en: String(tier?.nameEn ?? 'Standard'),
          tier_kind: String(tier?.tier ?? 'standard'),
          tickets: ticketsByReg.get(d.id) ?? [],
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'registrations');
    return [];
  }
}

export async function cancelRegistrationAdmin(registrationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'registrations', registrationId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    const ticketsSnap = await getDocs(
      query(collection(db, 'tickets'), where('registrationId', '==', registrationId)),
    );
    await Promise.all(
      ticketsSnap.docs.map((t) =>
        updateDoc(doc(db, 'tickets', t.id), { checkInStatus: 'cancelled' }),
      ),
    );
    await recordAdminActivity('registration_cancelled', 'registrations', registrationId, {});
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `registrations/${registrationId}`);
  }
}

export function neutralizeCsvCell(value: unknown): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildAttendeesCsvContent(rows: AdminRegistrationRow[]): string {
  const headers = [
    'Registration ID',
    'Attendee Name',
    'Member Email',
    'Telephone',
    'Ticket Category',
    'Tier',
    'Quantity',
    'Total KES',
    'Booking Status',
    'Payment Status',
    'Issued Ticket Codes',
    'Check-In Status',
    'Registered At',
  ];

  const lines = [headers.map(neutralizeCsvCell).join(',')];

  for (const row of rows) {
    const ticketCodes = row.tickets.map((t) => t.ticket_code).join(' | ') || 'Pending Payment';
    const checkInSummary =
      row.tickets.length > 0
        ? row.tickets.map((t) => `${t.ticket_code}:${t.check_in_status}`).join(' | ')
        : 'Not Issued';
    lines.push(
      [
        row.id,
        row.attendee_name,
        row.attendee_email,
        row.attendee_phone,
        row.tier_name_en,
        row.tier_kind,
        row.quantity,
        row.total_amount_kes,
        row.status,
        row.payment_status,
        ticketCodes,
        checkInSummary,
        row.created_at,
      ]
        .map(neutralizeCsvCell)
        .join(','),
    );
  }

  return lines.join('\n');
}

export function parseTicketQrInput(rawInput: string): {
  ticketCode: string;
  tokenPayload: string | null;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ticketCode: '', tokenPayload: null };
  }
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes('ticket=')) {
    try {
      const parsedUrl = trimmed.startsWith('http')
        ? new URL(trimmed)
        : new URL(trimmed, 'https://mwalimuhub.invalid');
      const ticketParam = parsedUrl.searchParams.get('ticket');
      if (ticketParam) {
        return parseTicketQrInput(ticketParam);
      }
    } catch {
      // Fall through
    }
  }
  if (trimmed.startsWith('MHK1|')) {
    const parts = trimmed.split('|');
    if (parts.length >= 3 && parts[1]) {
      return {
        ticketCode: parts[1].trim().toUpperCase(),
        tokenPayload: trimmed,
      };
    }
  }
  return {
    ticketCode: trimmed.toUpperCase(),
    tokenPayload: null,
  };
}

export async function verifyEventTicketCheckInAdmin(
  eventId: string,
  rawScanInput: string,
): Promise<CheckInVerificationResult> {
  const parsed = parseTicketQrInput(rawScanInput);
  if (!parsed.ticketCode) {
    return { result: 'invalid', reason: 'Enter or scan a ticket code first.' };
  }

  const operatorUid = auth.currentUser?.uid ?? 'admin_operator';
  const checkInId = generateSafeId('chk');

  try {
    const qSnap = await getDocs(
      query(collection(db, 'tickets'), where('ticketCode', '==', parsed.ticketCode)),
    );

    const matchingDoc = qSnap.docs.find((d) => String(d.data().eventId) === eventId);
    if (!matchingDoc) {
      await setDoc(doc(db, 'check_ins', checkInId), {
        ticketId: 'unknown',
        eventId,
        operatorUid,
        result: 'invalid',
        createdAt: serverTimestamp(),
      });
      return {
        result: 'invalid',
        ticket_code: parsed.ticketCode,
        reason: 'Ticket code not found for this event.',
        scanned_at: new Date().toISOString(),
      };
    }

    const ticketRef = doc(db, 'tickets', matchingDoc.id);
    const outcome = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ticketRef);
      if (!snap.exists()) {
        return {
          result: 'invalid' as CheckInOutcome,
          reason: 'Ticket record no longer exists.',
        };
      }

      const t = snap.data() as Record<string, unknown>;
      if (parsed.tokenPayload && t.qrToken && String(t.qrToken) !== parsed.tokenPayload) {
        tx.set(doc(db, 'check_ins', checkInId), {
          ticketId: snap.id,
          eventId,
          operatorUid,
          result: 'invalid',
          createdAt: serverTimestamp(),
        });
        return {
          result: 'invalid' as CheckInOutcome,
          reason: 'QR security token mismatch.',
          ticket_id: snap.id,
          ticket_code: String(t.ticketCode ?? parsed.ticketCode),
          attendee_name: String(t.attendeeName ?? ''),
          ticket_category: String(t.ticketCategory ?? ''),
          payment_status: String(t.paymentStatus ?? ''),
        };
      }

      const payStatus = String(t.paymentStatus ?? 'unpaid');
      const checkStatus = String(t.checkInStatus ?? 'unused');

      if (checkStatus === 'cancelled' || payStatus === 'refunded') {
        tx.set(doc(db, 'check_ins', checkInId), {
          ticketId: snap.id,
          eventId,
          operatorUid,
          result: 'cancelled',
          createdAt: serverTimestamp(),
        });
        return {
          result: 'cancelled' as CheckInOutcome,
          reason: 'This ticket was cancelled or refunded and cannot be admitted.',
          ticket_id: snap.id,
          ticket_code: String(t.ticketCode ?? parsed.ticketCode),
          attendee_name: String(t.attendeeName ?? ''),
          ticket_category: String(t.ticketCategory ?? ''),
          payment_status: payStatus,
        };
      }

      if (payStatus === 'unpaid') {
        tx.set(doc(db, 'check_ins', checkInId), {
          ticketId: snap.id,
          eventId,
          operatorUid,
          result: 'unpaid',
          createdAt: serverTimestamp(),
        });
        return {
          result: 'unpaid' as CheckInOutcome,
          reason: 'Payment has not yet been confirmed for this pass.',
          ticket_id: snap.id,
          ticket_code: String(t.ticketCode ?? parsed.ticketCode),
          attendee_name: String(t.attendeeName ?? ''),
          ticket_category: String(t.ticketCategory ?? ''),
          payment_status: payStatus,
        };
      }

      if (checkStatus === 'checked-in') {
        tx.set(doc(db, 'check_ins', checkInId), {
          ticketId: snap.id,
          eventId,
          operatorUid,
          result: 'already-used',
          createdAt: serverTimestamp(),
        });
        return {
          result: 'already-used' as CheckInOutcome,
          reason: 'Duplicate scan blocked: this ticket was already admitted earlier.',
          ticket_id: snap.id,
          ticket_code: String(t.ticketCode ?? parsed.ticketCode),
          attendee_name: String(t.attendeeName ?? ''),
          ticket_category: String(t.ticketCategory ?? ''),
          payment_status: payStatus,
          checked_in_at: t.checkedInAt ? tsToIso(t.checkedInAt) : null,
        };
      }

      tx.update(ticketRef, {
        checkInStatus: 'checked-in',
        checkedInAt: serverTimestamp(),
      });
      tx.set(doc(db, 'check_ins', checkInId), {
        ticketId: snap.id,
        eventId,
        operatorUid,
        result: 'valid',
        createdAt: serverTimestamp(),
      });

      return {
        result: 'valid' as CheckInOutcome,
        reason: 'Valid pass verified and admitted.',
        ticket_id: snap.id,
        ticket_code: String(t.ticketCode ?? parsed.ticketCode),
        attendee_name: String(t.attendeeName ?? ''),
        ticket_category: String(t.ticketCategory ?? ''),
        payment_status: payStatus,
        checked_in_at: new Date().toISOString(),
      };
    });

    return {
      ...outcome,
      scanned_at: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'check_ins');
    throw err;
  }
}

export async function fetchEventAttendanceStatsAdmin(
  eventId: string,
): Promise<EventAttendanceStats> {
  const [eventSnap, regsSnap, ticketsSnap, checkInsSnap, paymentsSnap] = await Promise.all([
    getDoc(doc(db, 'events', eventId)),
    getDocs(query(collection(db, 'registrations'), where('eventId', '==', eventId))),
    getDocs(query(collection(db, 'tickets'), where('eventId', '==', eventId))),
    getDocs(query(collection(db, 'check_ins'), where('eventId', '==', eventId))),
    getDocs(query(collection(db, 'payments'), where('eventId', '==', eventId))),
  ]);

  const evt = eventSnap.exists() ? (eventSnap.data() as Record<string, unknown>) : {};
  let confirmedRegs = 0;
  let pendingRegs = 0;
  let cancelledRegs = 0;
  let activeSeatCount = 0;

  regsSnap.docs.forEach((d) => {
    const r = d.data() as Record<string, unknown>;
    if (r.status === 'confirmed') {
      confirmedRegs += 1;
      activeSeatCount += Number(r.quantity ?? 1);
    } else if (r.status === 'pending') {
      pendingRegs += 1;
      activeSeatCount += Number(r.quantity ?? 1);
    } else if (r.status === 'cancelled') {
      cancelledRegs += 1;
    }
  });

  let checkedInTickets = 0;
  let unusedValidTickets = 0;
  let unpaidTickets = 0;
  let cancelledTickets = 0;

  ticketsSnap.docs.forEach((d) => {
    const t = d.data() as Record<string, unknown>;
    if (t.checkInStatus === 'checked-in') checkedInTickets += 1;
    else if (t.checkInStatus === 'cancelled') cancelledTickets += 1;
    else if (t.paymentStatus === 'unpaid') unpaidTickets += 1;
    else unusedValidTickets += 1;
  });

  let validScans = 0;
  let alreadyUsedScans = 0;
  let invalidScans = 0;
  let unpaidScans = 0;
  let cancelledScans = 0;

  checkInsSnap.docs.forEach((d) => {
    const res = String(d.data().result ?? 'invalid');
    if (res === 'valid') validScans += 1;
    else if (res === 'already-used') alreadyUsedScans += 1;
    else if (res === 'unpaid') unpaidScans += 1;
    else if (res === 'cancelled') cancelledScans += 1;
    else invalidScans += 1;
  });

  let confirmedRev = 0;
  let refundedAmt = 0;
  paymentsSnap.docs.forEach((d) => {
    const p = d.data() as Record<string, unknown>;
    if (p.status === 'confirmed') confirmedRev += Number(p.amountKes ?? 0);
    else if (p.status === 'refunded') refundedAmt += Number(p.refundAmountKes ?? p.amountKes ?? 0);
  });

  return {
    event_id: eventId,
    capacity: Number(evt.capacity ?? 0),
    registered_count: activeSeatCount || Number(evt.registeredCount ?? 0),
    confirmed_registrations: confirmedRegs,
    pending_registrations: pendingRegs,
    cancelled_registrations: cancelledRegs,
    issued_tickets: ticketsSnap.size,
    checked_in_tickets: checkedInTickets,
    unused_valid_tickets: unusedValidTickets,
    unpaid_tickets: unpaidTickets,
    cancelled_tickets: cancelledTickets,
    total_scan_attempts: checkInsSnap.size,
    valid_scans: validScans,
    already_used_scans: alreadyUsedScans,
    invalid_scans: invalidScans,
    unpaid_scans: unpaidScans,
    cancelled_scans: cancelledScans,
    confirmed_revenue_kes: confirmedRev,
    refunded_amount_kes: refundedAmt,
  };
}

export async function listEventCheckInsAdmin(
  eventId: string,
  limitCount = 60,
): Promise<AdminCheckInLogRow[]> {
  try {
    const [logsSnap, ticketsSnap] = await Promise.all([
      getDocs(query(collection(db, 'check_ins'), where('eventId', '==', eventId))),
      getDocs(query(collection(db, 'tickets'), where('eventId', '==', eventId))),
    ]);

    const ticketMap = new Map<string, Record<string, unknown>>();
    ticketsSnap.docs.forEach((d) => ticketMap.set(d.id, d.data() as Record<string, unknown>));

    return logsSnap.docs
      .map((d) => {
        const l = d.data() as Record<string, unknown>;
        const t = ticketMap.get(String(l.ticketId ?? ''));
        return {
          id: d.id,
          ticket_id: String(l.ticketId ?? ''),
          ticket_code: String(t?.ticketCode ?? l.ticketId ?? 'UNKNOWN'),
          attendee_name: String(t?.attendeeName ?? 'Unknown Attendee'),
          ticket_category: String(t?.ticketCategory ?? '—'),
          result: (l.result as CheckInOutcome) || 'invalid',
          operator_id: String(l.operatorUid ?? ''),
          operator_name: OWNER_CMS_EMAIL,
          scanned_at: tsToIso(l.createdAt),
        } satisfies AdminCheckInLogRow;
      })
      .sort((a, b) => b.scanned_at.localeCompare(a.scanned_at))
      .slice(0, limitCount);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'check_ins');
    return [];
  }
}

export async function listPaymentsAdmin(): Promise<AdminPaymentRow[]> {
  try {
    const [paySnap, eventsSnap, regsSnap] = await Promise.all([
      getDocs(collection(db, 'payments')),
      getDocs(collection(db, 'events')),
      getDocs(collection(db, 'registrations')),
    ]);

    const eventsMap = new Map<string, Record<string, unknown>>();
    eventsSnap.docs.forEach((d) => eventsMap.set(d.id, d.data() as Record<string, unknown>));
    const regsMap = new Map<string, Record<string, unknown>>();
    regsSnap.docs.forEach((d) => regsMap.set(d.id, d.data() as Record<string, unknown>));

    return paySnap.docs
      .map((d) => {
        const p = d.data() as Record<string, unknown>;
        const reg = regsMap.get(String(p.registrationId ?? ''));
        const eventId = p.eventId ? String(p.eventId) : reg?.eventId ? String(reg.eventId) : null;
        const evt = eventId ? eventsMap.get(eventId) : undefined;
        return {
          id: d.id,
          registration_id: String(p.registrationId ?? ''),
          user_id: String(p.userId ?? ''),
          event_id: eventId,
          event_title_en: String(evt?.titleEn ?? 'Event Registration'),
          attendee_name: String(reg?.attendeeName ?? 'Registered Member'),
          attendee_email: String(reg?.attendeeEmail ?? '—'),
          provider: (p.provider as AdminPaymentRow['provider']) || 'mpesa',
          provider_reference: String(p.providerRef ?? ''),
          gateway_checkout_id: p.gatewayCheckoutId ? String(p.gatewayCheckoutId) : null,
          mpesa_receipt_number: p.mpesaReceiptNumber ? String(p.mpesaReceiptNumber) : null,
          payer_phone: p.payerPhone ? String(p.payerPhone) : null,
          amount_kes: Number(p.amountKes ?? 0),
          currency: String(p.currency ?? 'KES'),
          status: (p.status as AdminPaymentRow['status']) || 'initiated',
          failure_reason: p.failureReason ? String(p.failureReason) : null,
          refund_amount_kes: Number(p.refundAmountKes ?? 0),
          refund_reference: p.refundReference ? String(p.refundReference) : null,
          refund_reason: p.refundReason ? String(p.refundReason) : null,
          refunded_at: p.refundedAt ? String(p.refundedAt) : null,
          reconciled_at: p.reconciledAt ? String(p.reconciledAt) : null,
          created_at: tsToIso(p.createdAt),
        } satisfies AdminPaymentRow;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'payments');
    return [];
  }
}

export async function confirmPaymentAndIssueTicketsAdmin(
  paymentId: string,
  receiptRef?: string,
): Promise<void> {
  const payRef = doc(db, 'payments', paymentId);
  const paySnap = await getDoc(payRef);
  if (!paySnap.exists()) throw new Error('Payment record not found.');
  const pay = paySnap.data() as Record<string, unknown>;
  const regId = String(pay.registrationId ?? '');
  const regRef = doc(db, 'registrations', regId);
  const regSnap = await getDoc(regRef);
  if (!regSnap.exists()) throw new Error('Associated registration not found.');
  const reg = regSnap.data() as Record<string, unknown>;

  const eventId = String(reg.eventId ?? pay.eventId ?? '');
  const tierSnap = await getDoc(doc(db, 'events', eventId, 'ticket_types', String(reg.ticketTypeId ?? '')));
  const ticketCategory = tierSnap.exists()
    ? String((tierSnap.data() as Record<string, unknown>).nameEn ?? 'Standard Pass').slice(0, 80)
    : 'Paid Pass';

  await updateDoc(payRef, {
    status: 'confirmed',
    ...(receiptRef?.trim() ? { mpesaReceiptNumber: receiptRef.trim().slice(0, 120) } : {}),
    reconciledAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  });

  await updateDoc(regRef, {
    status: 'confirmed',
    paymentStatus: 'paid',
    updatedAt: serverTimestamp(),
  });

  const existingTickets = await getDocs(
    query(collection(db, 'tickets'), where('registrationId', '==', regId)),
  );
  if (existingTickets.empty) {
    const qty = Math.max(1, Number(reg.quantity ?? 1));
    for (let i = 0; i < qty; i++) {
      const ticketId = generateSafeId('tkt');
      const ticketCode = `MHK-${generateRandomHex(8).toUpperCase()}`;
      const tokenHash = generateRandomHex(32);
      const qrToken = `MHK1|${ticketCode}|${tokenHash}`;
      await setDoc(doc(db, 'tickets', ticketId), {
        registrationId: regId,
        eventId,
        userId: String(reg.userId ?? pay.userId ?? ''),
        ticketCode,
        tokenHash,
        qrToken,
        attendeeName: String(reg.attendeeName ?? 'Attendee'),
        ticketCategory,
        paymentStatus: 'paid',
        checkInStatus: 'unused',
        createdAt: serverTimestamp(),
      });
    }
  }

  await recordAdminActivity('payment_confirmed_manual', 'payments', paymentId, {
    registration_id: regId,
  });
}

export async function reconcilePaymentAdmin(paymentId: string): Promise<{
  status: string;
  detail?: string;
}> {
  const paySnap = await getDoc(doc(db, 'payments', paymentId));
  if (!paySnap.exists()) throw new Error('Payment record not found.');
  const data = paySnap.data() as Record<string, unknown>;
  await updateDoc(doc(db, 'payments', paymentId), {
    reconciledAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  });
  return {
    status: String(data.status ?? 'initiated'),
    detail:
      data.status === 'confirmed'
        ? 'Confirmed in Firestore.'
        : 'Pending live gateway webhook or manual receipt confirmation.',
  };
}

export async function refundPaymentAdmin(input: {
  paymentId: string;
  provider: 'mpesa' | 'card' | 'free';
  refundReason: string;
  refundAmountKes?: number;
  externalRefundReference?: string;
}): Promise<{ refundReference: string; refundAmountKes: number }> {
  const payRef = doc(db, 'payments', input.paymentId);
  const paySnap = await getDoc(payRef);
  if (!paySnap.exists()) throw new Error('Payment record not found.');
  const pay = paySnap.data() as Record<string, unknown>;

  const amount = Math.max(0, Number(input.refundAmountKes ?? pay.amountKes ?? 0));
  const refCode = input.externalRefundReference?.trim() || `REF-${Date.now().toString(36).toUpperCase()}`;

  await updateDoc(payRef, {
    status: 'refunded',
    refundAmountKes: amount,
    refundReference: refCode,
    refundReason: input.refundReason.trim().slice(0, 500),
    refundedAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  });

  const regId = String(pay.registrationId ?? '');
  if (regId) {
    await updateDoc(doc(db, 'registrations', regId), {
      status: 'cancelled',
      paymentStatus: 'refunded',
      updatedAt: serverTimestamp(),
    });
    const ticketsSnap = await getDocs(
      query(collection(db, 'tickets'), where('registrationId', '==', regId)),
    );
    await Promise.all(
      ticketsSnap.docs.map((t) =>
        updateDoc(doc(db, 'tickets', t.id), {
          paymentStatus: 'refunded',
          checkInStatus: 'cancelled',
        }),
      ),
    );
  }

  await recordAdminActivity('payment_refunded', 'payments', input.paymentId, {
    refund_reference: refCode,
    amount_kes: amount,
  });

  return { refundReference: refCode, refundAmountKes: amount };
}

// ---------------------------------------------------------
// Newsletter Campaigns & Event Broadcasts
// ---------------------------------------------------------

export async function listNewsletterCampaignsAdmin(): Promise<NewsletterCampaignRow[]> {
  try {
    const snap = await getDocs(collection(db, 'newsletter_campaigns'));
    return snap.docs
      .map((d) => {
        const c = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          subject_en: String(c.subjectEn ?? ''),
          subject_sw: String(c.subjectSw ?? ''),
          body_en: String(c.bodyEn ?? ''),
          body_sw: String(c.bodySw ?? ''),
          target_language:
            c.targetLanguage === 'en' || c.targetLanguage === 'sw' ? c.targetLanguage : 'all',
          status: (c.status as NewsletterCampaignRow['status']) || 'draft',
          recipient_count: Number(c.recipientCount ?? 0),
          sent_count: Number(c.sentCount ?? 0),
          failed_count: Number(c.failedCount ?? 0),
          last_error: c.lastError ? String(c.lastError) : null,
          sent_at: c.sentAt ? String(c.sentAt) : null,
          created_at: tsToIso(c.createdAt),
          updated_at: c.updatedAt ? tsToIso(c.updatedAt) : undefined,
        } satisfies NewsletterCampaignRow;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'newsletter_campaigns');
    return [];
  }
}

export async function upsertNewsletterCampaignAdmin(input: {
  id?: string;
  subject_en: string;
  subject_sw: string;
  body_en: string;
  body_sw: string;
  target_language: 'all' | 'en' | 'sw';
}): Promise<NewsletterCampaignRow> {
  const id = input.id || generateSafeId('camp');
  const payload: Record<string, unknown> = {
    subjectEn: input.subject_en.trim(),
    subjectSw: input.subject_sw.trim() || input.subject_en.trim(),
    bodyEn: input.body_en.trim(),
    bodySw: input.body_sw.trim() || input.body_en.trim(),
    targetLanguage: input.target_language,
    status: 'draft',
    updatedAt: serverTimestamp(),
    ...(input.id ? {} : { createdAt: serverTimestamp(), recipientCount: 0, sentCount: 0, failedCount: 0 }),
  };

  try {
    if (input.id) {
      await updateDoc(doc(db, 'newsletter_campaigns', id), payload);
      await recordAdminActivity('newsletter_campaign_updated', 'newsletter_campaigns', id, {
        target_language: input.target_language,
      });
    } else {
      await setDoc(doc(db, 'newsletter_campaigns', id), payload);
      await recordAdminActivity('newsletter_campaign_created', 'newsletter_campaigns', id, {
        target_language: input.target_language,
      });
    }
    const list = await listNewsletterCampaignsAdmin();
    return list.find((c) => c.id === id)!;
  } catch (err) {
    handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, `newsletter_campaigns/${id}`);
    throw err;
  }
}

export async function deleteNewsletterCampaignAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'newsletter_campaigns', id));
    await recordAdminActivity('newsletter_campaign_deleted', 'newsletter_campaigns', id, {});
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `newsletter_campaigns/${id}`);
  }
}

export async function dispatchNewsletterCampaignAdmin(
  campaignId: string,
  _testEmail?: string,
): Promise<{
  delivered: boolean;
  emailConfigured: boolean;
  sentCount: number;
  failedCount: number;
  eligibleCount: number;
  message: string;
}> {
  const subs = await listSubscribersAdmin();
  const eligibleCount = subs.filter((s) => s.status === 'active').length;

  await updateDoc(doc(db, 'newsletter_campaigns', campaignId), {
    recipientCount: eligibleCount,
    lastError: 'Transactional email provider API (e.g. Resend / SendGrid) not yet connected.',
    updatedAt: serverTimestamp(),
  });

  return {
    delivered: false,
    emailConfigured: false,
    sentCount: 0,
    failedCount: 0,
    eligibleCount,
    message: `Campaign saved with ${eligibleCount} active subscriber(s). Automated bulk delivery requires connecting an external email provider API.`,
  };
}

export async function listEventsForUpdatesAdmin(): Promise<
  { id: string; slug: string; title_en: string; title_sw: string; start_at: string; status: string }[]
> {
  const rows = await listCmsRecords('events', 'start_at', false);
  return rows.slice(0, 40).map((r) => ({
    id: String(r.id),
    slug: String(r.slug ?? ''),
    title_en: String(r.title_en ?? ''),
    title_sw: String(r.title_sw ?? ''),
    start_at: String(r.start_at ?? ''),
    status: String(r.status ?? 'draft'),
  }));
}

export async function dispatchEventUpdateAdmin(input: {
  eventId: string;
  headlineEn: string;
  headlineSw: string;
  bodyEn: string;
  bodySw: string;
}): Promise<{
  delivered: boolean;
  emailConfigured: boolean;
  sentCount: number;
  failedCount: number;
  recipientCount: number;
  message: string;
}> {
  const regs = await listEventRegistrationsAdmin(input.eventId);
  const activeCount = regs.filter((r) => r.status !== 'cancelled').length;
  await recordAdminActivity('event_update_prepared', 'events', input.eventId, {
    recipients: activeCount,
  });

  return {
    delivered: false,
    emailConfigured: false,
    sentCount: 0,
    failedCount: 0,
    recipientCount: activeCount,
    message: `Update prepared for ${activeCount} active registration(s). Connect an automated email provider to dispatch live emails.`,
  };
}
