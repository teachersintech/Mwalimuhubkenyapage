import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Mail,
  MapPin,
  Smartphone,
  Tag,
  Ticket,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { trackEvent } from '../lib/analytics.ts';
import { fetchPublishedEvents } from '../lib/public-data.ts';
import { isAdminRole, isValidKenyanOrIntlPhone } from '../lib/supabase/auth.ts';
import {
  cancelOwnPendingRegistration,
  createAuthenticatedEventRegistration,
  fetchEventTicketingState,
  fetchMemberActiveEventRegistration,
  initiateEventPayment,
  invokeDeliverTicketEmail,
  validateEventCoupon,
  type ActiveEventRegistrationSummary,
  type CouponValidationResult,
  type EmailDeliveryResponse,
  type EventTicketTierRow,
  type IssuedRegistrationTicketSummary,
  type MemberTicketRow,
} from '../lib/supabase/database.ts';
import { downloadTicketPdf } from '../lib/tickets/pdfTicket.ts';
import { EventMedia } from '../components/EventMedia.tsx';
import {
  RegistrationPaymentPanel,
  type PaymentPanelNotice,
} from '../components/payments/RegistrationPaymentPanel.tsx';
import { TicketQrCode } from '../components/tickets/TicketQrCode.tsx';
import { PageContainer, SkeletonCard, SkeletonLine } from '../components/ui/index.ts';
import type { EventRecord } from '../types/database.ts';

function isTierBookable(tier: EventTicketTierRow, nowMs: number): boolean {
  if (tier.status !== 'active') return false;
  if (tier.quantityTotal - tier.quantitySold <= 0) return false;
  if (tier.salesEndAt && new Date(tier.salesEndAt).getTime() < nowMs) return false;
  return true;
}

export function EventDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { locale, t, localizedPath, pickText } = useLanguage();
  const isSw = locale === 'sw';
  const { user, profile, roles } = useAuth();
  const isStaff = isAdminRole(roles);
  const allowStaffPreview = searchParams.get('preview') === 'true' && isStaff;

  const [event, setEvent] = useState<EventRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [ticketTiers, setTicketTiers] = useState<EventTicketTierRow[]>([]);
  const [tiersLoading, setTiersLoading] = useState(false);
  const [activeRegistration, setActiveRegistration] =
    useState<ActiveEventRegistrationSummary | null>(null);

  // Registration & inline checkout state
  const [selectedTierId, setSelectedTierId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [attendeeName, setAttendeeName] = useState('');
  const [checkoutProvider, setCheckoutProvider] = useState<'mpesa' | 'card'>('mpesa');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(null);
  const [couponError, setCouponError] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [initialPaymentNotice, setInitialPaymentNotice] = useState<PaymentPanelNotice | null>(null);
  const [registering, setRegistering] = useState(false);
  const [cancellingReg, setCancellingReg] = useState(false);
  const [regError, setRegError] = useState('');
  const [downloadingCode, setDownloadingCode] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState<EmailDeliveryResponse | null>(null);
  const [regSuccess, setRegSuccess] = useState<{
    registrationId: string;
    status: string;
    paymentStatus: string;
    totalAmountKes: number;
    ticketCodes: string[];
    tickets: IssuedRegistrationTicketSummary[];
  } | null>(null);

  useEffect(() => {
    if (profile?.fullName && !attendeeName) {
      setAttendeeName(profile.fullName);
    }
  }, [profile?.fullName, attendeeName]);

  useEffect(() => {
    if (profile?.phone && !mpesaPhone) {
      setMpesaPhone(profile.phone);
    }
  }, [profile?.phone, mpesaPhone]);

  const loadEventAndTicketing = useCallback(async () => {
    if (!slug) return;
    const res = await fetchPublishedEvents({ includeDrafts: allowStaffPreview });
    const found = res.items.find((item) => item.slug === slug) ?? null;
    setEvent(found);
    setLoading(false);

    if (found && !found.isPlaceholder) {
      setTiersLoading(true);
      try {
        const [ticketingState, existingReg] = await Promise.all([
          fetchEventTicketingState(found.id),
          user?.id ? fetchMemberActiveEventRegistration(found.id, user.id) : Promise.resolve(null),
        ]);
        setTicketTiers(ticketingState.tiers);
        setActiveRegistration(existingReg);
        if (ticketingState.tiers.length > 0) {
          const nowMs = Date.now();
          const firstAvailable =
            ticketingState.tiers.find((tier) => isTierBookable(tier, nowMs)) ??
            ticketingState.tiers[0];
          setSelectedTierId((prev) => {
            const matched = ticketingState.tiers.find((tItem) => tItem.id === prev);
            return matched ? matched.id : firstAvailable.id;
          });
        }
      } finally {
        setTiersLoading(false);
      }
    } else {
      setTicketTiers([]);
      setActiveRegistration(null);
    }
  }, [slug, user?.id, allowStaffPreview]);

  useEffect(() => {
    void loadEventAndTicketing();
  }, [loadEventAndTicketing]);

  useEffect(() => {
    if (!loading && searchParams.get('register') === '1') {
      const panel = document.getElementById('event-registration-panel');
      panel?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [loading, searchParams, user]);

  const activeTier = useMemo(
    () => ticketTiers.find((tier) => tier.id === selectedTierId) ?? ticketTiers[0],
    [ticketTiers, selectedTierId],
  );

  // Clamp quantity automatically when changing between ticket categories (e.g., Group tier min 3)
  useEffect(() => {
    if (!activeTier) return;
    const remaining = Math.max(0, activeTier.quantityTotal - activeTier.quantitySold);
    const upperBound = Math.max(
      activeTier.minQuantity,
      Math.min(activeTier.maxQuantity, remaining > 0 ? remaining : activeTier.maxQuantity),
    );
    setQuantity((prev) => Math.min(upperBound, Math.max(activeTier.minQuantity, prev)));
  }, [activeTier]);

  const title = event ? pickText(event.titleEn, event.titleSw) : t.nav.events;
  const description = event
    ? pickText(event.descriptionEn, event.descriptionSw)
    : t.sections.eventsSub;

  const eventJsonLd = useMemo(() => {
    if (!event) return undefined;
    return {
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: pickText(event.titleEn, event.titleSw),
      description: pickText(event.descriptionEn, event.descriptionSw),
      startDate: event.startAt,
      endDate: event.endAt || event.startAt,
      organizer: {
        '@type': 'Organization',
        name: event.organiserName,
      },
      location: {
        '@type': event.format === 'virtual' ? 'VirtualLocation' : 'Place',
        name: pickText(event.venueEn || 'TBA', event.venueSw || 'Itatangazwa'),
      },
    };
  }, [event, locale]);

  usePageSeo(`${title} – ${t.brandName}`, description, eventJsonLd, {
    ogImage: event?.imageUrl,
  });

  const subtotalKes = activeTier ? activeTier.priceKes * quantity : 0;

  // Re-evaluate applied coupon whenever subtotal changes
  const appliedCouponCode = appliedCoupon?.valid ? appliedCoupon.code : '';
  useEffect(() => {
    if (!event || !appliedCouponCode) return;
    let active = true;
    void validateEventCoupon({
      code: appliedCouponCode,
      eventId: event.id,
      subtotalKes,
    }).then((res) => {
      if (!active) return;
      if (res.valid) {
        setAppliedCoupon(res);
      } else {
        setAppliedCoupon(null);
      }
    });
    return () => {
      active = false;
    };
  }, [event?.id, appliedCouponCode, subtotalKes]);

  if (loading) {
    return (
      <PageContainer maxWidth="6xl" className="space-y-6">
        <SkeletonLine widthClass="w-36" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-4">
            <SkeletonCard heightClass="h-80" />
            <SkeletonLine widthClass="w-3/4" />
            <SkeletonLine widthClass="w-1/2" />
          </div>
          <div className="lg:col-span-4">
            <SkeletonCard heightClass="h-72" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (!event) {
    return (
      <PageContainer maxWidth="5xl" className="space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#102B55]">
          {isSw ? 'Tukio halikupatikana' : 'Event not found'}
        </h1>
        <Link
          to={localizedPath('/events')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.backToList}</span>
        </Link>
      </PageContainer>
    );
  }

  const nowMs = Date.now();
  const remainingCapacity =
    event.capacity > 0 ? Math.max(0, event.capacity - event.registeredCount) : null;
  const deadlinePassed = Boolean(
    event.registrationDeadline && new Date(event.registrationDeadline).getTime() < nowMs,
  );
  const eventFull = event.capacity > 0 && remainingCapacity === 0;
  const agenda = isSw ? event.agendaSw : event.agendaEn;
  const intendedReturnUrl = localizedPath(`/events/${event.slug}?register=1`);
  const accountRedirectUrl = `${localizedPath('/account')}?redirect=${encodeURIComponent(intendedReturnUrl)}`;
  const registerRequested = searchParams.get('register') === '1';

  const tierRemaining = activeTier
    ? Math.max(0, activeTier.quantityTotal - activeTier.quantitySold)
    : 0;
  const activeTierBookable = Boolean(activeTier && isTierBookable(activeTier, nowMs));
  const maxSelectableQty = activeTier
    ? Math.max(
        activeTier.minQuantity,
        Math.min(
          activeTier.maxQuantity,
          tierRemaining || activeTier.maxQuantity,
          remainingCapacity !== null ? remainingCapacity || activeTier.maxQuantity : activeTier.maxQuantity,
        ),
      )
    : 1;

  const discountKes = appliedCoupon?.valid ? appliedCoupon.discountKes : 0;
  const netTotalKes = Math.max(0, subtotalKes - discountKes);

  const handleApplyCoupon = async () => {
    if (!event || !couponInput.trim()) return;
    setValidatingCoupon(true);
    setCouponError('');
    try {
      const result = await validateEventCoupon({
        code: couponInput,
        eventId: event.id,
        subtotalKes,
      });
      if (!result.valid) {
        setAppliedCoupon(null);
        setCouponError(result.reason || (isSw ? 'Kuponi si sahihi.' : 'Invalid promo code.'));
      } else {
        setAppliedCoupon(result);
        setCouponInput(result.code);
      }
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate(accountRedirectUrl);
      return;
    }
    if (!activeTier || !activeTierBookable || deadlinePassed || eventFull) return;

    const isPaidCheckout = netTotalKes > 0;
    if (isPaidCheckout && checkoutProvider === 'mpesa' && !isValidKenyanOrIntlPhone(mpesaPhone)) {
      setRegError(
        isSw
          ? 'Tafadhali weka nambari sahihi ya simu ya M-Pesa (mfano 0712 345 678 au +254712345678).'
          : 'Please enter a valid Safaricom M-Pesa phone number (e.g. 0712 345 678 or +254712345678).',
      );
      return;
    }

    setRegError('');
    setEmailStatus(null);
    setInitialPaymentNotice(null);
    setRegistering(true);
    try {
      const res = await createAuthenticatedEventRegistration({
        eventId: event.id,
        ticketTypeId: activeTier.id,
        quantity,
        attendeeName: attendeeName || profile?.fullName || user.email || 'Member',
        couponCode: appliedCoupon?.valid ? appliedCoupon.code : undefined,
      });
      setRegSuccess(res);
      trackEvent(res.totalAmountKes > 0 ? 'ticket_purchase' : 'event_registration', {
        event_slug: event.slug,
        amount_kes: res.totalAmountKes,
        quantity,
      });

      // Refresh capacity counts and active booking state
      void loadEventAndTicketing();

      // Paid booking: immediately trigger M-Pesa STK PIN prompt or verified Card checkout on the backend
      if (res.status !== 'confirmed' && res.paymentStatus !== 'free' && res.registrationId) {
        const payRes = await initiateEventPayment({
          registrationId: res.registrationId,
          provider: checkoutProvider,
          phoneNumber: checkoutProvider === 'mpesa' ? mpesaPhone : undefined,
          returnSlug: event.slug,
        });

        if (payRes.initiated && payRes.provider === 'card' && payRes.checkoutUrl) {
          window.location.assign(payRes.checkoutUrl);
          return;
        }

        if (payRes.initiated) {
          setInitialPaymentNotice({
            type: 'info',
            reference: payRes.providerReference,
            text:
              payRes.customerMessage ||
              (isSw
                ? `Ombi la M-Pesa limeanza kutumwa kwa simu yako. Ingiza PIN yako kuidhinisha KES ${res.totalAmountKes.toLocaleString()}, kisha ubofye "Kagua Hali".`
                : `M-Pesa STK Push sent to your phone. Enter your M-Pesa PIN when prompted to approve KES ${res.totalAmountKes.toLocaleString()}, then click Check Status below.`),
          });
        } else {
          setInitialPaymentNotice({
            type: 'err',
            text:
              payRes.error ||
              (isSw
                ? 'Huduma ya malipo bado haijaunganishwa na funguo halisi za seva.'
                : 'Live payment gateway credentials are not yet configured on the backend.'),
          });
        }
      }

      // Dispatch email pass automatically ONLY when tickets were issued (free confirmed event)
      if (res.status === 'confirmed' && res.ticketCodes.length > 0 && res.registrationId) {
        const delivery = await invokeDeliverTicketEmail(res.registrationId);
        setEmailStatus(delivery);
      }
    } catch (err) {
      setRegError(err instanceof Error ? err.message : 'Unable to complete event registration.');
    } finally {
      setRegistering(false);
    }
  };

  const handleCancelUnpaidBooking = async (registrationId: string) => {
    setCancellingReg(true);
    setRegError('');
    try {
      await cancelOwnPendingRegistration(registrationId);
      setRegSuccess(null);
      await loadEventAndTicketing();
    } catch (err) {
      setRegError(err instanceof Error ? err.message : 'Unable to cancel reservation.');
    } finally {
      setCancellingReg(false);
    }
  };

  const handleDownloadPassPdf = async (issued: IssuedRegistrationTicketSummary) => {
    setDownloadingCode(issued.ticketCode);
    try {
      const ticketRow: MemberTicketRow = {
        id: issued.ticketCode,
        registrationId: regSuccess?.registrationId ?? '',
        eventId: event.id,
        eventSlug: event.slug,
        eventTitleEn: event.titleEn,
        eventTitleSw: event.titleSw,
        eventStartAt: event.startAt,
        eventVenueEn: event.venueEn,
        eventVenueSw: event.venueSw,
        ticketCode: issued.ticketCode,
        qrToken: issued.qrToken,
        attendeeName: issued.attendeeName,
        ticketCategory: issued.ticketCategory,
        paymentStatus: regSuccess?.paymentStatus ?? 'free',
        checkInStatus: 'unused',
        createdAt: new Date().toISOString(),
      };
      await downloadTicketPdf(ticketRow, locale);
    } finally {
      setDownloadingCode(null);
    }
  };

  const formatTierLabel = (tierCode: string) => {
    switch (tierCode) {
      case 'free':
        return isSw ? 'Bure' : 'Free';
      case 'early-bird':
        return isSw ? 'Mapema' : 'Early Bird';
      case 'standard':
        return isSw ? 'Kawaida' : 'Standard';
      case 'vip':
        return 'VIP';
      case 'group':
        return isSw ? 'Kikundi' : 'Group';
      default:
        return tierCode;
    }
  };

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-8">
        {allowStaffPreview && event.status !== 'published' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
            <span>
              Staff Preview Mode ({event.status}) — Unpublished events remain hidden from public visitors.
            </span>
            <Link to="/admin" className="font-semibold text-[#102B55] underline">
              Return to Admin Dashboard
            </Link>
          </div>
        )}
        <Link
          to={localizedPath('/events')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.backToList}</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-6">
            <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <EventMedia
                imageUrl={event.imageUrl}
                videoUrl={event.videoUrl}
                title={title}
                mode="detail"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                <span>{event.category}</span>
                <span aria-hidden="true">·</span>
                <span>{t.common.formatLabels[event.format]}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#102B55] text-balance">
                {title}
              </h1>
              <p className="text-base text-[#172033] leading-relaxed">{description}</p>
            </div>

            {agenda && agenda.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#102B55]">
                  {isSw ? 'Ratiba ya Tukio' : 'Programme & Agenda'}
                </h2>
                <ul className="divide-y divide-slate-100">
                  {agenda.map((item) => (
                    <li key={item} className="py-3 text-sm text-[#172033]">
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-[#102B55]">
                {isSw ? 'Maelezo Muhimu' : 'Event Summary'}
              </h2>

              <dl className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-[#64748B]">
                      {isSw ? 'Tarehe na Muda' : 'Date & Time'}
                    </dt>
                    <dd className="font-medium text-[#172033] tabular-nums">
                      {new Date(event.startAt).toLocaleString(
                        isSw ? 'sw-KE' : 'en-KE',
                        { dateStyle: 'medium', timeStyle: 'short' },
                      )}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-[#64748B]">
                      {isSw ? 'Mahali / Kiungo' : 'Venue / Participation'}
                    </dt>
                    <dd className="font-medium text-[#172033]">
                      {pickText(event.venueEn || 'TBA', event.venueSw || 'Itatangazwa')}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Users className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-[#64748B]">{t.common.capacityLabel}</dt>
                    <dd className="font-medium text-[#172033] tabular-nums">
                      {event.capacity > 0
                        ? `${remainingCapacity} / ${event.capacity} ${isSw ? 'zilizobaki' : 'remaining'}`
                        : isSw
                          ? 'Wazi'
                          : 'Open capacity'}
                    </dd>
                  </div>
                </div>

                {event.registrationDeadline && (
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <dt className="text-xs text-[#64748B]">{t.common.deadlineLabel}</dt>
                      <dd
                        className={`font-medium tabular-nums ${
                          deadlinePassed ? 'text-rose-700' : 'text-[#172033]'
                        }`}
                      >
                        {new Date(event.registrationDeadline).toLocaleDateString(
                          isSw ? 'sw-KE' : 'en-KE',
                          { dateStyle: 'medium' },
                        )}
                        {deadlinePassed ? (isSw ? ' (Imepita)' : ' (Closed)') : ''}
                      </dd>
                    </div>
                  </div>
                )}

                {(event.ticketSummaryEn || event.ticketSummarySw) && (
                  <div className="flex items-start gap-2.5">
                    <Ticket className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <dt className="text-xs text-[#64748B]">
                        {isSw ? 'Makundi ya Tiketi' : 'Ticket Categories'}
                      </dt>
                      <dd className="font-medium text-[#172033]">
                        {pickText(event.ticketSummaryEn || '', event.ticketSummarySw || '')}
                      </dd>
                    </div>
                  </div>
                )}
              </dl>

              <div
                id="event-registration-panel"
                className={`pt-4 border-t border-slate-200 space-y-3 ${
                  registerRequested ? 'ring-2 ring-[#2563EB]/20 rounded-xl p-3 bg-[#F4F7FB]/60' : ''
                }`}
              >
                {!user ? (
                  <>
                    {ticketTiers.length > 0 && (
                      <div className="space-y-2 pb-1">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[#102B55]">
                          {isSw ? 'Makundi ya Tiketi Yanayopatikana' : 'Available Ticket Categories'}
                        </p>
                        <ul className="space-y-1.5 text-xs">
                          {ticketTiers.map((tier) => (
                            <li
                              key={tier.id}
                              className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2 bg-[#F4F7FB]/50"
                            >
                              <span className="font-medium text-[#102B55]">
                                {pickText(tier.nameEn, tier.nameSw)}
                              </span>
                              <span className="font-semibold text-[#2563EB] tabular-nums">
                                {tier.priceKes > 0
                                  ? `KES ${tier.priceKes.toLocaleString()}`
                                  : isSw
                                    ? 'Bure'
                                    : 'Free'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <p className="text-xs text-[#64748B]">
                      {isSw
                        ? 'Akaunti ya mwanachama inahitajika kabla ya kujisajili au kupata tiketi. Utarejeshwa hapa mara tu utakapoingia.'
                        : 'A verified member account is required before registering for this event. You will be returned here right after signing in.'}
                    </p>
                    <Link
                      to={accountRedirectUrl}
                      className="w-full inline-flex items-center justify-center px-5 py-3 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors min-h-[44px]"
                    >
                      {isSw ? 'Ingia au Jisajili Kuendelea' : 'Register for Event (Sign In Required)'}
                    </Link>
                  </>
                ) : regSuccess ? (
                  <div className="space-y-3 text-xs">
                    <div
                      className={`flex items-start gap-2 rounded-lg p-3 border ${
                        regSuccess.status === 'confirmed'
                          ? 'text-emerald-900 bg-emerald-50 border-emerald-200'
                          : 'text-amber-950 bg-amber-50 border-amber-200'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-1">
                        <p className="font-bold">
                          {regSuccess.status === 'confirmed'
                            ? isSw
                              ? 'Usajili Umethibitishwa!'
                              : 'Registration Confirmed!'
                            : isSw
                              ? 'Uhifadhi Umehifadhiwa (Unasubiri Malipo)'
                              : 'Reservation Created (Payment Required)'}
                        </p>
                        <p className="tabular-nums">
                          {isSw ? 'Jumla:' : 'Total:'} KES {regSuccess.totalAmountKes.toLocaleString()}
                        </p>
                        {regSuccess.status !== 'confirmed' && (
                          <p className="text-[11px] leading-relaxed">
                            {isSw
                              ? 'Tiketi za kulipiwa hutolewa tu baada ya uthibitisho wa malipo mtandaoni. Ukimaliza malipo au mfumo wa malipo ukianza kazi, tiketi zako zitaonekana kwenye dashibodi.'
                              : 'Paid digital tickets are never issued until payment settlement is confirmed. Your booking spots are reserved while awaiting payment verification.'}
                          </p>
                        )}
                      </div>
                    </div>

                    {emailStatus && (
                      <div className="flex items-start gap-2 bg-[#F4F7FB] border border-slate-200 rounded-lg p-2.5 text-[11px] text-[#172033]">
                        <Mail className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{emailStatus.message}</span>
                      </div>
                    )}

                    {regSuccess.tickets.length > 0 && (
                      <div className="space-y-2.5">
                        {regSuccess.tickets.map((tkt) => (
                          <div
                            key={tkt.ticketCode}
                            className="border border-slate-200 rounded-lg p-3 bg-[#F4F7FB]/50 flex items-center justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <p className="font-mono font-bold text-[#102B55] text-xs">
                                {tkt.ticketCode}
                              </p>
                              <p className="text-[11px] text-[#64748B] truncate">
                                {tkt.attendeeName} · {tkt.ticketCategory}
                              </p>
                              <button
                                type="button"
                                disabled={downloadingCode === tkt.ticketCode}
                                onClick={() => void handleDownloadPassPdf(tkt)}
                                className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 bg-[#102B55] text-white text-[11px] font-semibold rounded-md hover:bg-[#173A72] disabled:opacity-50"
                              >
                                <Download className="w-3 h-3" aria-hidden="true" />
                                <span>
                                  {downloadingCode === tkt.ticketCode
                                    ? isSw
                                      ? 'Inatengeneza...'
                                      : 'Generating...'
                                    : isSw
                                      ? 'Pakua Tiketi (PDF)'
                                      : 'Download PDF Ticket'}
                                </span>
                              </button>
                            </div>
                            <TicketQrCode ticketCode={tkt.ticketCode} qrToken={tkt.qrToken} size={76} />
                          </div>
                        ))}
                      </div>
                    )}

                    {regSuccess.status !== 'confirmed' && regSuccess.paymentStatus !== 'free' && (
                      <RegistrationPaymentPanel
                        registrationId={regSuccess.registrationId}
                        amountKes={regSuccess.totalAmountKes}
                        defaultPhone={mpesaPhone || profile?.phone || ''}
                        initialProvider={checkoutProvider}
                        initialNotice={initialPaymentNotice}
                        eventSlug={event.slug}
                        locale={locale}
                        onStatusChanged={async () => {
                          setRegSuccess(null);
                          await loadEventAndTicketing();
                        }}
                      />
                    )}

                    <Link
                      to={localizedPath(
                        regSuccess.status === 'confirmed'
                          ? '/dashboard/tickets'
                          : '/dashboard/registrations',
                      )}
                      className="w-full inline-flex items-center justify-center px-5 py-2.5 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] min-h-[42px]"
                    >
                      {regSuccess.status === 'confirmed'
                        ? isSw
                          ? 'Fungua Tiketi Zangu Kwenye Dashibodi'
                          : 'View Tickets in Member Dashboard'
                        : isSw
                          ? 'Angalia Usajili Kwenye Dashibodi'
                          : 'View Booking in Member Dashboard'}
                    </Link>

                    {(regSuccess.paymentStatus === 'pending' || regSuccess.paymentStatus === 'failed') &&
                      regSuccess.status === 'pending' && (
                      <button
                        type="button"
                        disabled={cancellingReg}
                        onClick={() => void handleCancelUnpaidBooking(regSuccess.registrationId)}
                        className="w-full min-h-[38px] px-4 py-2 border border-rose-200 text-rose-700 bg-rose-50 text-xs font-semibold rounded-lg hover:bg-rose-100 disabled:opacity-50"
                      >
                        {cancellingReg
                          ? isSw
                            ? 'Inaghairi...'
                            : 'Cancelling...'
                          : isSw
                            ? 'Ghairi Uhifadhi Huu'
                            : 'Cancel Unpaid Reservation'}
                      </button>
                    )}
                  </div>
                ) : activeRegistration ? (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-start gap-2 bg-[#F4F7FB] border border-slate-200 rounded-lg p-3">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          activeRegistration.status === 'confirmed'
                            ? 'text-emerald-600'
                            : 'text-amber-600'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="space-y-1">
                        <p className="font-bold text-[#102B55]">
                          {isSw
                            ? 'Tayari una usajili kwa tukio hili'
                            : 'You already hold a registration for this event'}
                        </p>
                        <p className="text-[#64748B] tabular-nums">
                          {activeRegistration.quantity}x ·{' '}
                          <span className="capitalize font-medium text-[#102B55]">
                            {activeRegistration.status} ({activeRegistration.paymentStatus})
                          </span>
                          {activeRegistration.totalAmountKes > 0
                            ? ` · KES ${activeRegistration.totalAmountKes.toLocaleString()}`
                            : ''}
                        </p>
                        {(activeRegistration.paymentStatus === 'pending' ||
                          activeRegistration.paymentStatus === 'failed') && (
                          <p className="text-[11px] text-amber-800">
                            {isSw
                              ? 'Tiketi za kidijitali zitatolewa baada ya malipo kuthibitishwa.'
                              : 'Tickets are withheld until payment is settled and verified.'}
                          </p>
                        )}
                      </div>
                    </div>

                    {activeRegistration.status === 'pending' &&
                      (activeRegistration.paymentStatus === 'pending' ||
                        activeRegistration.paymentStatus === 'failed') &&
                      activeRegistration.totalAmountKes > 0 && (
                        <RegistrationPaymentPanel
                          registrationId={activeRegistration.id}
                          amountKes={activeRegistration.totalAmountKes}
                          defaultPhone={profile?.phone ?? ''}
                          eventSlug={event.slug}
                          locale={locale}
                          onStatusChanged={loadEventAndTicketing}
                        />
                      )}

                    <Link
                      to={localizedPath(
                        activeRegistration.status === 'confirmed'
                          ? '/dashboard/tickets'
                          : '/dashboard/registrations',
                      )}
                      className="w-full inline-flex items-center justify-center px-5 py-2.5 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] min-h-[42px]"
                    >
                      {activeRegistration.status === 'confirmed'
                        ? isSw
                          ? 'Angalia Tiketi Zangu'
                          : 'Access My Digital Tickets'
                        : isSw
                          ? 'Dhibiti Uhifadhi Kwenye Dashibodi'
                          : 'Manage Booking in Dashboard'}
                    </Link>

                    {(activeRegistration.paymentStatus === 'pending' ||
                      activeRegistration.paymentStatus === 'failed') &&
                      activeRegistration.status === 'pending' && (
                        <button
                          type="button"
                          disabled={cancellingReg}
                          onClick={() => void handleCancelUnpaidBooking(activeRegistration.id)}
                          className="w-full min-h-[38px] px-4 py-2 border border-rose-200 text-rose-700 bg-rose-50 text-xs font-semibold rounded-lg hover:bg-rose-100 disabled:opacity-50"
                        >
                          {cancellingReg
                            ? isSw
                              ? 'Inaghairi...'
                              : 'Cancelling...'
                            : isSw
                              ? 'Ghairi Uhifadhi ili Kuchagua Tiketi Nyingine'
                              : 'Cancel Pending Booking to Choose Another Tier'}
                        </button>
                      )}

                    {regError && (
                      <p role="alert" className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                        {regError}
                      </p>
                    )}
                  </div>
                ) : deadlinePassed || eventFull ? (
                  <div className="flex items-start gap-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <p>
                      {deadlinePassed
                        ? isSw
                          ? 'Muda wa mwisho wa kujisajili kwa tukio hili umepita.'
                          : 'Registration has closed because the registration deadline has passed.'
                        : isSw
                          ? 'Tukio hili limejaa nafasi zote.'
                          : 'This event has reached full capacity.'}
                    </p>
                  </div>
                ) : tiersLoading ? (
                  <p className="text-xs text-[#64748B]">{t.common.loading}</p>
                ) : ticketTiers.length === 0 ? (
                  <div className="space-y-3 text-xs text-[#64748B]">
                    <p>
                      {isSw
                        ? 'Umeingia kikamilifu, lakini makundi ya tiketi kwa tukio hili bado hayajachapishwa na msimamizi.'
                        : 'You are signed in, and ticket categories for this event have not been published by the administrator yet.'}
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <Link
                        to={localizedPath('/dashboard')}
                        className="inline-block font-semibold text-[#2563EB] hover:underline"
                      >
                        {isSw ? 'Fungua Dashibodi Yangu →' : 'Open My Dashboard →'}
                      </Link>
                      {isStaff && (
                        <Link
                          to="/admin"
                          className="inline-block font-semibold text-[#102B55] hover:underline"
                        >
                          {isSw ? 'Fungua Utawala (/admin) →' : 'Open Admin Control Panel →'}
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#102B55]">
                      {isSw ? 'Chagua Kundi la Tiketi' : 'Select Ticket Category'}
                    </h3>

                    <div className="space-y-2" role="radiogroup" aria-label={isSw ? 'Makundi ya tiketi' : 'Ticket categories'}>
                      {ticketTiers.map((tier) => {
                        const left = Math.max(0, tier.quantityTotal - tier.quantitySold);
                        const bookable = isTierBookable(tier, nowMs);
                        const selected = activeTier?.id === tier.id;
                        return (
                          <label
                            key={tier.id}
                            className={`block border rounded-lg p-3 transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#2563EB] bg-[#F4F7FB]'
                                : 'border-slate-200 hover:border-slate-300 bg-white'
                            } ${!bookable ? 'opacity-60 cursor-not-allowed' : ''}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                <input
                                  type="radio"
                                  name="ticket_tier"
                                  value={tier.id}
                                  disabled={!bookable}
                                  checked={selected}
                                  onChange={() => setSelectedTierId(tier.id)}
                                  className="mt-0.5 text-[#2563EB]"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#102B55]">
                                    {pickText(tier.nameEn, tier.nameSw)}
                                  </p>
                                  <p className="text-[11px] text-[#64748B]">
                                    {formatTierLabel(tier.tier)} ·{' '}
                                    {bookable
                                      ? `${left} ${isSw ? 'zimebaki' : 'left'}`
                                      : left === 0 || tier.status === 'sold-out'
                                        ? isSw
                                          ? 'Zimeisha'
                                          : 'Sold Out'
                                        : isSw
                                          ? 'Imefungwa'
                                          : 'Unavailable'}
                                    {tier.minQuantity > 1
                                      ? ` · ${isSw ? 'Kima cha chini' : 'Min'} ${tier.minQuantity}`
                                      : ''}
                                  </p>
                                  {(tier.descriptionEn || tier.descriptionSw) && (
                                    <p className="text-[11px] text-[#64748B] mt-0.5">
                                      {pickText(tier.descriptionEn || '', tier.descriptionSw || '')}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <span className="text-xs font-bold text-[#102B55] tabular-nums shrink-0">
                                {tier.priceKes > 0
                                  ? `KES ${tier.priceKes.toLocaleString()}`
                                  : isSw
                                    ? 'Bure'
                                    : 'Free'}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <label htmlFor="evt-attendee" className="block text-xs font-semibold text-[#102B55] mb-1">
                          {isSw ? 'Jina la Mshiriki' : 'Attendee Name'}
                        </label>
                        <input
                          id="evt-attendee"
                          type="text"
                          required
                          value={attendeeName}
                          onChange={(e) => setAttendeeName(e.target.value)}
                          className="w-full min-h-[40px] px-3 text-xs border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label htmlFor="evt-qty" className="block text-xs font-semibold text-[#102B55] mb-1">
                          {isSw ? 'Idadi' : 'Qty'}
                        </label>
                        <input
                          id="evt-qty"
                          type="number"
                          min={activeTier?.minQuantity ?? 1}
                          max={maxSelectableQty}
                          value={quantity}
                          onChange={(e) => {
                            const raw = Number(e.target.value) || (activeTier?.minQuantity ?? 1);
                            const minQ = activeTier?.minQuantity ?? 1;
                            setQuantity(Math.min(maxSelectableQty, Math.max(minQ, raw)));
                          }}
                          className="w-full min-h-[40px] px-2.5 text-xs border border-slate-300 rounded-lg tabular-nums"
                        />
                      </div>
                    </div>

                    {subtotalKes > 0 && (
                      <div className="border border-slate-200 rounded-xl p-3 bg-white space-y-2 text-xs">
                        <label
                          htmlFor="evt-coupon-code"
                          className="flex items-center gap-1.5 font-semibold text-[#102B55]"
                        >
                          <Tag className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                          <span>{isSw ? 'Msimbo wa Punguzo (Hiari)' : 'Promo / Coupon Code (Optional)'}</span>
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="evt-coupon-code"
                            type="text"
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                            placeholder="MWALIMU20"
                            className="flex-1 min-h-[38px] px-3 text-xs font-mono uppercase border border-slate-300 rounded-lg"
                          />
                          {appliedCoupon?.valid ? (
                            <button
                              type="button"
                              onClick={() => {
                                setAppliedCoupon(null);
                                setCouponInput('');
                                setCouponError('');
                              }}
                              className="min-h-[38px] px-3 py-1.5 border border-slate-300 text-[#102B55] font-semibold rounded-lg hover:bg-[#F4F7FB]"
                            >
                              {isSw ? 'Ondoa' : 'Remove'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={validatingCoupon || !couponInput.trim()}
                              onClick={() => void handleApplyCoupon()}
                              className="min-h-[38px] px-3.5 py-1.5 bg-[#102B55] text-white font-semibold rounded-lg hover:bg-[#173A72] disabled:opacity-50"
                            >
                              {validatingCoupon ? '...' : isSw ? 'Tumia' : 'Apply'}
                            </button>
                          )}
                        </div>
                        {couponError && (
                          <p className="text-[11px] text-rose-700">{couponError}</p>
                        )}
                        {appliedCoupon?.valid && (
                          <p className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                            {appliedCoupon.code} applied: −KES {appliedCoupon.discountKes.toLocaleString()}
                          </p>
                        )}
                      </div>
                    )}

                    {netTotalKes > 0 && (
                      <div className="border border-slate-200 rounded-xl p-3 bg-[#F4F7FB] space-y-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#102B55]">
                            {isSw ? 'Maelezo ya Malipo' : 'Payment Details'}
                          </span>
                          <span className="font-bold text-[#2563EB] tabular-nums">
                            KES {netTotalKes.toLocaleString()}
                          </span>
                        </div>

                        <div
                          className="grid grid-cols-2 gap-2"
                          role="tablist"
                          aria-label={isSw ? 'Njia ya malipo' : 'Payment method'}
                        >
                          <button
                            type="button"
                            role="tab"
                            aria-selected={checkoutProvider === 'mpesa'}
                            onClick={() => {
                              setCheckoutProvider('mpesa');
                              setRegError('');
                            }}
                            className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-semibold transition-colors ${
                              checkoutProvider === 'mpesa'
                                ? 'bg-[#102B55] text-white border-[#102B55]'
                                : 'bg-white text-[#102B55] border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>M-Pesa</span>
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={checkoutProvider === 'card'}
                            onClick={() => {
                              setCheckoutProvider('card');
                              setRegError('');
                            }}
                            className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-semibold transition-colors ${
                              checkoutProvider === 'card'
                                ? 'bg-[#102B55] text-white border-[#102B55]'
                                : 'bg-white text-[#102B55] border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isSw ? 'Kadi (Card)' : 'Card'}</span>
                          </button>
                        </div>

                        {checkoutProvider === 'mpesa' ? (
                          <div className="space-y-1.5">
                            <label
                              htmlFor="evt-mpesa-phone"
                              className="block text-[11px] font-semibold text-[#102B55]"
                            >
                              {isSw ? 'Nambari ya Simu ya M-Pesa *' : 'M-Pesa Phone Number *'}
                            </label>
                            <input
                              id="evt-mpesa-phone"
                              type="tel"
                              required
                              value={mpesaPhone}
                              onChange={(e) => setMpesaPhone(e.target.value)}
                              placeholder="0712 345 678 or +254712345678"
                              className="w-full min-h-[40px] px-3 text-xs border border-slate-300 rounded-lg bg-white"
                            />
                            <p className="text-[11px] text-[#64748B]">
                              {isSw
                                ? 'Utapokea ujumbe kwenye simu yako kuingiza PIN ya M-Pesa mara tu ukibofya Lipa.'
                                : 'You will receive an M-Pesa prompt on this phone to enter your PIN immediately after submitting.'}
                            </p>
                          </div>
                        ) : (
                          <p className="text-[11px] text-[#64748B]">
                            {isSw
                              ? 'Utaelekezwa kwenye ukurasa salama wa malipo ya kadi kwa KES. Tiketi hutolewa tu baada ya uthibitisho wa malipo.'
                              : 'You will be directed to secure Card Checkout in KES. Tickets are issued immediately after payment confirmation.'}
                          </p>
                        )}
                      </div>
                    )}

                    {regError && (
                      <p role="alert" className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                        {regError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={registering || !activeTierBookable}
                      className="w-full min-h-[44px] px-5 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
                    >
                      {registering
                        ? isSw
                          ? 'Inachakata...'
                          : 'Processing...'
                        : netTotalKes > 0
                          ? checkoutProvider === 'mpesa'
                            ? isSw
                              ? `Lipa kwa M-Pesa (KES ${netTotalKes.toLocaleString()})`
                              : `Pay via M-Pesa (KES ${netTotalKes.toLocaleString()})`
                            : isSw
                              ? `Lipa kwa Kadi (KES ${netTotalKes.toLocaleString()})`
                              : `Pay via Card (KES ${netTotalKes.toLocaleString()})`
                          : isSw
                            ? 'Thibitisha Usajili wa Bure'
                            : 'Confirm Free Registration'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 text-xs text-[#64748B] space-y-1">
              <p>
                <strong className="text-[#102B55]">
                  {isSw ? 'Mratibu:' : 'Organiser:'}
                </strong>{' '}
                {event.organiserName}
              </p>
              {event.partnerName && (
                <p>
                  <strong className="text-[#102B55]">
                    {isSw ? 'Mshirika:' : 'Partner:'}
                  </strong>{' '}
                  {event.partnerName}
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
