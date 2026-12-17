import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import {
  formatAuthErrorMessage,
  isValidEmailAddress,
  isValidKenyanOrIntlPhone,
  resendSupabaseVerificationEmail,
  sendSupabasePasswordResetEmail,
  signInWithGoogle,
  signInWithSupabasePassword,
  signUpWithSupabasePassword,
  updateSupabasePassword,
} from '../../lib/supabase/auth.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

export type AuthFormMode = 'signin' | 'signup' | 'forgot' | 'reset';

interface MemberAuthFormProps {
  initialMode?: AuthFormMode;
  redirectNotice?: string;
  onAuthenticated?: () => void;
  onPasswordResetDone?: () => void;
}

export function MemberAuthForm({
  initialMode = 'signin',
  redirectNotice,
  onAuthenticated,
  onPasswordResetDone,
}: MemberAuthFormProps) {
  const { locale, t } = useLanguage();
  const isSw = locale === 'sw';

  const [mode, setMode] = useState<AuthFormMode>(initialMode);
  const [verifySent, setVerifySent] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [needsVerificationEmail, setNeedsVerificationEmail] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setVerifySent(false);
  }, [initialMode]);

  const switchMode = (next: AuthFormMode) => {
    setMode(next);
    setVerifySent(false);
    setErrorMsg('');
    setNoticeMsg('');
    setNeedsVerificationEmail(false);
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setNoticeMsg('');
    setNeedsVerificationEmail(false);
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const cleanEmail = email.trim().toLowerCase();
        if (!isValidEmailAddress(cleanEmail)) {
          throw new Error(
            isSw
              ? 'Tafadhali weka anwani sahihi ya barua pepe.'
              : 'Please enter a valid email address.',
          );
        }
        await signInWithSupabasePassword(cleanEmail, password);
        onAuthenticated?.();
      } else if (mode === 'signup') {
        const cleanEmail = email.trim().toLowerCase();
        if (!isValidEmailAddress(cleanEmail)) {
          throw new Error(
            isSw
              ? 'Tafadhali weka anwani sahihi ya barua pepe.'
              : 'Please enter a valid email address.',
          );
        }
        if (phone.trim() && !isValidKenyanOrIntlPhone(phone)) {
          throw new Error(
            isSw
              ? 'Tafadhali weka nambari sahihi ya simu (mfano +254 712 345 678).'
              : 'Please enter a valid telephone number (e.g. +254 712 345 678).',
          );
        }
        if (password.length < 8) {
          throw new Error(
            isSw
              ? 'Nenosiri lazima liwe na angalau herufi 8.'
              : 'Password must be at least 8 characters long.',
          );
        }
        if (password !== confirmPassword) {
          throw new Error(isSw ? 'Manenosiri hayafanani.' : 'Passwords do not match.');
        }

        const result = await signUpWithSupabasePassword({
          fullName: fullName.trim() || undefined,
          email: cleanEmail,
          phone: phone.trim(),
          password,
          preferredLanguage: locale,
        });

        if (result.alreadyExists) {
          try {
            await signInWithSupabasePassword(cleanEmail, password);
            onAuthenticated?.();
            return;
          } catch (existingErr) {
            const msg = existingErr instanceof Error ? existingErr.message : '';
            setMode('signin');
            if (/email not confirmed/i.test(msg)) {
              setNeedsVerificationEmail(true);
              setErrorMsg(
                isSw
                  ? 'Akaunti hii tayari ipo lakini barua pepe haijathibitishwa bado. Tuma tena kiungo cha uthibitisho hapa chini.'
                  : 'An account for this email already exists and still needs email verification. Click Resend verification email below.',
              );
            } else {
              setErrorMsg(
                isSw
                  ? 'Akaunti ya barua pepe hii tayari ipo. Tafadhali ingia kwa nenosiri lako lililopo au uweke upya nenosiri.'
                  : 'An account with this email already exists. Please sign in with your existing password or use Forgot password.',
              );
            }
            return;
          }
        }

        if (result.session) {
          onAuthenticated?.();
        } else {
          setVerifySent(true);
          setNeedsVerificationEmail(true);
        }
      } else if (mode === 'forgot') {
        await sendSupabasePasswordResetEmail(email, locale);
        setNoticeMsg(
          isSw
            ? 'Kiungo cha kuweka upya nenosiri kimetumwa kwa barua pepe yako iwapo akaunti ipo.'
            : 'If an account exists for that email, a password recovery link has been sent.',
        );
      } else if (mode === 'reset') {
        if (password !== confirmPassword) {
          throw new Error(isSw ? 'Manenosiri hayafanani.' : 'New passwords do not match.');
        }
        await updateSupabasePassword(password);
        setNoticeMsg(
          isSw
            ? 'Nenosiri lako limebadilishwa kikamilifu.'
            : 'Your password has been updated successfully.',
        );
        onPasswordResetDone?.();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete authentication.';
      if (/email not confirmed/i.test(msg)) {
        setNeedsVerificationEmail(true);
      }
      setErrorMsg(formatAuthErrorMessage(msg, locale));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setErrorMsg('');
    setResending(true);
    try {
      await resendSupabaseVerificationEmail(email, locale);
      setNoticeMsg(
        isSw
          ? 'Barua pepe mpya ya uthibitisho imetumwa. Tafadhali kagua kikasha chako.'
          : 'A fresh verification email has been sent. Please check your inbox and spam folder.',
      );
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Unable to resend verification email.';
      setErrorMsg(formatAuthErrorMessage(raw, locale));
    } finally {
      setResending(false);
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg('');
    setNoticeMsg('');
    setNeedsVerificationEmail(false);
    setGoogleSubmitting(true);
    try {
      await signInWithGoogle(locale);
      onAuthenticated?.();
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setErrorMsg(formatAuthErrorMessage(raw, locale));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 max-w-xl">
      {mode !== 'reset' && (
        <div
          role="tablist"
          aria-label={isSw ? 'Njia za Akaunti' : 'Account Authentication Mode'}
          className="grid grid-cols-2 p-1 bg-[#F4F7FB] border border-slate-200 rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            onClick={() => switchMode('signin')}
            className={`min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'signin'
                ? 'bg-white text-[#102B55] shadow-xs'
                : 'text-[#64748B] hover:text-[#102B55]'
            }`}
          >
            {isSw ? 'Ingia' : 'Sign In'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => switchMode('signup')}
            className={`min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'signup'
                ? 'bg-white text-[#102B55] shadow-xs'
                : 'text-[#64748B] hover:text-[#102B55]'
            }`}
          >
            {isSw ? 'Unda Akaunti' : 'Create Account'}
          </button>
        </div>
      )}

      {redirectNotice && (
        <div
          role="status"
          className="bg-[#F4F7FB] border border-slate-200 rounded-xl p-3.5 text-xs font-medium text-[#102B55]"
        >
          {redirectNotice}
        </div>
      )}

      <div className="flex items-center gap-2.5 text-[#102B55]">
        {mode === 'forgot' || mode === 'reset' ? (
          <KeyRound className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
        ) : (
          <ShieldCheck className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
        )}
        <h2 className="font-display text-xl font-bold">
          {mode === 'signin'
            ? isSw
              ? 'Ingia kwenye Akaunti Yako'
              : 'Member Sign In'
            : mode === 'signup'
              ? verifySent
                ? isSw
                  ? 'Thibitisha Barua Pepe Yako'
                  : 'Check Your Inbox to Confirm'
                : isSw
                  ? 'Unda Akaunti ya Mwanachama'
                  : 'Create Member Account'
              : mode === 'forgot'
                ? isSw
                  ? 'Rejesha Nenosiri'
                  : 'Password Recovery'
                : isSw
                  ? 'Weka Nenosiri Jipya'
                  : 'Set New Password'}
        </h2>
      </div>

      {(mode === 'signin' || (mode === 'signup' && !verifySent)) && (
        <div className="space-y-3">
          <button
            type="button"
            disabled={googleSubmitting || submitting}
            onClick={() => void handleGoogleAuth()}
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
              {googleSubmitting
                ? isSw
                  ? 'Inafungua Google...'
                  : 'Connecting with Google...'
                : isSw
                  ? 'Endelea na Akaunti ya Google'
                  : 'Continue with Google'}
            </span>
          </button>

          <div className="flex items-center gap-3 text-[11px] text-[#64748B]">
            <span className="h-px flex-1 bg-slate-200" />
            <span>{isSw ? 'au tumia barua pepe na nenosiri' : 'or continue with email'}</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>
        </div>
      )}

      {mode === 'signup' && verifySent ? (
        <div className="space-y-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-bold text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                {isSw ? 'Akaunti imeundwa kikamilifu!' : 'Account created successfully!'}
              </span>
            </div>
            <p className="leading-relaxed">
              {isSw
                ? `Tumetuma kiungo cha uthibitisho kwa ${email}. Bofya kiungo hicho katika barua pepe yako, kisha uingie kwenda moja kwa moja kwenye dashibodi yako.`
                : `We sent a confirmation link to ${email}. Click the link in your inbox, then sign in to open your dashboard.`}
            </p>
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3">
              {errorMsg}
            </p>
          )}
          {noticeMsg && (
            <p role="status" className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              {noticeMsg}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="min-h-[44px] px-5 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors"
            >
              {isSw ? 'Endelea Kuingia' : 'Go to Sign In'}
            </button>
            <button
              type="button"
              disabled={resending}
              onClick={() => void handleResendVerification()}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 border border-slate-300 text-xs font-semibold text-[#102B55] rounded-lg hover:bg-[#F4F7FB] disabled:opacity-50"
            >
              <MailCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {resending
                  ? isSw
                    ? 'Inatuma...'
                    : 'Sending...'
                  : isSw
                    ? 'Tuma tena kiungo'
                    : 'Resend verification email'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode !== 'reset' && (
            <div>
              <label htmlFor="member-email" className="block text-xs font-semibold text-[#102B55] mb-1.5">
                {t.forms.contactEmail} *
              </label>
              <input
                id="member-email"
                type="email"
                required
                autoComplete="email"
                placeholder="educator@institution.ac.ke"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          )}

          {mode === 'signup' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="member-fullname" className="block text-xs font-semibold text-[#102B55] mb-1.5">
                  {t.forms.contactName}
                </label>
                <input
                  id="member-fullname"
                  type="text"
                  autoComplete="name"
                  placeholder={isSw ? 'mfano Amina Wanjiku' : 'e.g. Amina Wanjiku'}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label htmlFor="member-phone" className="block text-xs font-semibold text-[#102B55] mb-1.5">
                  {t.forms.contactPhone}
                </label>
                <input
                  id="member-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+254 712 345 678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="member-password" className="block text-xs font-semibold text-[#102B55]">
                  {mode === 'reset'
                    ? isSw
                      ? 'Nenosiri Jipya *'
                      : 'New password *'
                    : isSw
                      ? 'Nenosiri *'
                      : 'Password *'}
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    {isSw ? 'Umesahau nenosiri?' : 'Forgot password?'}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="member-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  placeholder={isSw ? 'Angalau herufi 8' : 'Minimum 8 characters'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] pl-3.5 pr-11 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#64748B] hover:text-[#102B55]"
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

          {(mode === 'signup' || mode === 'reset') && (
            <div>
              <label htmlFor="member-password-confirm" className="block text-xs font-semibold text-[#102B55] mb-1.5">
                {isSw ? 'Thibitisha Nenosiri *' : 'Confirm password *'}
              </label>
              <input
                id="member-password-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder={isSw ? 'Andika tena nenosiri' : 'Re-enter password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3.5 space-y-2"
            >
              <p>{errorMsg}</p>
              {needsVerificationEmail && email.trim() && (
                <button
                  type="button"
                  disabled={resending}
                  onClick={() => void handleResendVerification()}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#102B55] underline hover:text-[#2563EB] disabled:opacity-50"
                >
                  <MailCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {resending
                      ? isSw
                        ? 'Inatuma...'
                        : 'Sending...'
                      : isSw
                        ? 'Tuma tena barua pepe ya uthibitisho'
                        : 'Resend verification email'}
                  </span>
                </button>
              )}
            </div>
          )}

          {noticeMsg && (
            <div
              role="status"
              className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 space-y-2"
            >
              <p>{noticeMsg}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-6 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {submitting
                ? isSw
                  ? 'Inaendelea...'
                  : 'Working...'
                : mode === 'signin'
                  ? isSw
                    ? 'Ingia kwenye Dashibodi'
                    : 'Sign In to Dashboard'
                  : mode === 'signup'
                    ? isSw
                      ? 'Unda Akaunti'
                      : 'Create Account'
                    : mode === 'forgot'
                      ? isSw
                        ? 'Tuma Kiungo cha Urejeshaji'
                        : 'Send Recovery Link'
                      : isSw
                        ? 'Hifadhi Nenosiri Jipya'
                        : 'Update Password'}
            </button>

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="min-h-[44px] px-4 py-2.5 text-xs font-semibold text-[#102B55] border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
              >
                {isSw ? 'Rudi Kuingia' : 'Back to Sign In'}
              </button>
            )}
          </div>

          {mode === 'signin' && (
            <p className="text-xs text-[#64748B] pt-2 border-t border-slate-100">
              {isSw ? 'Huna akaunti bado?' : "Don't have an account yet?"}{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="font-semibold text-[#2563EB] hover:underline"
              >
                {isSw ? 'Unda akaunti ya mwanachama' : 'Create a member account'}
              </button>
            </p>
          )}

          {mode === 'signup' && (
            <p className="text-xs text-[#64748B] pt-2 border-t border-slate-100">
              {isSw ? 'Tayari una akaunti?' : 'Already have a member account?'}{' '}
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="font-semibold text-[#2563EB] hover:underline"
              >
                {isSw ? 'Ingia hapa' : 'Sign in here'}
              </button>
            </p>
          )}
        </form>
      )}
    </div>
  );
}
