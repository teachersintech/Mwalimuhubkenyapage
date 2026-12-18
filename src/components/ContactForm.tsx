import { useState, type FormEvent } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { submitContactMessage } from '../lib/public-data.ts';
import { trackEvent } from '../lib/analytics.ts';
import { BLUEPRINT_LIMITS } from '../types/database.ts';

export function ContactForm() {
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (honeypot.trim().length > 0) {
      return;
    }

    if (
      name.trim().length < 2 ||
      !BLUEPRINT_LIMITS.emailPattern.test(email.trim()) ||
      subject.trim().length < 2 ||
      message.trim().length < BLUEPRINT_LIMITS.messageMin
    ) {
      setStatus('error');
      setErrorMsg(t.forms.validationError);
      return;
    }

    setStatus('submitting');
    setErrorMsg('');
    try {
      await submitContactMessage({ name, email, phone, subject, message });
      trackEvent('contact_click', { source: 'contact_form' });
      setStatus('success');
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch {
      setStatus('error');
      setErrorMsg(t.forms.validationError);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Anti-spam honeypot field */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website-trap">Website</label>
        <input
          id="contact-website-trap"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-semibold text-[#102B55] mb-1.5">
            {t.forms.contactName} *
          </label>
          <input
            id="contact-name"
            type="text"
            required
            maxLength={BLUEPRINT_LIMITS.nameMax}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-xs font-semibold text-[#102B55] mb-1.5">
            {t.forms.contactEmail} *
          </label>
          <input
            id="contact-email"
            type="email"
            required
            maxLength={BLUEPRINT_LIMITS.emailMax}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#102B55] mb-1.5">
            {t.forms.contactPhone}
          </label>
          <input
            id="contact-phone"
            type="tel"
            maxLength={BLUEPRINT_LIMITS.phoneMax}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#102B55] mb-1.5">
            {t.forms.contactSubject} *
          </label>
          <input
            id="contact-subject"
            type="text"
            required
            maxLength={BLUEPRINT_LIMITS.subjectMax}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-semibold text-[#102B55] mb-1.5">
          {t.forms.contactMessage} *
        </label>
        <textarea
          id="contact-message"
          rows={4}
          required
          maxLength={BLUEPRINT_LIMITS.messageMax}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
        />
      </div>

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="min-h-[44px] px-6 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
      >
        {status === 'submitting' ? t.forms.contactSubmitting : t.forms.contactSubmit}
      </button>

      {status === 'success' && (
        <div
          role="status"
          className="flex items-start gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t.forms.contactSuccess}</span>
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
