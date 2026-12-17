import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  detectEmailConfirmationResult,
  isCmsOwnerEmail,
  resolvePostLoginDestination,
  sanitizeInternalRedirect,
} from '../lib/supabase/auth.ts';
import {
  MemberAuthForm,
  type AuthFormMode,
} from '../components/auth/MemberAuthForm.tsx';
import {
  MemberDashboard,
  type MemberDashboardSection,
} from '../components/account/MemberDashboard.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { PageContainer, SkeletonCard } from '../components/ui/index.ts';

import type { SiteSettingsPublic } from '../types/database.ts';

export function AccountPage({ settings }: { settings?: SiteSettingsPublic }) {
  const { locale, t, localizedPath } = useLanguage();
  const isSw = locale === 'sw';
  const navigate = useNavigate();
  const location = useLocation();
  const { section } = useParams<{ section?: string }>();
  const [searchParams] = useSearchParams();
  const [verificationAcknowledged, setVerificationAcknowledged] = useState(false);

  const {
    configured: supabaseActive,
    loading: authLoading,
    user,
    roles,
    isPasswordRecovery,
    sessionExpiredNotice,
    clearPasswordRecovery,
  } = useAuth();

  usePageSeo(
    user
      ? isSw
        ? 'Dashibodi ya Mwanachama – Mwalimu Hub Kenya'
        : 'Dashboard – Mwalimu Hub Kenya'
      : t.meta.accountTitle,
    t.nav.account,
  );

  const rawRedirect = searchParams.get('redirect');
  const safeRedirect = rawRedirect
    ? sanitizeInternalRedirect(rawRedirect, localizedPath('/dashboard'))
    : null;

  const confirmationResult = detectEmailConfirmationResult(location.search, location.hash);
  const showingConfirmationScreen =
    confirmationResult.confirmed && !verificationAcknowledged;

  const modeParam = searchParams.get('mode');
  const resetRequested = isPasswordRecovery || modeParam === 'reset-password';

  let initialAuthMode: AuthFormMode = 'signin';
  if (resetRequested) {
    initialAuthMode = 'reset';
  } else if (modeParam === 'signup') {
    initialAuthMode = 'signup';
  } else if (modeParam === 'forgot') {
    initialAuthMode = 'forgot';
  }

  const isOnDashboardRoute = location.pathname.includes('/dashboard');
  const ownerSignedIn = Boolean(user && isCmsOwnerEmail(user.email));

  const resolvedDestination = user
    ? resolvePostLoginDestination({
        roles,
        email: user.email,
        rawRedirect,
        locale,
      })
    : localizedPath('/dashboard');

  // Strict two-state routing once session resolves: Owner Admin -> /admin, Member -> /:locale/dashboard
  useEffect(() => {
    if (authLoading || !user || resetRequested || showingConfirmationScreen) return;

    const destination = resolvePostLoginDestination({
      roles,
      email: user.email,
      rawRedirect,
      locale,
    });

    if (safeRedirect) {
      if (destination !== `${location.pathname}${location.search}`) {
        navigate(destination, { replace: true });
      }
      return;
    }

    if (ownerSignedIn) {
      navigate('/admin', { replace: true });
      return;
    }

    if (!isOnDashboardRoute) {
      navigate(localizedPath('/dashboard'), { replace: true });
    }
  }, [
    authLoading,
    user,
    roles,
    ownerSignedIn,
    resetRequested,
    showingConfirmationScreen,
    rawRedirect,
    safeRedirect,
    locale,
    isOnDashboardRoute,
    location.pathname,
    location.search,
    navigate,
    localizedPath,
  ]);

  const redirectNotice = safeRedirect
    ? isSw
      ? 'Ingia au unda akaunti yako ili kuendelea moja kwa moja.'
      : 'Sign in or create an account to continue directly.'
    : sessionExpiredNotice ?? undefined;

  if (!authLoading && supabaseActive && !resetRequested && user && !ownerSignedIn && !showingConfirmationScreen) {
    return (
      <MemberDashboard
        initialSection={(section as MemberDashboardSection | undefined) ?? 'overview'}
        settings={settings}
      />
    );
  }

  return (
    <PageContainer maxWidth="4xl" className="space-y-6 sm:space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          {t.brandName}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
          {t.nav.account}
        </h1>
        <p className="text-sm sm:text-base text-[#64748B]">
          {isSw
            ? 'Ingia au unda akaunti kwa barua pepe na nenosiri ili kufikia dashibodi yako moja kwa moja.'
            : 'Sign in or create an account with your email and password to open your dashboard directly.'}
        </p>
      </header>

      {confirmationResult.errorMessage && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-rose-900"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">
              {isSw
                ? 'Kiungo cha uthibitisho wa barua pepe hakikuweza kukamilika'
                : 'Email confirmation link could not be completed'}
            </p>
            <p className="text-rose-800">{confirmationResult.errorMessage}</p>
          </div>
        </div>
      )}

      {authLoading ? (
        <SkeletonCard heightClass="h-64" />
      ) : !supabaseActive ? (
        <div className="bg-white border border-amber-200 rounded-2xl p-6 text-sm text-amber-900">
          Firebase configuration (`firebase-applet-config.json`) is required for authentication.
        </div>
      ) : confirmationResult.confirmed && user && !resetRequested && showingConfirmationScreen ? (
        <div
          role="status"
          className="bg-white border border-emerald-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#102B55]">
                {isSw ? 'Barua pepe imethibitishwa kikamilifu' : 'Email verified successfully'}
              </h2>
              <p className="text-sm text-[#64748B] leading-relaxed">
                {isSw
                  ? `Akaunti yako (${user.email}) imethibitishwa na sasa iko tayari kutumika.`
                  : `Your email address (${user.email}) has been verified and your account is now active.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setVerificationAcknowledged(true);
                navigate(resolvedDestination, { replace: true });
              }}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] transition-colors"
            >
              <span>
                {resolvedDestination === '/admin'
                  ? 'Continue to Owner CMS'
                  : isSw
                    ? 'Endelea kwenye Dashibodi'
                    : 'Continue to Member Dashboard'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : resetRequested ? (
        <MemberAuthForm
          initialMode="reset"
          onPasswordResetDone={() => {
            clearPasswordRecovery();
            const dest = resolvePostLoginDestination({
              roles,
              email: user?.email,
              rawRedirect: null,
              locale,
            });
            navigate(dest, { replace: true });
          }}
        />
      ) : (
        <div className="space-y-4">
          {confirmationResult.confirmed && !user && (
            <div
              role="status"
              className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-emerald-900"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="font-semibold">
                {isSw
                  ? 'Barua pepe imethibitishwa kikamilifu. Tafadhali ingia hapa chini kwa nenosiri lako.'
                  : 'Email verified successfully. Please sign in below with your password.'}
              </p>
            </div>
          )}
          <MemberAuthForm
            initialMode={initialAuthMode}
            redirectNotice={redirectNotice}
          />
        </div>
      )}
    </PageContainer>
  );
}
