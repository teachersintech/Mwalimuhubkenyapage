import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Compass,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Inbox,
  Info,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MailCheck,
  Menu,
  MessageSquareQuote,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Search,
  Settings,
  Tag,
  Ticket,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  detectEmailConfirmationResult,
  formatAuthErrorMessage,
  isValidEmailAddress,
  isValidKenyanOrIntlPhone,
  OWNER_CMS_EMAIL,
  resendSupabaseVerificationEmail,
  sendSupabasePasswordResetEmail,
  signInWithGoogle,
  signInWithSupabasePassword,
  signUpWithSupabasePassword,
  updateSupabasePassword,
  type AppRole,
} from '../lib/supabase/auth.ts';
import {
  fetchAdminOverview,
  type ContactMessageRow,
} from '../lib/supabase/admin-cms.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { BrandMark } from '../components/BrandMark.tsx';
import { ProtectedAdminRoute } from '../components/auth/ProtectedAdminRoute.tsx';
import { AdminFeedback, type FeedbackState } from '../components/admin/AdminPrimitives.tsx';
import { AdminOverview } from '../components/admin/AdminOverview.tsx';
import {
  AboutUsEditor,
  MissionVisionEditor,
  SiteSettingsEditor,
} from '../components/admin/AdminSingletonEditors.tsx';
import {
  AdminCollectionManager,
  type CollectionModuleKey,
} from '../components/admin/AdminCollectionManager.tsx';
import {
  ActivityLogsViewer,
  ContactInboxManager,
  MediaLibraryManager,
  NewsletterSubscribersManager,
} from '../components/admin/AdminCommunicationsAndMedia.tsx';
import { NewsletterCampaignsManager } from '../components/admin/NewsletterCampaignsManager.tsx';
import { AdminEventTicketingDesk } from '../components/admin/AdminEventTicketingDesk.tsx';
import { QrCheckInManager } from '../components/admin/QrCheckInManager.tsx';
import { PaymentsManager } from '../components/admin/PaymentsManager.tsx';
import { MembersUsersManager } from '../components/admin/MembersUsersManager.tsx';
import { AdminCouponsManager } from '../components/admin/AdminCouponsManager.tsx';

export type AdminSectionId =
  | 'overview'
  | 'pages'
  | 'about'
  | 'mission'
  | 'team'
  | 'programmes'
  | 'partners'
  | 'articles'
  | 'courses'
  | 'opportunities'
  | 'resources'
  | 'testimonials'
  | 'media'
  | 'events'
  | 'ticketing'
  | 'coupons'
  | 'checkin'
  | 'payments'
  | 'inbox'
  | 'newsletter'
  | 'campaigns'
  | 'users'
  | 'settings'
  | 'logs';

interface NavModuleDef {
  id: AdminSectionId;
  label: string;
  group: string;
  roles: AppRole[];
  icon: typeof LayoutDashboard;
  publicPreviewPath?: string;
}

const ADMIN_NAV_MODULES: NavModuleDef[] = [
  { id: 'overview', label: 'Dashboard Overview', group: 'Workspace', roles: ['admin'], icon: LayoutDashboard },
  { id: 'pages', label: 'Website Pages', group: 'Content & Pages', roles: ['admin'], icon: FileText, publicPreviewPath: '/en/about?preview=true' },
  { id: 'about', label: 'About Us Content', group: 'Content & Pages', roles: ['admin'], icon: Info, publicPreviewPath: '/en/about?preview=true' },
  { id: 'mission', label: 'Mission & Vision', group: 'Content & Pages', roles: ['admin'], icon: Compass, publicPreviewPath: '/en/about?preview=true' },
  { id: 'team', label: 'Leadership & Team', group: 'Organisation', roles: ['admin'], icon: Users, publicPreviewPath: '/en/leadership?preview=true' },
  { id: 'programmes', label: 'Programmes', group: 'Organisation', roles: ['admin'], icon: BookOpen, publicPreviewPath: '/en/our-work?preview=true' },
  { id: 'partners', label: 'Partners', group: 'Organisation', roles: ['admin'], icon: Building2, publicPreviewPath: '/en/partners?preview=true' },
  { id: 'articles', label: 'News & Articles', group: 'Publishing', roles: ['admin'], icon: Newspaper, publicPreviewPath: '/en/news?preview=true' },
  { id: 'courses', label: 'Sharp Minds Courses', group: 'Publishing', roles: ['admin'], icon: BookOpen, publicPreviewPath: '/en/learning?preview=true' },
  { id: 'opportunities', label: 'Opportunities', group: 'Publishing', roles: ['admin'], icon: Briefcase, publicPreviewPath: '/en/opportunities?preview=true' },
  { id: 'resources', label: 'Resources', group: 'Publishing', roles: ['admin'], icon: FolderOpen, publicPreviewPath: '/en/resources?preview=true' },
  { id: 'testimonials', label: 'Testimonials', group: 'Publishing', roles: ['admin'], icon: MessageSquareQuote, publicPreviewPath: '/en/community?preview=true' },
  { id: 'events', label: 'Events Foundation', group: 'Events & Payments', roles: ['admin'], icon: Calendar, publicPreviewPath: '/en/events?preview=true' },
  { id: 'ticketing', label: 'Tickets & Attendees', group: 'Events & Payments', roles: ['admin'], icon: Ticket },
  { id: 'coupons', label: 'Promo Coupons', group: 'Events & Payments', roles: ['admin'], icon: Tag },
  { id: 'checkin', label: 'QR Check-In Scanner', group: 'Events & Payments', roles: ['admin'], icon: QrCode },
  { id: 'payments', label: 'Payments & Refunds', group: 'Events & Payments', roles: ['admin'], icon: CreditCard },
  { id: 'inbox', label: 'Contact Inbox', group: 'Communications', roles: ['admin'], icon: Inbox },
  { id: 'newsletter', label: 'Newsletter Subscribers', group: 'Communications', roles: ['admin'], icon: Mail },
  { id: 'campaigns', label: 'Campaigns & Templates', group: 'Communications', roles: ['admin'], icon: MailCheck },
  { id: 'users', label: 'Members & Users', group: 'Access & Governance', roles: ['admin'], icon: UserCheck },
  { id: 'media', label: 'Media Library', group: 'Access & Governance', roles: ['admin'], icon: ImageIcon },
  { id: 'settings', label: 'Site Settings', group: 'Access & Governance', roles: ['admin'], icon: Settings },
  { id: 'logs', label: 'Activity Logs', group: 'Access & Governance', roles: ['admin'], icon: Activity },
];

const COLLECTION_SECTIONS = new Set<CollectionModuleKey>([
  'pages',
  'team',
  'programmes',
  'partners',
  'articles',
  'courses',
  'opportunities',
  'resources',
  'testimonials',
  'events',
]);

export function AdminPage() {
  const { t, localizedPath } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  usePageSeo(t.meta.adminTitle, t.nav.admin);

  const {
    configured,
    user,
    profile,
    roles,
    isCmsOwner,
    schemaReady,
    isPasswordRecovery,
    sessionExpiredNotice,
    clearPasswordRecovery,
    signOut,
  } = useAuth();

  const confirmationResult = detectEmailConfirmationResult(location.search, location.hash);
  const [verifiedBannerDismissed, setVerifiedBannerDismissed] = useState(false);

  // Auth form state
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot' | 'reset'>('signin');
  const [ownerFullName, setOwnerFullName] = useState('Mwalimu Hub Administrator');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginNotice, setLoginNotice] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);

  // Workspace UI state
  const [activeSection, setActiveSection] = useState<AdminSectionId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [moduleSearch, setModuleSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Real-DB Top Bar Notifications & Profile Popovers
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [unreadInboxCount, setUnreadInboxCount] = useState(0);
  const [pendingPaymentsCount, setPendingPaymentsCount] = useState(0);
  const [failedPaymentsCount, setFailedPaymentsCount] = useState(0);
  const [recentMessages, setRecentMessages] = useState<ContactMessageRow[]>([]);

  const searchRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isPasswordRecovery) {
      setAuthMode('reset');
    }
  }, [isPasswordRecovery]);

  const isFullAdmin = isCmsOwner;
  const allowedModules = useMemo(() => {
    if (!configured) return ADMIN_NAV_MODULES;
    if (!isCmsOwner) return [];
    return ADMIN_NAV_MODULES;
  }, [configured, isCmsOwner]);

  useEffect(() => {
    const requested = searchParams.get('section') as AdminSectionId | null;
    if (requested && allowedModules.some((m) => m.id === requested)) {
      setActiveSection(requested);
    }
  }, [searchParams, allowedModules]);

  useEffect(() => {
    if (allowedModules.length > 0 && !allowedModules.some((m) => m.id === activeSection)) {
      setActiveSection(allowedModules[0].id);
    }
  }, [allowedModules, activeSection]);

  const loadLiveAlerts = useCallback(async () => {
    if (!configured || !user || !schemaReady) return;
    try {
      const overview = await fetchAdminOverview();
      setUnreadInboxCount(overview.metrics.unreadMessages);
      setPendingPaymentsCount(overview.metrics.pendingPayments);
      setFailedPaymentsCount(overview.metrics.failedPayments);
      setRecentMessages(overview.recentMessages);
    } catch {
      // Non-fatal alert count refresh
    }
  }, [configured, user, schemaReady]);

  useEffect(() => {
    void loadLiveAlerts();
  }, [loadLiveAlerts, activeSection]);

  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchFocused(false);
        setNotificationsOpen(false);
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleSupabaseAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginNotice('');
    setNeedsVerification(false);
    setSigningIn(true);
    try {
      if (authMode === 'signin') {
        await signInWithSupabasePassword(loginEmail.trim().toLowerCase(), loginPassword);
      } else if (authMode === 'signup') {
        const cleanEmail = loginEmail.trim().toLowerCase();
        if (!isValidEmailAddress(cleanEmail)) {
          throw new Error('Please enter a valid email address.');
        }
        if (ownerPhone.trim() && !isValidKenyanOrIntlPhone(ownerPhone)) {
          throw new Error('Please enter a valid telephone number (e.g. +254 712 345 678).');
        }
        if (loginPassword.length < 8) {
          throw new Error('Password must be at least 8 characters long.');
        }
        if (loginPassword !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        const res = await signUpWithSupabasePassword({
          fullName: ownerFullName.trim() || undefined,
          email: cleanEmail,
          phone: ownerPhone.trim(),
          password: loginPassword,
          preferredLanguage: 'en',
          redirectTarget: 'admin',
        });
        if (res.alreadyExists) {
          try {
            await signInWithSupabasePassword(cleanEmail, loginPassword);
            return;
          } catch (existingErr) {
            const msg = existingErr instanceof Error ? existingErr.message : '';
            setAuthMode('signin');
            if (/email not confirmed/i.test(msg)) {
              setNeedsVerification(true);
              setLoginError(
                'An account with this email already exists and needs verification. Click Resend Verification Email below.',
              );
            } else {
              setLoginError(
                'An account with this email already exists. Please sign in with your existing password or use Forgot password.',
              );
            }
            return;
          }
        }
        if (!res.session) {
          setNeedsVerification(true);
          setLoginNotice(
            `Account created for ${cleanEmail}. Check your inbox to confirm your email address, then click the verification link to return here.`,
          );
        }
      } else if (authMode === 'forgot') {
        await sendSupabasePasswordResetEmail(loginEmail, 'en', 'admin');
        setLoginNotice(
          'If an administrator account exists for that email, a password reset link has been sent.',
        );
      } else if (authMode === 'reset') {
        if (loginPassword !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        await updateSupabasePassword(loginPassword);
        clearPasswordRecovery();
        setAuthMode('signin');
        setLoginNotice('Password updated. Continue to sign in.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to authenticate.';
      if (/email not confirmed/i.test(msg)) {
        setNeedsVerification(true);
      }
      setLoginError(formatAuthErrorMessage(msg, 'en'));
    } finally {
      setSigningIn(false);
    }
  };

  const handleResendAdminVerification = async () => {
    setLoginError('');
    setResendingVerification(true);
    try {
      await resendSupabaseVerificationEmail(loginEmail, 'en', 'admin');
      setLoginNotice('Verification email sent. Please check your inbox and spam folder.');
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Unable to resend verification email.';
      setLoginError(formatAuthErrorMessage(raw, 'en'));
    } finally {
      setResendingVerification(false);
    }
  };

  const handleAdminGoogleSignIn = async () => {
    setLoginError('');
    setLoginNotice('');
    setNeedsVerification(false);
    setGoogleSigningIn(true);
    try {
      await signInWithGoogle('en');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setLoginError(formatAuthErrorMessage(msg, 'en'));
    } finally {
      setGoogleSigningIn(false);
    }
  };

  const handleAdminSignOut = async () => {
    setProfileMenuOpen(false);
    await signOut();
    navigate(localizedPath('/'), { replace: true });
  };

  const selectSection = (id: string) => {
    const valid = allowedModules.find((m) => m.id === id);
    if (valid) {
      setActiveSection(valid.id);
      setFeedback(null);
      setMobileMenuOpen(false);
      setNotificationsOpen(false);
      setSearchFocused(false);
    }
  };

  const activeModuleMeta =
    allowedModules.find((m) => m.id === activeSection) ?? ADMIN_NAV_MODULES[0];

  const quickSearchMatches = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return [];
    return allowedModules.filter(
      (mod) =>
        mod.label.toLowerCase().includes(q) || mod.group.toLowerCase().includes(q),
    );
  }, [allowedModules, moduleSearch]);

  const totalAlertCount = unreadInboxCount + pendingPaymentsCount + failedPaymentsCount;
  const adminInitials = (profile?.fullName || user?.email || 'MH')
    .split(/\s+|@/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('');

  const unauthenticatedView = (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to={localizedPath('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B55] hover:text-[#2563EB]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Public Website</span>
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
          <div className="space-y-3 border-b border-slate-100 pb-4">
            <BrandMark />
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#102B55]">
                <Lock className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                <h1 className="font-display text-xl font-bold">
                  {authMode === 'signin'
                    ? 'Administrator Sign In'
                    : authMode === 'signup'
                      ? 'Owner Account Setup'
                      : authMode === 'forgot'
                        ? 'Reset Password'
                        : 'Set New Password'}
                </h1>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {authMode === 'signup'
                  ? `First-time owner account registration for ${OWNER_CMS_EMAIL}. Already registered? Switch to Sign In above.`
                  : `CMS access is locked exclusively to the verified owner account (${OWNER_CMS_EMAIL}).`}
              </p>
            </div>
          </div>

          {confirmationResult.confirmed && (
            <div role="status" className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg p-3 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="font-semibold">
                Email verified successfully. Sign in with {OWNER_CMS_EMAIL} below to open the CMS.
              </span>
            </div>
          )}

          {confirmationResult.errorMessage && (
            <div role="alert" className="text-xs bg-rose-50 border border-rose-200 text-rose-800 rounded-lg p-3">
              Email confirmation link error: {confirmationResult.errorMessage}
            </div>
          )}

          {sessionExpiredNotice && (
            <div role="status" className="text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-3">
              {sessionExpiredNotice}
            </div>
          )}

          {configured && authMode !== 'reset' && (
            <div className="space-y-3">
              <button
                type="button"
                disabled={googleSigningIn || signingIn}
                onClick={() => void handleAdminGoogleSignIn()}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-[#102B55] hover:bg-[#F4F7FB] hover:border-[#2563EB] transition-colors disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                <span>
                  {googleSigningIn ? 'Opening Google Sign-In...' : `Continue with Google (${OWNER_CMS_EMAIL})`}
                </span>
              </button>

              <div className="flex items-center gap-3 text-[11px] text-[#64748B]">
                <span className="h-px flex-1 bg-slate-200" />
                <span>or use email &amp; password</span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>

              <div
                role="tablist"
                aria-label="Administrator Authentication Mode"
                className="grid grid-cols-2 p-1 bg-[#F4F7FB] border border-slate-200 rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signin'}
                  onClick={() => {
                    setAuthMode('signin');
                    setLoginError('');
                    setLoginNotice('');
                    setNeedsVerification(false);
                  }}
                  className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    authMode === 'signin'
                      ? 'bg-white text-[#102B55] shadow-xs'
                      : 'text-[#64748B] hover:text-[#102B55]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signup'}
                  onClick={() => {
                    setAuthMode('signup');
                    setLoginError('');
                    setLoginNotice('');
                    setNeedsVerification(false);
                  }}
                  className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    authMode === 'signup'
                      ? 'bg-white text-[#102B55] shadow-xs'
                      : 'text-[#64748B] hover:text-[#102B55]'
                  }`}
                >
                  Owner Setup
                </button>
              </div>
            </div>
          )}

          {configured ? (
            <form onSubmit={handleSupabaseAuthSubmit} className="space-y-3.5">
              {authMode !== 'reset' && (
                <div>
                  <label htmlFor="admin-login-email" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Email Address *
                  </label>
                  <input
                    id="admin-login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={OWNER_CMS_EMAIL}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                  />
                  {loginEmail.trim().toLowerCase() === 'hartglobalfountation@gmail.com' && (
                    <div className="mt-1.5 text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2">
                      <span>Did you mean <strong>{OWNER_CMS_EMAIL}</strong>?</span>
                      <button
                        type="button"
                        onClick={() => setLoginEmail(OWNER_CMS_EMAIL)}
                        className="font-semibold text-[#2563EB] hover:underline shrink-0"
                      >
                        Use {OWNER_CMS_EMAIL}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {authMode === 'signup' && (
                <>
                  <div>
                    <label htmlFor="admin-owner-name" className="block text-xs font-semibold text-[#102B55] mb-1">
                      Full Name
                    </label>
                    <input
                      id="admin-owner-name"
                      type="text"
                      value={ownerFullName}
                      onChange={(e) => setOwnerFullName(e.target.value)}
                      className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-owner-phone" className="block text-xs font-semibold text-[#102B55] mb-1">
                      Telephone Number (Optional)
                    </label>
                    <input
                      id="admin-owner-phone"
                      type="tel"
                      value={ownerPhone}
                      onChange={(e) => setOwnerPhone(e.target.value)}
                      placeholder="+254 712 345 678"
                      className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </>
              )}

              {authMode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="admin-login-password" className="block text-xs font-semibold text-[#102B55]">
                      {authMode === 'reset' ? 'New Password *' : 'Password *'}
                    </label>
                    {authMode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('forgot');
                          setLoginError('');
                          setLoginNotice('');
                        }}
                        className="text-xs font-semibold text-[#2563EB] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="admin-login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full min-h-[42px] pl-3 pr-10 text-sm border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#64748B] hover:text-[#102B55]"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {(authMode === 'signup' || authMode === 'reset') && (
                <div>
                  <label htmlFor="admin-confirm-password" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Confirm Password *
                  </label>
                  <input
                    id="admin-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              {loginError && (
                <div role="alert" className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3 space-y-2">
                  <p>{loginError}</p>
                  {needsVerification && loginEmail.trim() && (
                    <button
                      type="button"
                      disabled={resendingVerification}
                      onClick={() => void handleResendAdminVerification()}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#102B55] underline"
                    >
                      <MailCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{resendingVerification ? 'Sending...' : 'Resend Verification Email'}</span>
                    </button>
                  )}
                </div>
              )}

              {loginNotice && (
                <div role="status" className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3 space-y-2">
                  <p>{loginNotice}</p>
                  {needsVerification && loginEmail.trim() && (
                    <button
                      type="button"
                      disabled={resendingVerification}
                      onClick={() => void handleResendAdminVerification()}
                      className="inline-flex items-center gap-1.5 font-semibold text-emerald-950 underline"
                    >
                      <MailCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{resendingVerification ? 'Sending...' : 'Resend Verification Email'}</span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={signingIn}
                  className="min-h-[44px] flex-1 px-5 py-2.5 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] transition-colors disabled:opacity-50"
                >
                  {signingIn
                    ? 'Verifying...'
                    : authMode === 'signin'
                      ? 'Sign In to Admin Workspace'
                      : authMode === 'signup'
                        ? 'Register Owner Account'
                        : authMode === 'forgot'
                          ? 'Send Recovery Link'
                          : 'Save New Password'}
                </button>
                {authMode === 'forgot' && (
                  <button
                    type="button"
                    onClick={() => setAuthMode('signin')}
                    className="min-h-[44px] px-4 py-2 text-xs font-semibold text-[#102B55] border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          ) : (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
              Firebase configuration (`firebase-applet-config.json`) is required to authenticate administrators.
            </p>
          )}
        </div>
      </div>
    </div>
  );

  const renderSidebarModules = (compact: boolean) => {
    const groups = Array.from(new Set(allowedModules.map((m) => m.group)));
    return (
      <nav aria-label="Administrative CMS Modules" className="space-y-5">
        {groups.map((group) => (
          <div key={group} className="space-y-1">
            {!compact && (
              <p className="px-3 text-[11px] font-semibold text-[#64748B] truncate">
                {group}
              </p>
            )}
            <div className="space-y-1">
              {allowedModules
                .filter((m) => m.group === group)
                .map((mod) => {
                  const Icon = mod.icon;
                  const active = activeSection === mod.id;
                  const showInboxBadge = mod.id === 'inbox' && unreadInboxCount > 0;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      title={compact ? mod.label : undefined}
                      onClick={() => selectSection(mod.id)}
                      className={`w-full min-h-[40px] flex items-center ${
                        compact ? 'justify-center px-2' : 'justify-between px-3'
                      } py-2 text-left text-xs font-semibold rounded-lg transition-colors ${
                        active
                          ? 'bg-[#102B55] text-white'
                          : 'text-[#172033] hover:bg-[#F4F7FB] hover:text-[#102B55]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {!compact && <span className="truncate">{mod.label}</span>}
                      </span>
                      {!compact && showInboxBadge && (
                        <span
                          className={`font-mono text-[11px] tabular-nums shrink-0 ${
                            active ? 'text-blue-200' : 'text-[#2563EB]'
                          }`}
                        >
                          {unreadInboxCount}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>
    );
  };

  return (
    <ProtectedAdminRoute unauthenticatedFallback={unauthenticatedView}>
      <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
        {/* Top Application Workspace Bar */}
        <header className="sticky top-0 z-40 h-16 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-3">
          {/* Left: Sidebar toggle + Brand + Breadcrumb */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open administrative navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-[#102B55] hover:bg-[#F4F7FB] shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-[#64748B] hover:text-[#102B55] hover:bg-[#F4F7FB] shrink-0"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <Link
              to={localizedPath('/')}
              className="shrink-0 hidden sm:inline-flex items-center"
              aria-label="Mwalimu Hub Kenya Home"
            >
              <BrandMark compact />
            </Link>

            <div className="hidden sm:block h-5 w-px bg-slate-200 shrink-0" aria-hidden="true" />

            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#64748B] truncate hidden md:block">
                Admin · {activeModuleMeta.group}
              </p>
              <h1 className="font-display text-sm sm:text-base font-bold text-[#102B55] truncate">
                {activeModuleMeta.label}
              </h1>
            </div>
          </div>

          {/* Right: Live Jump Search + Live Notifications + View Site + Profile Menu */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Live Module Jump Search */}
            <div ref={searchRef} className="relative hidden md:block w-52 lg:w-64">
              <Search
                className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={moduleSearch}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setModuleSearch(e.target.value);
                  setSearchFocused(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && quickSearchMatches.length > 0) {
                    e.preventDefault();
                    selectSection(quickSearchMatches[0].id);
                    setModuleSearch('');
                  }
                }}
                placeholder="Jump to module..."
                aria-label="Jump to CMS module"
                className="w-full h-9 pl-8 pr-3 text-xs bg-[#F4F7FB] border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
              />
              {searchFocused && quickSearchMatches.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50 max-h-64 overflow-y-auto">
                  {quickSearchMatches.map((match) => (
                    <button
                      key={match.id}
                      type="button"
                      onClick={() => {
                        selectSection(match.id);
                        setModuleSearch('');
                      }}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-[#F4F7FB] flex items-center justify-between gap-2"
                    >
                      <span className="font-semibold text-[#102B55] truncate">{match.label}</span>
                      <span className="text-[11px] text-[#64748B] shrink-0">{match.group}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeModuleMeta.publicPreviewPath && (
              <Link
                to={activeModuleMeta.publicPreviewPath}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden xl:inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#2563EB] bg-blue-50/70 border border-blue-200 rounded-lg hover:bg-blue-50 whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Preview Page</span>
              </Link>
            )}

            <Link
              to={localizedPath('/')}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#102B55] border border-slate-200 rounded-lg hover:bg-[#F4F7FB] whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
              <span>Public Site</span>
            </Link>

            {/* Real-DB Notifications Bell Popover */}
            <div ref={notificationsRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((prev) => !prev);
                  setProfileMenuOpen(false);
                }}
                aria-label={`Notifications (${totalAlertCount} items needing attention)`}
                aria-expanded={notificationsOpen}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-[#102B55] hover:bg-[#F4F7FB]"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {totalAlertCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {totalAlertCount > 99 ? '99+' : totalAlertCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] bg-white border border-slate-200 rounded-xl shadow-lg p-4 space-y-3 z-50">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <p className="font-display text-sm font-bold text-[#102B55]">Live Alerts</p>
                    <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                      {totalAlertCount} pending
                    </span>
                  </div>

                  {totalAlertCount === 0 && recentMessages.length === 0 ? (
                    <p className="text-xs text-[#64748B] py-2">
                      No unread contact enquiries or pending payment alerts at this moment.
                    </p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {unreadInboxCount > 0 && (
                        <button
                          type="button"
                          onClick={() => selectSection('inbox')}
                          className="w-full text-left p-2.5 bg-[#F4F7FB] border border-slate-200 rounded-lg hover:border-[#2563EB] flex items-center justify-between"
                        >
                          <span className="font-semibold text-[#102B55]">Unread Contact Enquiries</span>
                          <span className="font-mono font-bold text-[#2563EB] tabular-nums">
                            {unreadInboxCount}
                          </span>
                        </button>
                      )}
                      {(pendingPaymentsCount > 0 || failedPaymentsCount > 0) && (
                        <button
                          type="button"
                          onClick={() => selectSection('payments')}
                          className="w-full text-left p-2.5 bg-[#F4F7FB] border border-slate-200 rounded-lg hover:border-[#2563EB] flex items-center justify-between"
                        >
                          <span className="font-semibold text-[#102B55]">
                            Payments Awaiting Check / Failed
                          </span>
                          <span className="font-mono font-bold text-amber-700 tabular-nums">
                            {pendingPaymentsCount + failedPaymentsCount}
                          </span>
                        </button>
                      )}
                      {recentMessages.slice(0, 3).map((msg) => (
                        <button
                          key={msg.id}
                          type="button"
                          onClick={() => selectSection('inbox')}
                          className="w-full text-left py-2 border-t border-slate-100 hover:text-[#2563EB]"
                        >
                          <p className="font-semibold text-[#102B55] truncate">{msg.subject}</p>
                          <p className="text-[11px] text-[#64748B] truncate">
                            {msg.name} · {msg.status}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Admin Profile & Logout Menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setNotificationsOpen(false);
                }}
                aria-expanded={profileMenuOpen}
                className="h-9 inline-flex items-center gap-2 pl-1.5 pr-2.5 border border-slate-200 rounded-lg hover:bg-[#F4F7FB]"
              >
                <span className="w-6 h-6 rounded-md bg-[#102B55] text-white font-display text-[11px] font-bold flex items-center justify-center shrink-0">
                  {adminInitials || 'MH'}
                </span>
                <span className="hidden lg:inline text-xs font-semibold text-[#102B55] max-w-[140px] truncate">
                  {profile?.fullName || user?.email}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg p-3 space-y-2 z-50 text-xs">
                  <div className="px-2 py-1.5 border-b border-slate-100 space-y-0.5">
                    <p className="font-semibold text-[#102B55] truncate">
                      {profile?.fullName || 'Verified Staff'}
                    </p>
                    <p className="text-[#64748B] truncate">{user?.email}</p>
                    <p className="text-[11px] font-semibold text-[#2563EB] capitalize">
                      Role: {roles.join(' · ') || 'staff'}
                    </p>
                  </div>
                  <Link
                    to={localizedPath('/dashboard')}
                    onClick={() => setProfileMenuOpen(false)}
                    className="block w-full px-2.5 py-2 rounded-lg font-medium text-[#172033] hover:bg-[#F4F7FB] hover:text-[#102B55]"
                  >
                    Member Dashboard
                  </Link>
                  <Link
                    to={localizedPath('/')}
                    onClick={() => setProfileMenuOpen(false)}
                    className="block w-full px-2.5 py-2 rounded-lg font-medium text-[#172033] hover:bg-[#F4F7FB] hover:text-[#102B55]"
                  >
                    Public Website
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleAdminSignOut()}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Slide-Over Sidebar */}
        {mobileMenuOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Administrative Navigation"
            className="fixed inset-0 z-50 lg:hidden flex"
          >
            <div
              className="fixed inset-0 bg-[#0A1B36]/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full overflow-y-auto p-5 space-y-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <BrandMark compact />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close administrative menu"
                  className="p-1.5 text-[#64748B] hover:text-[#102B55]"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              {renderSidebarModules(false)}
            </div>
          </div>
        )}

        {/* Desktop Sidebar + Fluid Content Canvas */}
        <div className="flex-1 flex min-w-0">
          <aside
            className={`hidden lg:flex flex-col shrink-0 bg-white border-r border-slate-200 transition-all duration-150 ${
              sidebarCollapsed ? 'w-[72px] p-2.5' : 'w-64 p-4'
            }`}
          >
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
              {renderSidebarModules(sidebarCollapsed)}
            </div>
          </aside>

          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto space-y-5">
            {confirmationResult.confirmed && !verifiedBannerDismissed && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-900"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span className="font-semibold">
                    Email verified successfully. Welcome to the Mwalimu Hub Kenya Owner CMS ({user?.email}).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setVerifiedBannerDismissed(true)}
                  aria-label="Dismiss verification confirmation"
                  className="text-emerald-800 hover:text-emerald-950 p-1"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <AdminFeedback feedback={feedback} onDismiss={() => setFeedback(null)} />

            {activeSection === 'overview' && (
              <AdminOverview
                onNavigateSection={selectSection}
                onError={(msg) => setFeedback({ type: 'error', message: msg })}
              />
            )}

            {activeSection === 'about' && <AboutUsEditor onFeedback={setFeedback} />}

            {activeSection === 'mission' && <MissionVisionEditor onFeedback={setFeedback} />}

            {activeSection === 'settings' && <SiteSettingsEditor onFeedback={setFeedback} />}

            {COLLECTION_SECTIONS.has(activeSection as CollectionModuleKey) && (
              <AdminCollectionManager
                moduleKey={activeSection as CollectionModuleKey}
                canDelete={isFullAdmin}
                onFeedback={setFeedback}
              />
            )}

            {activeSection === 'ticketing' && (
              <AdminEventTicketingDesk canDelete={isFullAdmin} onFeedback={setFeedback} />
            )}

            {activeSection === 'coupons' && (
              <AdminCouponsManager onFeedback={setFeedback} />
            )}

            {activeSection === 'checkin' && (
              <QrCheckInManager
                initialEventId={searchParams.get('event') ?? undefined}
                onFeedback={setFeedback}
              />
            )}

            {activeSection === 'payments' && <PaymentsManager onFeedback={setFeedback} />}

            {activeSection === 'users' && <MembersUsersManager onFeedback={setFeedback} />}

            {activeSection === 'media' && (
              <MediaLibraryManager canDelete={isFullAdmin} onFeedback={setFeedback} />
            )}

            {activeSection === 'inbox' && <ContactInboxManager onFeedback={setFeedback} />}

            {activeSection === 'newsletter' && (
              <NewsletterSubscribersManager onFeedback={setFeedback} />
            )}

            {activeSection === 'campaigns' && (
              <NewsletterCampaignsManager isAdmin={isFullAdmin} onFeedback={setFeedback} />
            )}

            {activeSection === 'logs' && <ActivityLogsViewer onFeedback={setFeedback} />}
          </main>
        </div>
      </div>
    </ProtectedAdminRoute>
  );
}
