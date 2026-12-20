import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  History,
  Home,
  KeyRound,
  LayoutDashboard,
  Mail,
  MailCheck,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { BrandMark } from '../BrandMark.tsx';
import {
  resendSupabaseVerificationEmail,
  syncOwnNewsletterPreference,
  updateOwnSupabaseProfile,
  updateSupabasePassword,
} from '../../lib/supabase/auth.ts';
import { DEFAULT_MWALIMU_HUB_TOOL_URL } from '../../lib/supabase/config.ts';
import {
  cancelOwnPendingRegistration,
  createPrivateSignedUrl,
  fetchOwnPayments,
  fetchOwnRegistrations,
  fetchOwnTickets,
  invokeDeliverTicketEmail,
  reconcileMemberPayment,
  type MemberPaymentRow,
  type MemberRegistrationRow,
  type MemberTicketRow,
} from '../../lib/supabase/database.ts';
import { downloadTicketPdf } from '../../lib/tickets/pdfTicket.ts';
import { RegistrationPaymentPanel } from '../payments/RegistrationPaymentPanel.tsx';
import { TicketQrCode } from '../tickets/TicketQrCode.tsx';
import type { Locale, SiteSettingsPublic } from '../../types/database.ts';

export type MemberDashboardSection =
  | 'overview'
  | 'registrations'
  | 'attendance'
  | 'tickets'
  | 'payments'
  | 'profile'
  | 'newsletter';

interface FallbackDashboardUser {
  email: string;
  displayName?: string;
  emailVerified?: boolean;
  onSignOut: () => void;
}

interface MemberDashboardProps {
  initialSection?: MemberDashboardSection;
  fallbackUser?: FallbackDashboardUser;
  settings?: SiteSettingsPublic;
}

const VALID_SECTIONS = new Set<MemberDashboardSection>([
  'overview',
  'registrations',
  'attendance',
  'tickets',
  'payments',
  'profile',
  'newsletter',
]);

export function MemberDashboard({
  initialSection = 'overview',
  fallbackUser,
  settings,
}: MemberDashboardProps) {
  const { user, profile, isCmsOwner, schemaReady, refreshProfile } = useAuth();
  const { locale, t, localizedPath, pickText } = useLanguage();
  const isSw = locale === 'sw';
  const effectiveEmail = user?.email ?? fallbackUser?.email ?? '';
  const effectiveDisplayName = profile?.fullName || fallbackUser?.displayName || effectiveEmail;
  const toolUrl = settings?.externalPlatformUrl?.trim() || DEFAULT_MWALIMU_HUB_TOOL_URL;
  const toolNewTab = settings?.externalPlatformOpenNewTab !== false;

  const safeInitial = VALID_SECTIONS.has(initialSection) ? initialSection : 'overview';
  const [section, setSection] = useState<MemberDashboardSection>(safeInitial);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [registrations, setRegistrations] = useState<MemberRegistrationRow[]>([]);
  const [tickets, setTickets] = useState<MemberTicketRow[]>([]);
  const [payments, setPayments] = useState<MemberPaymentRow[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [modalTicket, setModalTicket] = useState<MemberTicketRow | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [cancellingRegId, setCancellingRegId] = useState<string | null>(null);
  const [payingRegId, setPayingRegId] = useState<string | null>(null);
  const [reconcilingPaymentId, setReconcilingPaymentId] = useState<string | null>(null);
  const [paymentFeedback, setPaymentFeedback] = useState<string | null>(null);
  const [emailingTicketId, setEmailingTicketId] = useState<string | null>(null);
  const [ticketNotice, setTicketNotice] = useState<{
    id: string;
    type: 'ok' | 'info';
    text: string;
  } | null>(null);

  // Profile form state
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [prefLang, setPrefLang] = useState<Locale>(profile?.preferredLanguage ?? locale);
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(
    Boolean(profile?.newsletterSubscribed),
  );
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  // Password update state
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Newsletter state
  const [newsletterSaving, setNewsletterSaving] = useState(false);
  const [newsletterFeedback, setNewsletterFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Email verification resend
  const [resendingVerify, setResendingVerify] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState('');

  useEffect(() => {
    setSection(safeInitial);
  }, [safeInitial]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setPhone(profile.phone);
      setPrefLang(profile.preferredLanguage);
      setNewsletterSubscribed(profile.newsletterSubscribed);
    }
  }, [profile]);

  const loadMemberRecords = useCallback(async () => {
    if (!user?.id) {
      setLoadingRecords(false);
      return;
    }
    setLoadingRecords(true);
    try {
      const [regs, tks, pays] = await Promise.all([
        fetchOwnRegistrations(user.id),
        fetchOwnTickets(user.id),
        fetchOwnPayments(user.id),
      ]);
      setRegistrations(regs);
      setTickets(tks);
      setPayments(pays);
      const firstUnpaid = regs.find(
        (r) =>
          r.status === 'pending' &&
          (r.paymentStatus === 'pending' || r.paymentStatus === 'failed') &&
          r.totalAmountKes > 0,
      );
      if (firstUnpaid) {
        setPayingRegId((prev) => prev ?? firstUnpaid.id);
      }
    } finally {
      setLoadingRecords(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadMemberRecords();
  }, [loadMemberRecords]);

  const nowMs = Date.now();
  const oneDayMs = 86_400_000;

  const upcomingRegistrations = useMemo(
    () =>
      registrations.filter(
        (r) => !r.eventStartAt || new Date(r.eventStartAt).getTime() >= nowMs - oneDayMs,
      ),
    [registrations, nowMs],
  );

  const pastRegistrations = useMemo(
    () =>
      registrations.filter(
        (r) => r.eventStartAt && new Date(r.eventStartAt).getTime() < nowMs - oneDayMs,
      ),
    [registrations, nowMs],
  );

  const totalPaidKes = useMemo(
    () =>
      payments
        .filter((p) => p.status === 'confirmed')
        .reduce((acc, p) => acc + p.amountKes, 0),
    [payments],
  );

  const emailVerified = Boolean(user?.email_confirmed_at ?? fallbackUser?.emailVerified);

  const navItems: { id: MemberDashboardSection; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: isSw ? 'Muhtasari' : 'Overview', icon: LayoutDashboard },
    {
      id: 'registrations',
      label: isSw ? 'Usajili Ujao' : 'Upcoming Events',
      icon: Calendar,
    },
    {
      id: 'attendance',
      label: isSw ? 'Mahudhurio ya Awali' : 'Past Attendance',
      icon: History,
    },
    { id: 'tickets', label: isSw ? 'Tiketi Zangu' : 'My Tickets', icon: Ticket },
    {
      id: 'payments',
      label: isSw ? 'Historia ya Malipo' : 'Payment History',
      icon: CreditCard,
    },
    {
      id: 'profile',
      label: isSw ? 'Wasifu na Usalama' : 'Profile & Security',
      icon: UserCheck,
    },
    {
      id: 'newsletter',
      label: isSw ? 'Jarida na Mapendeleo' : 'Newsletter Preferences',
      icon: Bell,
    },
  ];

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setProfileSaving(true);
    setProfileFeedback(null);
    try {
      await updateOwnSupabaseProfile(user.id, {
        fullName,
        phone,
        preferredLanguage: prefLang,
        newsletterSubscribed,
      });
      await refreshProfile();
      setProfileFeedback({
        type: 'ok',
        text: isSw ? 'Wasifu wako umehifadhiwa kikamilifu.' : 'Your profile has been updated.',
      });
    } catch (err) {
      setProfileFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);
    if (newPassword !== confirmNewPassword) {
      setPasswordFeedback({
        type: 'err',
        text: isSw ? 'Manenosiri mapya hayafanani.' : 'New passwords do not match.',
      });
      return;
    }
    setPasswordSaving(true);
    try {
      await updateSupabasePassword(newPassword);
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordFeedback({
        type: 'ok',
        text: isSw ? 'Nenosiri limebadilishwa kikamilifu.' : 'Password updated successfully.',
      });
    } catch (err) {
      setPasswordFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update password.',
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSaveNewsletter = async (nextSubscribed: boolean, nextLang: Locale) => {
    setNewsletterSaving(true);
    setNewsletterFeedback(null);
    try {
      await syncOwnNewsletterPreference(nextSubscribed, nextLang);
      setNewsletterSubscribed(nextSubscribed);
      setPrefLang(nextLang);
      await refreshProfile();
      setNewsletterFeedback({
        type: 'ok',
        text: isSw
          ? 'Mapendeleo yako ya jarida yamehifadhiwa.'
          : 'Newsletter preferences saved.',
      });
    } catch (err) {
      setNewsletterFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update newsletter preferences.',
      });
    } finally {
      setNewsletterSaving(false);
    }
  };

  const handleDownloadTicket = async (ticket: MemberTicketRow) => {
    setDownloadingId(ticket.id);
    try {
      if (ticket.qrStoragePath) {
        const signed = await createPrivateSignedUrl('private-tickets', ticket.qrStoragePath);
        if (signed) {
          const anchor = document.createElement('a');
          anchor.href = signed;
          anchor.download = `mwalimu-hub-ticket-${ticket.ticketCode.toLowerCase()}.pdf`;
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          return;
        }
      }

      await downloadTicketPdf(ticket, locale);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleEmailTicket = async (ticket: MemberTicketRow) => {
    setEmailingTicketId(ticket.id);
    setTicketNotice(null);
    try {
      const res = await invokeDeliverTicketEmail(ticket.registrationId);
      setTicketNotice({
        id: ticket.id,
        type: res.delivered ? 'ok' : 'info',
        text: res.message,
      });
      if (res.delivered) {
        await loadMemberRecords();
      }
    } finally {
      setEmailingTicketId(null);
    }
  };

  const handleCancelUnpaidRegistration = async (registrationId: string) => {
    setCancellingRegId(registrationId);
    try {
      await cancelOwnPendingRegistration(registrationId);
      await loadMemberRecords();
    } finally {
      setCancellingRegId(null);
    }
  };

  const handleResendVerify = async () => {
    if (!user?.email) return;
    setResendingVerify(true);
    setVerifyNotice('');
    try {
      await resendSupabaseVerificationEmail(user.email, locale);
      setVerifyNotice(
        isSw
          ? 'Barua pepe mpya ya uthibitisho imetumwa.'
          : 'A verification link has been sent to your inbox.',
      );
    } catch (err) {
      setVerifyNotice(err instanceof Error ? err.message : 'Unable to send verification email.');
    } finally {
      setResendingVerify(false);
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString(isSw ? 'sw-KE' : 'en-KE', {
      dateStyle: 'medium',
    });
  };

  const activeNavItem = navItems.find((item) => item.id === section) ?? navItems[0];

  const renderSidebarNavigation = (compact: boolean) => (
    <div className="space-y-6">
      <nav aria-label={isSw ? 'Urambazaji wa Dashibodi' : 'Member Dashboard Navigation'} className="space-y-1">
        {!compact && (
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
            {isSw ? 'Dashibodi Yangu' : 'Member Workspace'}
          </p>
        )}
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={compact ? item.label : undefined}
              onClick={() => {
                setSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full min-h-[40px] flex items-center ${
                compact ? 'justify-center px-2' : 'gap-2.5 px-3'
              } py-2 text-left text-xs font-semibold rounded-lg transition-colors ${
                active
                  ? 'bg-[#102B55] text-white'
                  : 'text-[#172033] hover:bg-[#F4F7FB] hover:text-[#102B55]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!compact && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {!compact && (
        <div className="pt-4 border-t border-slate-200 space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
            {isSw ? 'Tovuti na Zana' : 'Website & Tools'}
          </p>
          <Link
            to={localizedPath('/')}
            className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#172033] hover:bg-[#F4F7FB] hover:text-[#102B55] rounded-lg"
          >
            <Home className="w-4 h-4 shrink-0 text-[#64748B]" aria-hidden="true" />
            <span>{isSw ? 'Mwanzo (Tovuti)' : 'Public Home'}</span>
          </Link>
          <Link
            to={localizedPath('/events')}
            className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#172033] hover:bg-[#F4F7FB] hover:text-[#102B55] rounded-lg"
          >
            <Calendar className="w-4 h-4 shrink-0 text-[#64748B]" aria-hidden="true" />
            <span>{isSw ? 'Vinjari Matukio' : 'Browse Events'}</span>
          </Link>
          {toolUrl ? (
            <a
              href={toolUrl}
              target={toolNewTab ? '_blank' : '_self'}
              rel={toolNewTab ? 'noopener noreferrer' : undefined}
              className="w-full min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-[#102B55] bg-[#F4F7FB] hover:bg-blue-50 rounded-lg"
            >
              <span className="truncate">{t.nav.platform}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#2563EB] shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <Link
              to={localizedPath('/platform')}
              className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#172033] hover:bg-[#F4F7FB] hover:text-[#102B55] rounded-lg"
            >
              <ExternalLink className="w-4 h-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <span className="truncate">{t.nav.platform}</span>
            </Link>
          )}
          {isCmsOwner && (
            <Link
              to="/admin"
              className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#102B55] hover:bg-[#F4F7FB] rounded-lg"
            >
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <span>{t.nav.admin}</span>
            </Link>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F4F7FB] flex flex-col">
      {/* Single Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0A1B36]/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full overflow-y-auto p-5 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <BrandMark logoUrl={settings?.logoUrl} compact />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-[#64748B] hover:text-[#102B55]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {renderSidebarNavigation(false)}
          </div>
        </div>
      )}

      {/* Desktop Sidebar + Fluid Member Workspace */}
      <div className="flex-1 flex min-w-0">
        <aside
          className={`hidden lg:flex flex-col shrink-0 bg-white border-r border-slate-200 transition-all duration-150 ${
            sidebarCollapsed ? 'w-[72px] p-2.5' : 'w-64 p-4'
          }`}
        >
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between px-1">
              {!sidebarCollapsed && (
                <span className="text-xs font-bold text-[#102B55] truncate">
                  {effectiveDisplayName}
                </span>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((prev) => !prev)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-[#64748B] hover:text-[#102B55] hover:bg-[#F4F7FB] shrink-0"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {renderSidebarNavigation(sidebarCollapsed)}
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1520px] w-full mx-auto space-y-5">
          {/* Clean Workspace Title Strip (below single global Header) */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label={isSw ? 'Fungua menyu ya dashibodi' : 'Open dashboard navigation menu'}
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white border border-slate-200 text-[#102B55] hover:bg-slate-50 shrink-0"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2563EB]">
                  {isSw ? 'Dashibodi ya Mwanachama' : 'Member Dashboard'}
                </p>
                <h1 className="font-display text-lg sm:text-xl font-bold text-[#102B55] truncate">
                  {activeNavItem.label}
                </h1>
              </div>
            </div>
            <Link
              to={localizedPath('/events')}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isSw ? 'Vinjari Matukio' : 'Browse Events'}</span>
            </Link>
          </div>
          {!schemaReady && (
            <div
              role="status"
              className="bg-white border border-amber-200 rounded-xl p-4 sm:px-5 text-xs text-amber-950"
            >
              {isSw
                ? 'Uthibitishaji wako unafanya kazi. Mfumo wa tiketi na usajili wa matukio bado unasubiri uanzishaji wa kanzidata ya msimamizi.'
                : 'Your member session is active. Event ticketing and registration records are awaiting database activation by the site administrator.'}
            </div>
          )}

          {!emailVerified && (
            <div
              role="status"
              className="bg-white border border-amber-200 rounded-xl p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 text-xs text-amber-900">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    {isSw ? 'Barua pepe haijathibitishwa' : 'Email verification pending'}
                  </p>
                  <p className="text-[#64748B]">
                    {verifyNotice ||
                      (isSw
                        ? 'Tafadhali kagua kikasha chako au tuma kiungo kipya cha uthibitisho.'
                        : 'Please verify your email address via the confirmation link sent to your inbox.')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={resendingVerify}
                onClick={() => void handleResendVerify()}
                className="min-h-[38px] px-3.5 py-1.5 bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900 rounded-lg hover:bg-amber-100 shrink-0"
              >
                {resendingVerify
                  ? isSw
                    ? 'Inatuma...'
                    : 'Sending...'
                  : isSw
                    ? 'Tuma Tena Kiungo'
                    : 'Resend Verification Email'}
              </button>
            </div>
          )}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-[#64748B]">
                    {isSw ? 'Matukio Yajayo' : 'Upcoming Events'}
                  </p>
                  <p className="font-display text-2xl font-bold text-[#102B55] tabular-nums">
                    {upcomingRegistrations.length}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-[#64748B]">
                    {isSw ? 'Tiketi Zilizotolewa' : 'Issued Tickets'}
                  </p>
                  <p className="font-display text-2xl font-bold text-[#102B55] tabular-nums">
                    {tickets.length}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-[#64748B]">
                    {isSw ? 'Matukio Yaliyopita' : 'Past Events'}
                  </p>
                  <p className="font-display text-2xl font-bold text-[#102B55] tabular-nums">
                    {pastRegistrations.length}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-[#64748B]">
                    {isSw ? 'Jumla ya Malipo (KES)' : 'Total Paid (KES)'}
                  </p>
                  <p className="font-display text-2xl font-bold text-[#102B55] tabular-nums">
                    KES {totalPaidKes.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-[#102B55]">
                      {isSw ? 'Usajili wa Hivi Karibuni' : 'Recent Registrations'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection('registrations')}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      {t.common.viewAll}
                    </button>
                  </div>
                  {loadingRecords ? (
                    <p className="text-xs text-[#64748B]">{t.common.loading}</p>
                  ) : upcomingRegistrations.length === 0 ? (
                    <div className="space-y-3">
                      <p className="text-xs text-[#64748B]">
                        {isSw
                          ? 'Hujajisajili kwa tukio lijalo bado.'
                          : 'You have no upcoming event registrations yet.'}
                      </p>
                      <Link
                        to={localizedPath('/events')}
                        className="inline-block text-xs font-semibold text-[#2563EB] hover:underline"
                      >
                        {isSw ? 'Tafuta matukio yajayo →' : 'Explore upcoming events →'}
                      </Link>
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100 text-xs">
                      {upcomingRegistrations.slice(0, 4).map((reg) => (
                        <li key={reg.id} className="py-2.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#102B55] truncate">
                              {pickText(
                                reg.eventTitleEn || 'Registered Event',
                                reg.eventTitleSw || 'Tukio Lililosajiliwa',
                              )}
                            </p>
                            <p className="text-[#64748B] tabular-nums">
                              {formatDate(reg.eventStartAt)} · {reg.quantity}x
                            </p>
                          </div>
                          <span className="text-[#102B55] font-medium capitalize shrink-0">
                            {reg.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-[#102B55]">
                      {isSw ? 'Hali ya Akaunti na Jarida' : 'Account & Communications'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection('profile')}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      {isSw ? 'Hariri Wasifu' : 'Edit Profile'}
                    </button>
                  </div>
                  <dl className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <dt className="text-[#64748B]">{isSw ? 'Uthibitisho wa Barua Pepe' : 'Email Status'}</dt>
                      <dd className="inline-flex items-center gap-1.5 font-semibold text-[#102B55]">
                        {emailVerified ? (
                          <>
                            <MailCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            <span>{isSw ? 'Imethibitishwa' : 'Verified'}</span>
                          </>
                        ) : (
                          <span>{isSw ? 'Inasubiri' : 'Pending verification'}</span>
                        )}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#64748B]">{isSw ? 'Simu' : 'Telephone'}</dt>
                      <dd className="font-semibold text-[#102B55] tabular-nums">
                        {profile?.phone || (isSw ? 'Haijaongezwa' : 'Not added')}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#64748B]">{isSw ? 'Jarida' : 'Newsletter'}</dt>
                      <dd className="font-semibold text-[#102B55]">
                        {profile?.newsletterSubscribed
                          ? isSw
                            ? 'Imewashwa'
                            : 'Subscribed'
                          : isSw
                            ? 'Imezimwa'
                            : 'Not subscribed'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          )}

          {section === 'registrations' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#102B55]">
                    {isSw ? 'Usajili wa Matukio Yajayo' : 'Upcoming Event Registrations'}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {isSw
                      ? 'Matukio yote yajayo uliyojisajili na hali ya malipo.'
                      : 'Active and upcoming event registrations under your member account.'}
                  </p>
                </div>
                <Link
                  to={localizedPath('/events')}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  {isSw ? 'Vinjari matukio zaidi' : 'Find more events'}
                </Link>
              </div>

              {loadingRecords ? (
                <p className="text-xs text-[#64748B]">{t.common.loading}</p>
              ) : upcomingRegistrations.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  {isSw
                    ? 'Huna usajili wa tukio lijalo kwa sasa.'
                    : 'No upcoming event registrations found.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {upcomingRegistrations.map((reg) => (
                    <div key={reg.id} className="py-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-[#102B55]">
                            {pickText(
                              reg.eventTitleEn || 'Registered Event',
                              reg.eventTitleSw || 'Tukio Lililosajiliwa',
                            )}
                          </p>
                          <p className="text-xs text-[#64748B] tabular-nums">
                            {formatDate(reg.eventStartAt)}
                            {reg.eventVenueEn || reg.eventVenueSw
                              ? ` · ${pickText(reg.eventVenueEn || '', reg.eventVenueSw || '')}`
                              : ''}
                            {reg.ticketTypeNameEn || reg.ticketTypeNameSw
                              ? ` · ${pickText(reg.ticketTypeNameEn || '', reg.ticketTypeNameSw || '')}`
                              : ''}
                            {' · '}
                            {reg.quantity} {isSw ? 'tiketi' : reg.quantity === 1 ? 'ticket' : 'tickets'} ·
                            KES {reg.totalAmountKes.toLocaleString()}
                          </p>
                          {reg.status === 'pending' &&
                            (reg.paymentStatus === 'pending' || reg.paymentStatus === 'failed') && (
                              <p className="text-[11px] text-amber-800">
                                {isSw
                                  ? 'Inasubiri uthibitisho wa malipo kabla ya kutolewa kwa tiketi za QR.'
                                  : 'Awaiting payment verification before paid QR tickets can be issued.'}
                              </p>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span
                            className={`font-semibold capitalize ${
                              reg.status === 'confirmed'
                                ? 'text-emerald-700'
                                : reg.status === 'cancelled'
                                  ? 'text-[#64748B]'
                                  : 'text-amber-700'
                            }`}
                          >
                            {reg.status} · {reg.paymentStatus}
                          </span>
                          {reg.eventSlug && (
                            <Link
                              to={localizedPath(`/events/${reg.eventSlug}`)}
                              className="font-semibold text-[#2563EB] hover:underline"
                            >
                              {t.common.eventDetails}
                            </Link>
                          )}
                          {reg.status === 'pending' &&
                            (reg.paymentStatus === 'pending' || reg.paymentStatus === 'failed') &&
                            reg.totalAmountKes > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPayingRegId((prev) => (prev === reg.id ? null : reg.id))
                                }
                                className="min-h-[34px] px-3 py-1 bg-[#2563EB] text-white font-semibold rounded-lg hover:bg-[#1D4ED8]"
                              >
                                {payingRegId === reg.id
                                  ? isSw
                                    ? 'Funga Malipo'
                                    : 'Hide Checkout'
                                  : isSw
                                    ? 'Lipa Sasa'
                                    : 'Pay Now'}
                              </button>
                            )}
                          {reg.status === 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => setSection('tickets')}
                              className="font-semibold text-[#102B55] underline"
                            >
                              {isSw ? 'Tiketi' : 'View Tickets'}
                            </button>
                          )}
                          {(reg.paymentStatus === 'pending' || reg.paymentStatus === 'failed') &&
                            reg.status === 'pending' && (
                              <button
                                type="button"
                                disabled={cancellingRegId === reg.id}
                                onClick={() => void handleCancelUnpaidRegistration(reg.id)}
                                className="font-semibold text-rose-700 hover:underline disabled:opacity-50"
                              >
                                {cancellingRegId === reg.id
                                  ? isSw
                                    ? 'Inaghairi...'
                                    : 'Cancelling...'
                                  : isSw
                                    ? 'Ghairi'
                                    : 'Cancel Booking'}
                              </button>
                            )}
                        </div>
                      </div>

                      {payingRegId === reg.id && reg.status === 'pending' && (
                        <div className="max-w-md">
                          <RegistrationPaymentPanel
                            registrationId={reg.id}
                            amountKes={reg.totalAmountKes}
                            defaultPhone={profile?.phone ?? ''}
                            eventSlug={reg.eventSlug}
                            locale={locale}
                            onStatusChanged={loadMemberRecords}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {section === 'attendance' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="font-display text-lg font-bold text-[#102B55]">
                  {isSw ? 'Mahudhurio ya Matukio Yaliyopita' : 'Previous Event Attendance'}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {isSw
                    ? 'Historia ya matukio yaliyopita na uthibitisho wa kuhudhuria kupitia QR.'
                    : 'Record of past events you registered for and check-in verification status.'}
                </p>
              </div>

              {loadingRecords ? (
                <p className="text-xs text-[#64748B]">{t.common.loading}</p>
              ) : pastRegistrations.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  {isSw
                    ? 'Hakuna rekodi za matukio yaliyopita bado.'
                    : 'No previous event attendance records yet.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pastRegistrations.map((reg) => {
                    const regTickets = tickets.filter((tk) => tk.registrationId === reg.id);
                    const checkedTicket = regTickets.find((tk) => tk.checkInStatus === 'checked-in');
                    return (
                      <div
                        key={reg.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-[#102B55]">
                            {pickText(
                              reg.eventTitleEn || 'Past Event',
                              reg.eventTitleSw || 'Tukio Lililopita',
                            )}
                          </p>
                          <p className="text-xs text-[#64748B] tabular-nums">
                            {formatDate(reg.eventStartAt)} · {reg.quantity}x
                          </p>
                        </div>
                        <div className="text-xs font-semibold">
                          {checkedTicket ? (
                            <span className="inline-flex items-center gap-1.5 text-emerald-700">
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {isSw ? 'Alihudhuria' : 'Checked In'}{' '}
                                {checkedTicket.checkedInAt
                                  ? `(${formatDate(checkedTicket.checkedInAt)})`
                                  : ''}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[#64748B]">
                              {isSw ? 'Haijathibitishwa langoni' : 'Registered (Not checked in)'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {section === 'tickets' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="font-display text-lg font-bold text-[#102B55]">
                  {isSw ? 'Tiketi Zangu na Upakuaji' : 'My Tickets & Digital Downloads'}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {isSw
                    ? 'Onyesha msimbo wa QR langoni au pakua nakala yako ya tiketi.'
                    : 'Present your QR pass at event check-in or download an e-ticket copy.'}
                </p>
              </div>

              {loadingRecords ? (
                <p className="text-xs text-[#64748B]">{t.common.loading}</p>
              ) : tickets.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-sm text-[#64748B]">
                    {isSw
                      ? 'Huna tiketi zozote zilizotolewa bado.'
                      : 'No digital tickets issued to your account yet.'}
                  </p>
                  <Link
                    to={localizedPath('/events')}
                    className="inline-flex items-center px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8]"
                  >
                    {isSw ? 'Chagua Tukio' : 'Browse Events'}
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {tickets.map((tkt) => (
                    <article
                      key={tkt.id}
                      className="border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 justify-between bg-[#F4F7FB]/50"
                    >
                      <div className="space-y-2 min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2563EB]">
                          {tkt.ticketCategory} · {tkt.paymentStatus} · {tkt.checkInStatus}
                        </p>
                        <h4 className="font-display text-base font-bold text-[#102B55]">
                          {pickText(
                            tkt.eventTitleEn || 'Mwalimu Hub Event',
                            tkt.eventTitleSw || 'Tukio la Mwalimu Hub',
                          )}
                        </h4>
                        <p className="text-xs text-[#64748B] tabular-nums">
                          {formatDate(tkt.eventStartAt)}
                          {tkt.eventVenueEn || tkt.eventVenueSw
                            ? ` · ${pickText(tkt.eventVenueEn || '', tkt.eventVenueSw || '')}`
                            : ''}
                        </p>
                        <p className="text-xs text-[#172033]">
                          <span className="text-[#64748B]">
                            {isSw ? 'Mshiriki:' : 'Attendee:'}
                          </span>{' '}
                          <span className="font-semibold">{tkt.attendeeName}</span>
                        </p>
                        <p className="font-mono text-xs font-bold text-[#102B55]">
                          {tkt.ticketCode}
                        </p>
                        {tkt.emailDeliveredAt && (
                          <p className="text-[11px] text-emerald-700">
                            {isSw ? 'Ilitumwa kwa barua pepe:' : 'Emailed:'} {formatDate(tkt.emailDeliveredAt)}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          <button
                            type="button"
                            disabled={downloadingId === tkt.id}
                            onClick={() => void handleDownloadTicket(tkt)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] disabled:opacity-50"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {downloadingId === tkt.id
                                ? isSw
                                  ? 'Inatengeneza PDF...'
                                  : 'Preparing PDF...'
                                : isSw
                                  ? 'Pakua Tiketi (PDF)'
                                  : 'Download PDF Ticket'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalTicket(tkt)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white border border-slate-300 text-[#102B55] text-xs font-semibold rounded-lg hover:bg-[#F4F7FB]"
                          >
                            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isSw ? 'Panua QR' : 'Full Pass'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={emailingTicketId === tkt.id}
                            onClick={() => void handleEmailTicket(tkt)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 text-[#102B55] text-xs font-semibold rounded-lg hover:bg-[#F4F7FB] disabled:opacity-50"
                          >
                            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {emailingTicketId === tkt.id
                                ? isSw
                                  ? 'Inatuma...'
                                  : 'Sending...'
                                : isSw
                                  ? 'Tuma Barua Pepe'
                                  : 'Email Pass'}
                            </span>
                          </button>
                        </div>
                        {ticketNotice && ticketNotice.id === tkt.id && (
                          <p
                            role="status"
                            className={`text-[11px] rounded-md px-2.5 py-1.5 border ${
                              ticketNotice.type === 'ok'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-white border-slate-200 text-[#64748B]'
                            }`}
                          >
                            {ticketNotice.text}
                          </p>
                        )}
                      </div>
                      <div className="self-start sm:self-center">
                        <TicketQrCode ticketCode={tkt.ticketCode} qrToken={tkt.qrToken} size={112} />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {section === 'payments' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="font-display text-lg font-bold text-[#102B55]">
                  {isSw ? 'Historia ya Malipo' : 'Payment History'}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {isSw
                    ? 'Rekodi za malipo, risiti za M-Pesa, urejeshaji wa fedha na uhakiki chini ya akaunti yako.'
                    : 'Verified payment transactions, gateway receipts, and refund records associated with your account.'}
                </p>
              </div>

              {paymentFeedback && (
                <p role="status" className="text-xs bg-[#F4F7FB] border border-slate-200 rounded-lg p-3 text-[#102B55]">
                  {paymentFeedback}
                </p>
              )}

              {loadingRecords ? (
                <p className="text-xs text-[#64748B]">{t.common.loading}</p>
              ) : payments.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  {isSw
                    ? 'Hakuna rekodi za malipo bado.'
                    : 'No payment transactions recorded yet.'}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#64748B]">
                        <th className="py-2.5 pr-4 font-semibold">{isSw ? 'Tarehe' : 'Date'}</th>
                        <th className="py-2.5 pr-4 font-semibold">{isSw ? 'Tukio' : 'Event'}</th>
                        <th className="py-2.5 pr-4 font-semibold">{isSw ? 'Njia' : 'Provider'}</th>
                        <th className="py-2.5 pr-4 font-semibold">{isSw ? 'Rejeleo / Risiti' : 'Reference / Receipt'}</th>
                        <th className="py-2.5 pr-4 font-semibold">{isSw ? 'Kiasi' : 'Amount'}</th>
                        <th className="py-2.5 pr-4 font-semibold">{isSw ? 'Hali' : 'Status'}</th>
                        <th className="py-2.5 font-semibold">{isSw ? 'Hatua' : 'Check'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((pay) => (
                        <tr key={pay.id}>
                          <td className="py-3 pr-4 tabular-nums text-[#64748B] whitespace-nowrap">
                            {formatDate(pay.createdAt)}
                          </td>
                          <td className="py-3 pr-4 font-medium text-[#102B55]">
                            {pickText(
                              pay.eventTitleEn || 'Event Payment',
                              pay.eventTitleSw || 'Malipo ya Tukio',
                            )}
                          </td>
                          <td className="py-3 pr-4 uppercase text-[#64748B]">{pay.provider}</td>
                          <td className="py-3 pr-4 font-mono text-[#172033]">
                            <div>{pay.providerReference}</div>
                            {pay.mpesaReceiptNumber && (
                              <div className="text-[10px] text-emerald-700">
                                M-Pesa: {pay.mpesaReceiptNumber}
                              </div>
                            )}
                            {pay.refundReference && (
                              <div className="text-[10px] text-slate-600">
                                Refund: {pay.refundReference}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pr-4 font-semibold text-[#102B55] tabular-nums whitespace-nowrap">
                            {pay.currency} {pay.amountKes.toLocaleString()}
                          </td>
                          <td className="py-3 pr-4 capitalize font-medium text-[#102B55]">
                            <div>{pay.status}</div>
                            {pay.failureReason && (
                              <p className="text-[10px] text-rose-700 normal-case max-w-[180px]">
                                {pay.failureReason}
                              </p>
                            )}
                          </td>
                          <td className="py-3">
                            {pay.status === 'initiated' && (
                              <button
                                type="button"
                                disabled={reconcilingPaymentId === pay.id}
                                onClick={async () => {
                                  setReconcilingPaymentId(pay.id);
                                  setPaymentFeedback(null);
                                  const res = await reconcileMemberPayment({ paymentId: pay.id });
                                  setPaymentFeedback(
                                    res.detail ||
                                      res.error ||
                                      `Transaction status: ${res.status ?? pay.status}`,
                                  );
                                  setReconcilingPaymentId(null);
                                  await loadMemberRecords();
                                }}
                                className="font-semibold text-[#2563EB] hover:underline disabled:opacity-50"
                              >
                                {reconcilingPaymentId === pay.id
                                  ? '...'
                                  : isSw
                                    ? 'Kagua'
                                    : 'Verify'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {section === 'profile' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveProfile}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="font-display text-lg font-bold text-[#102B55]">
                    {isSw ? 'Maelezo ya Wasifu' : 'Personal Profile Information'}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {isSw
                      ? 'Maelezo haya ni yako pekee na hulindwa kwa akaunti yako ya faragha.'
                      : 'Your private member profile details are isolated to your account.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="dash-fullname" className="block text-xs font-semibold text-[#102B55] mb-1">
                      {t.forms.contactName} *
                    </label>
                    <input
                      id="dash-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="dash-email" className="block text-xs font-semibold text-[#102B55] mb-1">
                      {t.forms.contactEmail}
                    </label>
                    <input
                      id="dash-email"
                      type="email"
                      readOnly
                      value={user?.email ?? ''}
                      className="w-full min-h-[42px] px-3 text-sm bg-slate-50 text-[#64748B] border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="dash-phone" className="block text-xs font-semibold text-[#102B55] mb-1">
                      {isSw ? 'Nambari ya Simu' : 'Telephone Number'}
                    </label>
                    <input
                      id="dash-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+254 712 345 678"
                      className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="dash-lang" className="block text-xs font-semibold text-[#102B55] mb-1">
                      {isSw ? 'Lugha Unayopendelea' : 'Preferred Language'}
                    </label>
                    <select
                      id="dash-lang"
                      value={prefLang}
                      onChange={(e) => setPrefLang(e.target.value === 'sw' ? 'sw' : 'en')}
                      className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="en">English (EN)</option>
                      <option value="sw">Kiswahili (SW)</option>
                    </select>
                  </div>
                </div>

                {profileFeedback && (
                  <p
                    role={profileFeedback.type === 'err' ? 'alert' : 'status'}
                    className={`text-xs rounded-lg p-3 border ${
                      profileFeedback.type === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {profileFeedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={profileSaving}
                  className="min-h-[42px] px-5 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  {profileSaving
                    ? isSw
                      ? 'Inahifadhi...'
                      : 'Saving...'
                    : isSw
                      ? 'Hifadhi Wasifu'
                      : 'Save Profile'}
                </button>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <KeyRound className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-[#102B55]">
                    {isSw ? 'Badilisha Nenosiri' : 'Update Account Password'}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="dash-new-pw" className="block text-xs font-semibold text-[#102B55] mb-1">
                      {isSw ? 'Nenosiri Jipya *' : 'New password *'}
                    </label>
                    <input
                      id="dash-new-pw"
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={isSw ? 'Angalau herufi 8' : 'Minimum 8 characters'}
                      className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="dash-confirm-pw" className="block text-xs font-semibold text-[#102B55] mb-1">
                      {isSw ? 'Thibitisha Nenosiri Jipya *' : 'Confirm new password *'}
                    </label>
                    <input
                      id="dash-confirm-pw"
                      type="password"
                      required
                      minLength={8}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder={isSw ? 'Andika tena nenosiri' : 'Re-enter new password'}
                      className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                {passwordFeedback && (
                  <p
                    role={passwordFeedback.type === 'err' ? 'alert' : 'status'}
                    className={`text-xs rounded-lg p-3 border ${
                      passwordFeedback.type === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {passwordFeedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="min-h-[42px] px-5 py-2 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] disabled:opacity-50"
                >
                  {passwordSaving
                    ? isSw
                      ? 'Inasasisha...'
                      : 'Updating...'
                    : isSw
                      ? 'Sasisha Nenosiri'
                      : 'Update Password'}
                </button>
              </form>
            </div>
          )}

          {section === 'newsletter' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="font-display text-lg font-bold text-[#102B55]">
                  {isSw ? 'Mapendeleo ya Jarida' : 'Newsletter & Update Preferences'}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {isSw
                    ? 'Dhibiti iwapo ungependa kupokea taarifa za mipango, fursa, na matukio ya Mwalimu Hub Kenya.'
                    : 'Choose whether to receive programme announcements, events, and education insights from Mwalimu Hub Kenya.'}
                </p>
              </div>

              <div className="space-y-4">
                <label className="flex items-start gap-3 text-sm text-[#172033]">
                  <input
                    type="checkbox"
                    checked={newsletterSubscribed}
                    onChange={(e) => setNewsletterSubscribed(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-slate-300 text-[#2563EB]"
                  />
                  <span>
                    <strong className="block text-[#102B55]">
                      {isSw
                        ? 'Pokea jarida rasmi la Mwalimu Hub Kenya'
                        : 'Subscribed to Mwalimu Hub Kenya updates'}
                    </strong>
                    <span className="text-xs text-[#64748B]">
                      {isSw
                        ? 'Unaweza kubadilisha au kujiondoa wakati wowote.'
                        : 'You may opt in or unsubscribe at any time.'}
                    </span>
                  </span>
                </label>

                <div className="max-w-xs">
                  <label htmlFor="news-pref-lang" className="block text-xs font-semibold text-[#102B55] mb-1">
                    {isSw ? 'Lugha ya Taarifa' : 'Preferred Email Language'}
                  </label>
                  <select
                    id="news-pref-lang"
                    value={prefLang}
                    onChange={(e) => setPrefLang(e.target.value === 'sw' ? 'sw' : 'en')}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="en">English</option>
                    <option value="sw">Kiswahili</option>
                  </select>
                </div>

                {newsletterFeedback && (
                  <p
                    role={newsletterFeedback.type === 'err' ? 'alert' : 'status'}
                    className={`text-xs rounded-lg p-3 border ${
                      newsletterFeedback.type === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {newsletterFeedback.text}
                  </p>
                )}

                <button
                  type="button"
                  disabled={newsletterSaving}
                  onClick={() => void handleSaveNewsletter(newsletterSubscribed, prefLang)}
                  className="min-h-[42px] px-5 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  {newsletterSaving
                    ? isSw
                      ? 'Inahifadhi...'
                      : 'Saving...'
                    : isSw
                      ? 'Hifadhi Mapendeleo'
                      : 'Save Preferences'}
                </button>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Full Digital Pass Modal */}
      {modalTicket && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isSw ? 'Tiketi Kamili ya QR' : 'Digital Event Pass'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1B36]/60"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2563EB]">
                  {t.brandName} · {modalTicket.ticketCategory}
                </p>
                <h4 className="font-display text-lg font-bold text-[#102B55]">
                  {pickText(
                    modalTicket.eventTitleEn || 'Event Pass',
                    modalTicket.eventTitleSw || 'Tiketi ya Tukio',
                  )}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setModalTicket(null)}
                aria-label="Close pass dialog"
                className="p-2 text-[#64748B] hover:text-[#102B55]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-3 py-2">
              <TicketQrCode ticketCode={modalTicket.ticketCode} qrToken={modalTicket.qrToken} size={200} />
              <p className="font-mono text-sm font-bold text-[#102B55]">{modalTicket.ticketCode}</p>
              <p className="text-xs text-[#64748B]">
                {modalTicket.attendeeName} · {formatDate(modalTicket.eventStartAt)}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => void handleDownloadTicket(modalTicket)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSw ? 'Pakua Tiketi (PDF)' : 'Download PDF Ticket'}</span>
              </button>
              <button
                type="button"
                onClick={() => setModalTicket(null)}
                className="min-h-[40px] px-4 py-2 border border-slate-300 text-xs font-semibold text-[#102B55] rounded-lg hover:bg-[#F4F7FB]"
              >
                {isSw ? 'Funga' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
