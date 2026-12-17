import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase.ts';
import { handleFirestoreError, OperationType } from '../firestore-errors.ts';
import { isValidKenyanOrIntlPhone, syncOwnNewsletterPreference } from './auth.ts';
import {
  fetchPublicSettings,
  fetchPublishedArticles,
  fetchPublishedEvents,
  fetchPublishedOpportunities,
  fetchPublishedPageBySlug,
  fetchPublishedProgrammes,
  fetchPublishedResources,
  fetchPublishedTeam,
  fetchPublishedTestimonials,
  fetchVerifiedPartners,
  submitContactMessage,
  subscribeNewsletter,
} from '../public-data.ts';
import type { Locale } from '../../types/database.ts';

export interface MemberRegistrationRow {
  id: string;
  eventId: string;
  eventSlug?: string;
  eventTitleEn?: string;
  eventTitleSw?: string;
  eventStartAt?: string;
  eventEndAt?: string;
  eventVenueEn?: string;
  eventVenueSw?: string;
  eventFormat?: string;
  ticketTypeNameEn?: string;
  ticketTypeNameSw?: string;
  ticketTier?: string;
  quantity: number;
  subtotalKes?: number;
  discountKes?: number;
  couponCode?: string;
  totalAmountKes: number;
  paymentStatus: string;
  status: string;
  createdAt: string;
}

export interface MemberTicketRow {
  id: string;
  registrationId: string;
  eventId: string;
  eventSlug?: string;
  eventTitleEn?: string;
  eventTitleSw?: string;
  eventStartAt?: string;
  eventVenueEn?: string;
  eventVenueSw?: string;
  ticketCode: string;
  qrToken?: string;
  attendeeName: string;
  ticketCategory: string;
  paymentStatus: string;
  checkInStatus: string;
  checkedInAt?: string;
  emailDeliveredAt?: string;
  qrStoragePath?: string;
  createdAt: string;
}

export interface MemberPaymentRow {
  id: string;
  registrationId: string;
  eventTitleEn?: string;
  eventTitleSw?: string;
  eventSlug?: string;
  provider: string;
  providerReference: string;
  gatewayCheckoutId?: string;
  mpesaReceiptNumber?: string;
  payerPhone?: string;
  failureReason?: string;
  refundAmountKes?: number;
  refundReference?: string;
  refundedAt?: string;
  amountKes: number;
  currency: string;
  status: string;
  createdAt: string;
}

export interface PaymentInitiationResult {
  initiated: boolean;
  gatewayConfigured: boolean;
  provider: 'mpesa' | 'card';
  providerReference?: string;
  gatewayCheckoutId?: string;
  checkoutUrl?: string;
  customerMessage?: string;
  error?: string;
}

export interface PaymentReconcileResult {
  reconciled: boolean;
  gatewayConfigured: boolean;
  status?: string;
  pending?: boolean;
  detail?: string;
  error?: string;
}

export interface EventTicketTierRow {
  id: string;
  eventId: string;
  nameEn: string;
  nameSw: string;
  descriptionEn?: string;
  descriptionSw?: string;
  tier: string;
  priceKes: number;
  quantityTotal: number;
  quantitySold: number;
  minQuantity: number;
  maxQuantity: number;
  salesEndAt?: string;
  status: string;
}

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  discountType?: 'percentage' | 'fixed_kes';
  discountValue?: number;
  discountKes: number;
  finalTotalKes: number;
  reason?: string;
}

export interface ActiveEventRegistrationSummary {
  id: string;
  status: string;
  paymentStatus: string;
  quantity: number;
  totalAmountKes: number;
  createdAt: string;
}

export interface IssuedRegistrationTicketSummary {
  ticketCode: string;
  qrToken?: string;
  attendeeName: string;
  ticketCategory: string;
}

export interface EmailDeliveryResponse {
  attempted: boolean;
  delivered: boolean;
  emailConfigured: boolean;
  message: string;
}

export interface SubscribeNewsletterResult {
  subscribed: boolean;
  emailDelivered: boolean;
  emailConfigured: boolean;
  message: string;
}

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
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
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}${Math.random().toString(16).slice(2)}`.slice(
    0,
    length,
  );
}

// Re-export public readers for backward module compatibility
export const fetchSupabasePublicSettings = fetchPublicSettings;
export const fetchSupabasePublishedPageBySlug = fetchPublishedPageBySlug;
export const fetchSupabaseProgrammes = fetchPublishedProgrammes;
export const fetchSupabaseEvents = fetchPublishedEvents;
export const fetchSupabaseArticles = fetchPublishedArticles;
export const fetchSupabaseOpportunities = fetchPublishedOpportunities;
export const fetchSupabaseResources = fetchPublishedResources;
export const fetchSupabaseTeam = fetchPublishedTeam;
export const fetchSupabaseVerifiedPartners = fetchVerifiedPartners;
export const fetchSupabaseTestimonials = fetchPublishedTestimonials;
export const submitSupabaseContactMessage = submitContactMessage;

export async function subscribeSupabaseNewsletter(
  emailRaw: string,
  preferredLanguage: Locale,
  consentGiven: boolean,
  consentSource = 'website-form',
): Promise<SubscribeNewsletterResult> {
  const res = await subscribeNewsletter(emailRaw, preferredLanguage, consentGiven, consentSource);
  return {
    subscribed: res.subscribed,
    emailDelivered: res.emailDelivered,
    emailConfigured: res.emailConfigured,
    message:
      res.message ||
      'Subscription saved to Firestore. Automated confirmation email requires a connected mail provider.',
  };
}

export async function unsubscribeNewsletterByToken(token: string): Promise<{
  unsubscribed: boolean;
  maskedEmail?: string;
  preferredLanguage?: Locale;
  alreadyUnsubscribed?: boolean;
  error?: string;
}> {
  const trimmed = token.trim();
  if (!trimmed) {
    return { unsubscribed: false, error: 'Missing unsubscribe token.' };
  }
  const current = auth.currentUser;
  if (current) {
    try {
      await syncOwnNewsletterPreference(false, 'en');
      const email = current.email ?? '';
      const maskedEmail = email.includes('@')
        ? `${email.slice(0, 2)}***@${email.split('@')[1]}`
        : undefined;
      return {
        unsubscribed: true,
        maskedEmail,
        preferredLanguage: 'en',
      };
    } catch (err) {
      return {
        unsubscribed: false,
        error: err instanceof Error ? err.message : 'Unable to update newsletter preference.',
      };
    }
  }
  return {
    unsubscribed: false,
    error:
      'Sign in to your Mwalimu Hub account to opt out directly in Profile settings, or contact support@mwalimuhub.co.ke for immediate removal.',
  };
}

export async function fetchEventTicketingState(eventId: string): Promise<{
  tiers: EventTicketTierRow[];
  schemaReady: boolean;
}> {
  if (!eventId) return { tiers: [], schemaReady: true };
  try {
    const snap = await getDocs(collection(db, 'events', eventId, 'ticket_types'));
    const tiers: EventTicketTierRow[] = snap.docs
      .map((d) => {
        const row = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          eventId: String(row.eventId ?? eventId),
          nameEn: String(row.nameEn ?? ''),
          nameSw: String(row.nameSw ?? ''),
          descriptionEn: row.descriptionEn ? String(row.descriptionEn) : undefined,
          descriptionSw: row.descriptionSw ? String(row.descriptionSw) : undefined,
          tier: String(row.tier ?? 'standard'),
          priceKes: Number(row.priceKes ?? 0),
          quantityTotal: Number(row.quantityTotal ?? 0),
          quantitySold: Number(row.quantitySold ?? 0),
          minQuantity: Math.max(1, Number(row.minQuantity ?? 1)),
          maxQuantity: Math.max(1, Number(row.maxQuantity ?? 10)),
          salesEndAt: row.salesEndAt ? String(row.salesEndAt) : undefined,
          status: String(row.status ?? 'active'),
        };
      })
      .sort((a, b) => a.priceKes - b.priceKes);

    return { tiers, schemaReady: true };
  } catch {
    return { tiers: [], schemaReady: true };
  }
}

export async function fetchEventTicketTypes(eventId: string): Promise<EventTicketTierRow[]> {
  const state = await fetchEventTicketingState(eventId);
  return state.tiers;
}

export async function validateEventCoupon(input: {
  code: string;
  eventId: string;
  subtotalKes: number;
}): Promise<CouponValidationResult> {
  const normalized = input.code.trim().toUpperCase();
  if (!normalized || !/^[A-Z0-9_-]{2,40}$/.test(normalized)) {
    return {
      valid: false,
      code: normalized,
      discountKes: 0,
      finalTotalKes: input.subtotalKes,
      reason: 'Enter a valid promo code (letters, numbers, dashes).',
    };
  }

  try {
    const snap = await getDoc(doc(db, 'coupons', normalized));
    if (!snap.exists()) {
      return {
        valid: false,
        code: normalized,
        discountKes: 0,
        finalTotalKes: input.subtotalKes,
        reason: 'Promo code not found.',
      };
    }

    const d = snap.data() as Record<string, unknown>;
    if (!d.active) {
      return {
        valid: false,
        code: normalized,
        discountKes: 0,
        finalTotalKes: input.subtotalKes,
        reason: 'This promo code is currently inactive.',
      };
    }

    const targetEvent = String(d.eventId ?? 'ALL');
    if (targetEvent !== 'ALL' && targetEvent !== input.eventId) {
      return {
        valid: false,
        code: normalized,
        discountKes: 0,
        finalTotalKes: input.subtotalKes,
        reason: 'This promo code applies to a different event.',
      };
    }

    if (d.expiresAt && new Date(String(d.expiresAt)).getTime() <= Date.now()) {
      return {
        valid: false,
        code: normalized,
        discountKes: 0,
        finalTotalKes: input.subtotalKes,
        reason: 'This promo code has expired.',
      };
    }

    const maxUses = Number(d.maxUses ?? 0);
    const usedCount = Number(d.usedCount ?? 0);
    if (maxUses > 0 && usedCount >= maxUses) {
      return {
        valid: false,
        code: normalized,
        discountKes: 0,
        finalTotalKes: input.subtotalKes,
        reason: 'This promo code has reached its redemption limit.',
      };
    }

    const discountType = d.discountType === 'percentage' ? 'percentage' : 'fixed_kes';
    const discountValue = Number(d.discountValue ?? 0);
    const rawDiscount =
      discountType === 'percentage'
        ? Math.round((input.subtotalKes * Math.min(100, discountValue)) / 100)
        : Math.round(discountValue);
    const discountKes = Math.max(0, Math.min(input.subtotalKes, rawDiscount));
    const finalTotalKes = Math.max(0, input.subtotalKes - discountKes);

    return {
      valid: true,
      code: normalized,
      discountType,
      discountValue,
      discountKes,
      finalTotalKes,
    };
  } catch (err) {
    return {
      valid: false,
      code: normalized,
      discountKes: 0,
      finalTotalKes: input.subtotalKes,
      reason: err instanceof Error ? err.message : 'Unable to validate coupon.',
    };
  }
}

export async function fetchMemberActiveEventRegistration(
  eventId: string,
  userId: string,
): Promise<ActiveEventRegistrationSummary | null> {
  if (!eventId || !userId) return null;
  try {
    const snap = await getDocs(query(collection(db, 'registrations'), where('userId', '==', userId)));
    const matches = snap.docs
      .map((d): Record<string, unknown> & { id: string } => ({
        id: d.id,
        ...(d.data() as Record<string, unknown>),
      }))
      .filter(
        (r) =>
          String(r.eventId) === eventId &&
          (String(r.status) === 'pending' || String(r.status) === 'confirmed'),
      )
      .sort((a, b) => tsToIso(b.createdAt).localeCompare(tsToIso(a.createdAt)));

    const latest = matches[0];
    if (!latest) return null;

    return {
      id: latest.id,
      status: String(latest.status),
      paymentStatus: String(latest.paymentStatus),
      quantity: Number(latest.quantity ?? 1),
      totalAmountKes: Number(latest.totalAmountKes ?? 0),
      createdAt: tsToIso(latest.createdAt),
    };
  } catch {
    return null;
  }
}

export async function cancelOwnPendingRegistration(registrationId: string): Promise<void> {
  const path = `registrations/${registrationId}`;
  try {
    await updateDoc(doc(db, 'registrations', registrationId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function invokeDeliverTicketEmail(
  registrationId: string,
): Promise<EmailDeliveryResponse> {
  if (!registrationId) {
    return {
      attempted: false,
      delivered: false,
      emailConfigured: false,
      message: 'Missing registration reference.',
    };
  }
  return {
    attempted: false,
    delivered: false,
    emailConfigured: false,
    message:
      'Your official PDF ticket pass is ready to download directly from your Member Dashboard. Connect a server email provider to automate email attachments.',
  };
}

export async function initiateEventPayment(input: {
  registrationId: string;
  provider: 'mpesa' | 'card';
  phoneNumber?: string;
  returnSlug?: string;
}): Promise<PaymentInitiationResult> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) {
    return {
      initiated: false,
      gatewayConfigured: false,
      provider: input.provider,
      error: 'Please sign in with a verified account before initiating payment.',
    };
  }

  const phone = (input.phoneNumber ?? '').trim().slice(0, 32);
  if (input.provider === 'mpesa' && !isValidKenyanOrIntlPhone(phone)) {
    return {
      initiated: false,
      gatewayConfigured: false,
      provider: input.provider,
      error: 'Please enter a valid Safaricom M-Pesa phone number (e.g. 0712 345 678).',
    };
  }

  const regSnap = await getDoc(doc(db, 'registrations', input.registrationId));
  if (!regSnap.exists()) {
    return {
      initiated: false,
      gatewayConfigured: false,
      provider: input.provider,
      error: 'Registration record was not found.',
    };
  }

  const regData = regSnap.data() as Record<string, unknown>;
  const amountKes = Number(regData.totalAmountKes ?? 0);
  const eventId = String(regData.eventId ?? '');
  const paymentId = generateSafeId('pay');
  const providerRef = `MHK-${input.provider.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

  const payload: Record<string, unknown> = {
    registrationId: input.registrationId,
    eventId,
    userId: current.uid,
    provider: input.provider,
    providerRef,
    currency: 'KES',
    amountKes,
    status: 'initiated',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (phone) {
    payload.payerPhone = phone;
  }

  try {
    await setDoc(doc(db, 'payments', paymentId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `payments/${paymentId}`);
  }

  return {
    initiated: true,
    gatewayConfigured: false,
    provider: input.provider,
    providerReference: providerRef,
    customerMessage:
      input.provider === 'mpesa'
        ? `M-Pesa checkout request (${providerRef}) logged for ${phone}. Connect live Safaricom Daraja STK credentials to trigger mobile PIN prompts automatically, or ask Admin to confirm settlement.`
        : `Card checkout request (${providerRef}) logged. Connect live Stripe / card gateway credentials to process online card settlement.`,
  };
}

export async function reconcileMemberPayment(input: {
  paymentId?: string;
  registrationId?: string;
}): Promise<PaymentReconcileResult> {
  const current = auth.currentUser;
  if (!current) {
    return {
      reconciled: false,
      gatewayConfigured: false,
      error: 'Sign in required to check payment status.',
    };
  }

  try {
    let targetPayment: Record<string, unknown> | null = null;
    if (input.paymentId) {
      const snap = await getDoc(doc(db, 'payments', input.paymentId));
      if (snap.exists()) {
        targetPayment = snap.data() as Record<string, unknown>;
      }
    } else if (input.registrationId) {
      const snap = await getDocs(
        query(collection(db, 'payments'), where('userId', '==', current.uid)),
      );
      const match = snap.docs
        .map((d) => d.data() as Record<string, unknown>)
        .filter((p) => String(p.registrationId) === input.registrationId)
        .sort((a, b) => tsToIso(b.createdAt).localeCompare(tsToIso(a.createdAt)))[0];
      targetPayment = match ?? null;
    }

    if (!targetPayment) {
      return {
        reconciled: false,
        gatewayConfigured: false,
        pending: true,
        detail: 'No payment record logged yet for this registration.',
      };
    }

    const status = String(targetPayment.status ?? 'initiated');
    return {
      reconciled: status === 'confirmed',
      gatewayConfigured: false,
      status,
      pending: status === 'initiated',
      detail:
        status === 'confirmed'
          ? 'Payment confirmed and tickets issued.'
          : 'Payment is awaiting gateway or administrative confirmation.',
    };
  } catch (err) {
    return {
      reconciled: false,
      gatewayConfigured: false,
      error: err instanceof Error ? err.message : 'Unable to verify payment status.',
    };
  }
}

export async function createAuthenticatedEventRegistration(input: {
  eventId: string;
  ticketTypeId: string;
  quantity: number;
  attendeeName: string;
  couponCode?: string;
}): Promise<{
  registrationId: string;
  status: string;
  paymentStatus: string;
  totalAmountKes: number;
  ticketCodes: string[];
  tickets: IssuedRegistrationTicketSummary[];
}> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) {
    throw new Error('Please sign in with a verified email or Google account before booking.');
  }

  const attendeeName = input.attendeeName.trim().slice(0, 160);
  if (attendeeName.length < 2) {
    throw new Error('Please enter attendee full name (at least 2 characters).');
  }

  const eventSnap = await getDoc(doc(db, 'events', input.eventId));
  if (!eventSnap.exists()) {
    throw new Error('Event record could not be found in Firestore.');
  }

  const tierSnap = await getDoc(
    doc(db, 'events', input.eventId, 'ticket_types', input.ticketTypeId),
  );
  if (!tierSnap.exists()) {
    throw new Error('Selected ticket tier could not be found.');
  }
  const tierData = tierSnap.data() as Record<string, unknown>;
  if (tierData.status !== 'active') {
    throw new Error('Selected ticket tier is not currently open for booking.');
  }

  const existing = await fetchMemberActiveEventRegistration(input.eventId, current.uid);
  if (existing) {
    throw new Error(
      'You already have an active registration for this event. Manage it in your Member Dashboard.',
    );
  }

  const qty = Math.max(1, Math.min(25, Math.floor(Number(input.quantity) || 1)));
  const minQty = Math.max(1, Number(tierData.minQuantity ?? 1));
  const maxQty = Math.max(minQty, Number(tierData.maxQuantity ?? 10));
  if (qty < minQty || qty > maxQty) {
    throw new Error(`Select between ${minQty} and ${maxQty} tickets for this tier.`);
  }

  const available = Math.max(0, Number(tierData.quantityTotal ?? 0) - Number(tierData.quantitySold ?? 0));
  if (available < qty) {
    throw new Error(`Only ${available} ticket(s) remaining in this tier.`);
  }

  const subtotalKes = Math.max(0, Number(tierData.priceKes ?? 0) * qty);
  let discountKes = 0;
  let totalAmountKes = subtotalKes;
  let appliedCouponCode: string | undefined;

  if (input.couponCode && input.couponCode.trim()) {
    const couponCheck = await validateEventCoupon({
      code: input.couponCode,
      eventId: input.eventId,
      subtotalKes,
    });
    if (!couponCheck.valid) {
      throw new Error(couponCheck.reason || 'Invalid coupon code.');
    }
    discountKes = couponCheck.discountKes;
    totalAmountKes = couponCheck.finalTotalKes;
    appliedCouponCode = couponCheck.code;
  }

  const isFree = totalAmountKes === 0;
  const registrationId = generateSafeId('reg');

  let attendeePhone = '';
  try {
    const privSnap = await getDoc(doc(db, 'users', current.uid, 'private', 'info'));
    if (privSnap.exists()) {
      attendeePhone = String((privSnap.data() as Record<string, unknown>).phone ?? '');
    }
  } catch {
    // optional phone lookup
  }

  const regPayload: Record<string, unknown> = {
    eventId: input.eventId,
    userId: current.uid,
    ticketTypeId: input.ticketTypeId,
    attendeeName,
    attendeeEmail: current.email ?? '',
    quantity: qty,
    subtotalKes,
    discountKes,
    totalAmountKes,
    paymentStatus: isFree ? 'free' : 'pending',
    status: isFree ? 'confirmed' : 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (attendeePhone) {
    regPayload.attendeePhone = attendeePhone;
  }
  if (appliedCouponCode) {
    regPayload.couponCode = appliedCouponCode;
  }

  try {
    await setDoc(doc(db, 'registrations', registrationId), regPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `registrations/${registrationId}`);
  }

  const ticketCategory = String(tierData.nameEn ?? 'Standard Pass').slice(0, 80);
  const ticketCodes: string[] = [];
  const issuedTickets: IssuedRegistrationTicketSummary[] = [];

  if (isFree) {
    for (let i = 0; i < qty; i++) {
      const ticketId = generateSafeId('tkt');
      const codeSuffix = generateRandomHex(8).toUpperCase();
      const ticketCode = `MHK-${codeSuffix}`;
      const tokenHash = generateRandomHex(32);
      const qrToken = `MHK1|${ticketCode}|${tokenHash}`;

      try {
        await setDoc(doc(db, 'tickets', ticketId), {
          registrationId,
          eventId: input.eventId,
          userId: current.uid,
          ticketCode,
          tokenHash,
          qrToken,
          attendeeName,
          ticketCategory,
          paymentStatus: 'free',
          checkInStatus: 'unused',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `tickets/${ticketId}`);
      }

      ticketCodes.push(ticketCode);
      issuedTickets.push({
        ticketCode,
        qrToken,
        attendeeName,
        ticketCategory,
      });
    }
  }

  return {
    registrationId,
    status: isFree ? 'confirmed' : 'pending',
    paymentStatus: isFree ? 'free' : 'pending',
    totalAmountKes,
    ticketCodes,
    tickets: issuedTickets,
  };
}

export async function fetchOwnRegistrations(userId: string): Promise<MemberRegistrationRow[]> {
  if (!userId) return [];
  try {
    const snap = await getDocs(query(collection(db, 'registrations'), where('userId', '==', userId)));
    const eventCache = new Map<string, Record<string, unknown> | null>();
    const tierCache = new Map<string, Record<string, unknown> | null>();

    const rows = await Promise.all(
      snap.docs.map(async (d) => {
        const r = d.data() as Record<string, unknown>;
        const eventId = String(r.eventId ?? '');
        const ticketTypeId = String(r.ticketTypeId ?? '');

        if (eventId && !eventCache.has(eventId)) {
          try {
            const eSnap = await getDoc(doc(db, 'events', eventId));
            eventCache.set(eventId, eSnap.exists() ? (eSnap.data() as Record<string, unknown>) : null);
          } catch {
            eventCache.set(eventId, null);
          }
        }
        const tierKey = `${eventId}:${ticketTypeId}`;
        if (eventId && ticketTypeId && !tierCache.has(tierKey)) {
          try {
            const tSnap = await getDoc(doc(db, 'events', eventId, 'ticket_types', ticketTypeId));
            tierCache.set(tierKey, tSnap.exists() ? (tSnap.data() as Record<string, unknown>) : null);
          } catch {
            tierCache.set(tierKey, null);
          }
        }

        const evt = eventCache.get(eventId) ?? null;
        const tier = tierCache.get(tierKey) ?? null;

        return {
          id: d.id,
          eventId,
          eventSlug: evt?.slug ? String(evt.slug) : undefined,
          eventTitleEn: evt?.titleEn ? String(evt.titleEn) : undefined,
          eventTitleSw: evt?.titleSw ? String(evt.titleSw) : undefined,
          eventStartAt: evt?.startAt ? String(evt.startAt) : undefined,
          eventEndAt: evt?.endAt ? String(evt.endAt) : undefined,
          eventVenueEn: evt?.venueEn ? String(evt.venueEn) : undefined,
          eventVenueSw: evt?.venueSw ? String(evt.venueSw) : undefined,
          eventFormat: evt?.format ? String(evt.format) : undefined,
          ticketTypeNameEn: tier?.nameEn ? String(tier.nameEn) : undefined,
          ticketTypeNameSw: tier?.nameSw ? String(tier.nameSw) : undefined,
          ticketTier: tier?.tier ? String(tier.tier) : undefined,
          quantity: Number(r.quantity ?? 1),
          subtotalKes: r.subtotalKes !== undefined ? Number(r.subtotalKes) : undefined,
          discountKes: r.discountKes !== undefined ? Number(r.discountKes) : undefined,
          couponCode: r.couponCode ? String(r.couponCode) : undefined,
          totalAmountKes: Number(r.totalAmountKes ?? 0),
          paymentStatus: String(r.paymentStatus ?? 'pending'),
          status: String(r.status ?? 'pending'),
          createdAt: tsToIso(r.createdAt),
        } satisfies MemberRegistrationRow;
      }),
    );

    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function fetchOwnTickets(userId: string): Promise<MemberTicketRow[]> {
  if (!userId) return [];
  try {
    const snap = await getDocs(query(collection(db, 'tickets'), where('userId', '==', userId)));
    const eventCache = new Map<string, Record<string, unknown> | null>();

    const rows = await Promise.all(
      snap.docs.map(async (d) => {
        const t = d.data() as Record<string, unknown>;
        const eventId = String(t.eventId ?? '');
        if (eventId && !eventCache.has(eventId)) {
          try {
            const eSnap = await getDoc(doc(db, 'events', eventId));
            eventCache.set(eventId, eSnap.exists() ? (eSnap.data() as Record<string, unknown>) : null);
          } catch {
            eventCache.set(eventId, null);
          }
        }
        const evt = eventCache.get(eventId) ?? null;

        return {
          id: d.id,
          registrationId: String(t.registrationId ?? ''),
          eventId,
          eventSlug: evt?.slug ? String(evt.slug) : undefined,
          eventTitleEn: evt?.titleEn ? String(evt.titleEn) : undefined,
          eventTitleSw: evt?.titleSw ? String(evt.titleSw) : undefined,
          eventStartAt: evt?.startAt ? String(evt.startAt) : undefined,
          eventVenueEn: evt?.venueEn ? String(evt.venueEn) : undefined,
          eventVenueSw: evt?.venueSw ? String(evt.venueSw) : undefined,
          ticketCode: String(t.ticketCode ?? ''),
          qrToken: t.qrToken ? String(t.qrToken) : undefined,
          attendeeName: String(t.attendeeName ?? ''),
          ticketCategory: String(t.ticketCategory ?? 'Pass'),
          paymentStatus: String(t.paymentStatus ?? 'free'),
          checkInStatus: String(t.checkInStatus ?? 'unused'),
          checkedInAt: t.checkedInAt ? tsToIso(t.checkedInAt) : undefined,
          emailDeliveredAt: t.emailDeliveredAt ? String(t.emailDeliveredAt) : undefined,
          qrStoragePath: t.qrStoragePath ? String(t.qrStoragePath) : undefined,
          createdAt: tsToIso(t.createdAt),
        } satisfies MemberTicketRow;
      }),
    );

    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function fetchOwnPayments(userId: string): Promise<MemberPaymentRow[]> {
  if (!userId) return [];
  try {
    const snap = await getDocs(query(collection(db, 'payments'), where('userId', '==', userId)));
    const eventCache = new Map<string, Record<string, unknown> | null>();

    const rows = await Promise.all(
      snap.docs.map(async (d) => {
        const p = d.data() as Record<string, unknown>;
        const eventId = String(p.eventId ?? '');
        if (eventId && !eventCache.has(eventId)) {
          try {
            const eSnap = await getDoc(doc(db, 'events', eventId));
            eventCache.set(eventId, eSnap.exists() ? (eSnap.data() as Record<string, unknown>) : null);
          } catch {
            eventCache.set(eventId, null);
          }
        }
        const evt = eventCache.get(eventId) ?? null;

        return {
          id: d.id,
          registrationId: String(p.registrationId ?? ''),
          eventSlug: evt?.slug ? String(evt.slug) : undefined,
          eventTitleEn: evt?.titleEn ? String(evt.titleEn) : undefined,
          eventTitleSw: evt?.titleSw ? String(evt.titleSw) : undefined,
          provider: String(p.provider ?? 'mpesa'),
          providerReference: String(p.providerRef ?? ''),
          gatewayCheckoutId: p.gatewayCheckoutId ? String(p.gatewayCheckoutId) : undefined,
          mpesaReceiptNumber: p.mpesaReceiptNumber ? String(p.mpesaReceiptNumber) : undefined,
          payerPhone: p.payerPhone ? String(p.payerPhone) : undefined,
          failureReason: p.failureReason ? String(p.failureReason) : undefined,
          refundAmountKes: p.refundAmountKes ? Number(p.refundAmountKes) : undefined,
          refundReference: p.refundReference ? String(p.refundReference) : undefined,
          refundedAt: p.refundedAt ? String(p.refundedAt) : undefined,
          amountKes: Number(p.amountKes ?? 0),
          currency: String(p.currency ?? 'KES'),
          status: String(p.status ?? 'initiated'),
          createdAt: tsToIso(p.createdAt),
        } satisfies MemberPaymentRow;
      }),
    );

    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export function getPublicMediaUrl(storagePath: string): string | null {
  return storagePath.trim() || null;
}

export async function createPrivateSignedUrl(
  _bucket: 'private-documents' | 'private-tickets',
  storagePath: string,
): Promise<string | null> {
  return storagePath.trim() || null;
}
