import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { subscribeNewsletter } from '../lib/public-data.ts';
import { trackEvent } from '../lib/analytics.ts';
import { BLUEPRINT_LIMITS } from '../types/database.ts';

interface NewsletterFormProps {
  compact?: boolean;
}

export function NewsletterForm({ compact = false }: NewsletterFormProps) {
  const { locale, t, localizedPath } = useLanguage();
  const isSw = locale === 'sw';
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!consent || !BLUEPRINT_LIMITS.emailPattern.test(cleaned)) {
      setStatus('error');
      setErrorMsg(t.forms.validationError);
      return;
    }

    setStatus('submitting');
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const result = await subscribeNewsletter(
        cleaned,
        locale,
        consent,
        compact ? 'footer-form' : 'website-form',
      );
      setStatus('success');
      trackEvent('newsletter_subscribe', { source: compact ? 'footer' : 'page' });
      if (result.emailDelivered) {
        setSuccessMsg(
          isSw
            ? 'Usajili wako umethibitishwa na barua pepe ya makaribisho imetumwa kwenye kikasha chako.'
            : 'You are subscribed! A confirmation email has been delivered to your inbox.',
        );
      } else {
        setSuccessMsg(t.forms.newsletterSuccess);
      }
      setEmail('');
      setConsent(false);
    } catch {
      setStatus('error');
      setErrorMsg(t.forms.validationError);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <div className={compact ? 'flex flex-col gap-2.5' : 'flex flex-col sm:flex-row gap-3'}>
        <div className="flex-1 min-w-0">
          <label
            htmlFor={compact ? 'newsletter-email-footer' : 'newsletter-email-main'}
            className="sr-only"
          >
            {t.forms.newsletterEmailLabel}
          </label>
          <input
            id={compact ? 'newsletter-email-footer' : 'newsletter-email-main'}
            type="email"
            required
            maxLength={BLUEPRINT_LIMITS.emailMax}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.forms.newsletterEmailPlaceholder}
            className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white text-[#172033] border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <button
          type="submit"
          disabled={status === 'submitting'}
          className={`${compact ? 'w-full' : ''} min-h-[42px] px-5 py-2 bg-[#06B6D4] text-[#0A1B36] text-sm font-bold rounded-lg hover:bg-cyan-300 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
        >
          {status === 'submitting'
            ? t.forms.newsletterSubmitting
            : compact
              ? isSw
                ? 'Jiandikishe'
                : 'Subscribe'
              : t.forms.newsletterSubmit}
        </button>
      </div>

      <label className="flex items-start gap-2.5 text-xs text-[#64748B] cursor-pointer">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
        />
        <span className={compact ? 'text-slate-300 leading-relaxed' : 'text-[#64748B] leading-relaxed'}>
          {t.forms.newsletterConsent}{' '}
          <Link
            to={localizedPath('/legal/privacy')}
            className={compact ? 'text-sky-300 underline' : 'text-[#2563EB] underline'}
          >
            {t.footer.legalLinks.privacy}
          </Link>
        </span>
      </label>

      {status === 'success' && (
        <div
          role="status"
          className="flex items-start gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{successMsg || t.forms.newsletterSuccess}</span>
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="flex items-start gap-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}
    </form>
  );
}
