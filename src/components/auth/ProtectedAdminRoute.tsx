import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { INITIAL_OWNER_EMAIL, useAuth } from '../../context/AuthContext.tsx';
import {
  formatAuthErrorMessage,
  isAdminRole,
  resendSupabaseVerificationEmail,
} from '../../lib/supabase/auth.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { BrandMark } from '../BrandMark.tsx';
import { SkeletonCard } from '../ui/index.ts';

interface ProtectedAdminRouteProps {
  children: ReactNode;
  unauthenticatedFallback: ReactNode;
}

export function ProtectedAdminRoute({
  children,
  unauthenticatedFallback,
}: ProtectedAdminRouteProps) {
  const {
    loading,
    user,
    roles,
    configured,
    ownerBootstrapError,
    refreshAuthAndSchema,
    signOut,
  } = useAuth();
  const { localizedPath } = useLanguage();

  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [retryingActivation, setRetryingActivation] = useState(false);
  const [resendingVerify, setResendingVerify] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4">
          <SkeletonCard heightClass="h-48" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <>{unauthenticatedFallback}</>;
  }

  const isInitialOwner =
    user.email?.trim().toLowerCase() === INITIAL_OWNER_EMAIL;
  const hasExclusiveOwnerAccess =
    isInitialOwner && Boolean(user.email_confirmed_at) && isAdminRole(roles);

  if (configured && !hasExclusiveOwnerAccess) {
    const ownerNeedsEmailConfirm = isInitialOwner && !user.email_confirmed_at;

    const handleSwitchToAdminSignIn = async () => {
      setSwitchingAccount(true);
      try {
        await signOut();
      } finally {
        setSwitchingAccount(false);
      }
    };

    const handleResendOwnerVerification = async () => {
      if (!user.email) return;
      setResendingVerify(true);
      setActionMessage(null);
      try {
        await resendSupabaseVerificationEmail(user.email, 'en', 'admin');
        setActionMessage({
          type: 'ok',
          text: `Verification email sent to ${user.email}. Click the link in your inbox, then click "Re-check Admin Access".`,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to send verification email.';
        setActionMessage({ type: 'err', text: formatAuthErrorMessage(msg, 'en') });
      } finally {
        setResendingVerify(false);
      }
    };

    const handleRetryActivation = async () => {
      setRetryingActivation(true);
      setActionMessage(null);
      try {
        await refreshAuthAndSchema();
      } finally {
        setRetryingActivation(false);
      }
    };

    return (
      <div className="min-h-screen bg-[#F4F7FB] flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
          <BrandMark compact />
          <div className="flex items-start gap-3 text-rose-800 border-t border-slate-100 pt-4">
            <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
            <div className="space-y-1.5">
              <h1 className="font-display text-xl font-bold text-[#102B55]">
                {ownerNeedsEmailConfirm
                  ? 'Confirm Owner Email to Activate CMS'
                  : isInitialOwner
                    ? 'Verifying Owner Administrator Access'
                    : 'CMS Restricted to Owner Account'}
              </h1>
              {ownerNeedsEmailConfirm ? (
                <p className="text-sm text-[#64748B] leading-relaxed">
                  Signed in as <strong className="text-[#102B55]">{user.email}</strong>. Confirm your email address or sign in with Google for <strong className="text-[#102B55]">{INITIAL_OWNER_EMAIL}</strong> to activate owner CMS access automatically.
                </p>
              ) : isInitialOwner ? (
                <p className="text-sm text-[#64748B] leading-relaxed">
                  Signed in as <strong className="text-[#102B55]">{user.email}</strong>. Cloud Firestore is active, and owner permissions are syncing
                  {ownerBootstrapError ? ` (${ownerBootstrapError}).` : '.'} Click Re-check Admin Access below.
                </p>
              ) : (
                <p className="text-sm text-[#64748B] leading-relaxed">
                  Signed in as <strong className="text-[#102B55]">{user.email}</strong>. Mwalimu Hub Kenya administration is restricted exclusively to the verified owner account (
                  <strong className="text-[#102B55]">{INITIAL_OWNER_EMAIL}</strong>). Sign out below to switch to the owner account, or return to your Member Dashboard.
                </p>
              )}
            </div>
          </div>

          {actionMessage && (
            <p
              role={actionMessage.type === 'err' ? 'alert' : 'status'}
              className={`text-xs rounded-lg p-3 border ${
                actionMessage.type === 'err'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              {actionMessage.text}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {ownerNeedsEmailConfirm && (
              <button
                type="button"
                disabled={resendingVerify}
                onClick={() => void handleResendOwnerVerification()}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] disabled:opacity-50"
              >
                <MailCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{resendingVerify ? 'Sending...' : 'Resend Verification Email'}</span>
              </button>
            )}

            {isInitialOwner ? (
              <button
                type="button"
                disabled={retryingActivation}
                onClick={() => void handleRetryActivation()}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{retryingActivation ? 'Checking...' : 'Re-check Admin Access'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={switchingAccount}
                onClick={() => void handleSwitchToAdminSignIn()}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {switchingAccount
                    ? 'Signing Out...'
                    : 'Sign Out & Sign In as Administrator'}
                </span>
              </button>
            )}

            {!isInitialOwner && (
              <Link
                to={localizedPath('/dashboard')}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8]"
              >
                <span>Open My Dashboard</span>
              </Link>
            )}
            <Link
              to={localizedPath('/')}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 text-xs font-semibold text-[#102B55] rounded-lg hover:bg-[#F4F7FB]"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Public Website</span>
            </Link>
            {isInitialOwner && (
              <button
                type="button"
                disabled={switchingAccount}
                onClick={() => void handleSwitchToAdminSignIn()}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 text-xs font-semibold text-[#64748B] rounded-lg hover:text-[#102B55] hover:bg-[#F4F7FB]"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
