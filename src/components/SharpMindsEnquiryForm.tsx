import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { submitContactMessage } from '../lib/public-data.ts';
import { trackEvent } from '../lib/analytics.ts';
import { BLUEPRINT_LIMITS } from '../types/database.ts';
import {
  SHARP_MINDS_DEPARTMENTS,
  SHARP_MINDS_FLAGSHIP,
  SHARP_MINDS_PACKAGES,
} from '../data/sharpMindsCatalogue.ts';

interface SharpMindsEnquiryFormProps {
  selectedProgramme: string;
  onProgrammeChange: (value: string) => void;
}

const SPECIAL_OPTIONS = [
  { value: 'Learning Consultation', en: 'Book a Learning Consultation', sw: 'Weka Ushauri wa Kujifunza' },
  {
    value: 'Specialised Document Support (Reports, Proposals, Presentations)',
    en: 'Specialised Document Support (Reports, Proposals, Presentations)',
    sw: 'Msaada Maalum wa Nyaraka (Ripoti, Mapendekezo, Mawasilisho)',
  },
  {
    value: 'School-Based / Group Training Enquiry',
    en: 'School-Based / Institutional Training Enquiry',
    sw: 'Ombi la Mafunzo ya Shule au Taasisi',
  },
];

const ARRANGEMENT_OPTIONS = [
  { value: 'Google Meet — Small Group', en: 'Google Meet — Small Group', sw: 'Google Meet — Kikundi Kidogo' },
  { value: 'Google Meet — Individual (1-on-1)', en: 'Google Meet — Individual (1-on-1)', sw: 'Google Meet — Binafsi (1-kwa-1)' },
  { value: 'Online Document Support (Email / WhatsApp)', en: 'Online Document Support (Email / WhatsApp)', sw: 'Msaada wa Nyaraka Mtandaoni (Barua pepe / WhatsApp)' },
  { value: 'School / Institutional Training', en: 'School / Institutional Training', sw: 'Mafunzo ya Shule / Taasisi' },
  { value: 'Flexible — Discuss Availability', en: 'Flexible — Discuss Availability', sw: 'Inayobadilika — Jadili Upatikanaji' },
];

export function SharpMindsEnquiryForm({
  selectedProgramme,
  onProgrammeChange,
}: SharpMindsEnquiryFormProps) {
  const { locale } = useLanguage();
  const isSw = locale === 'sw';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [arrangement, setArrangement] = useState(ARRANGEMENT_OPTIONS[0].value);
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (selectedProgramme.includes('Document')) {
      setArrangement(ARRANGEMENT_OPTIONS[2].value);
    } else if (selectedProgramme.includes('School')) {
      setArrangement(ARRANGEMENT_OPTIONS[3].value);
    }
  }, [selectedProgramme]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (honeypot.trim().length > 0) return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setStatus('error');
      setErrorMsg(
        isSw ? 'Tafadhali weka jina lako kamili.' : 'Please enter your full name.',
      );
      return;
    }
    if (!BLUEPRINT_LIMITS.emailPattern.test(cleanEmail)) {
      setStatus('error');
      setErrorMsg(
        isSw ? 'Tafadhali weka barua pepe sahihi.' : 'Please enter a valid email address.',
      );
      return;
    }
    if (cleanPhone.length < 7) {
      setStatus('error');
      setErrorMsg(
        isSw ? 'Tafadhali weka namba sahihi ya simu.' : 'Please enter a valid phone number.',
      );
      return;
    }
    if (!selectedProgramme) {
      setStatus('error');
      setErrorMsg(
        isSw ? 'Tafadhali chagua programu au huduma.' : 'Please choose a programme or service.',
      );
      return;
    }
    if (cleanMessage.length < BLUEPRINT_LIMITS.messageMin) {
      setStatus('error');
      setErrorMsg(
        isSw
          ? `Tafadhali andika ujumbe mfupi (angalau herufi ${BLUEPRINT_LIMITS.messageMin}).`
          : `Please enter a brief message (at least ${BLUEPRINT_LIMITS.messageMin} characters).`,
      );
      return;
    }

    setStatus('submitting');
    setErrorMsg('');
    try {
      const subject = `Sharp Minds Enquiry: ${selectedProgramme}`.slice(0, BLUEPRINT_LIMITS.subjectMax);
      const composedMessage = [
        `Programme / Service: ${selectedProgramme}`,
        `Preferred Arrangement: ${arrangement}`,
        '',
        cleanMessage,
      ]
        .join('\n')
        .slice(0, BLUEPRINT_LIMITS.messageMax);

      await submitContactMessage({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        subject,
        message: composedMessage,
      });

      trackEvent('course_enquiry', {
        source: 'sharp_minds_form',
        programme: selectedProgramme,
        arrangement,
      });

      setStatus('success');
      setFullName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch {
      setStatus('error');
      setErrorMsg(
        isSw
          ? 'Imeshindikana kutuma ombi lako kwa sasa. Tafadhali jaribu tena au tutumie barua pepe moja kwa moja.'
          : 'Unable to submit your enquiry right now. Please try again or reach us directly by email.',
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Anti-spam honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="sm-website-trap">Website</label>
        <input
          id="sm-website-trap"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="sm-full-name" className="block text-xs font-semibold text-[#102B55] mb-1.5">
            {isSw ? 'Jina Kamili' : 'Full Name'} *
          </label>
          <input
            id="sm-full-name"
            type="text"
            required
            maxLength={BLUEPRINT_LIMITS.nameMax}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={isSw ? 'Mfano: Jane Mwangi' : 'e.g. Jane Mwangi'}
            className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label htmlFor="sm-email" className="block text-xs font-semibold text-[#102B55] mb-1.5">
            {isSw ? 'Barua Pepe' : 'Email Address'} *
          </label>
          <input
            id="sm-email"
            type="email"
            required
            maxLength={BLUEPRINT_LIMITS.emailMax}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="sm-phone" className="block text-xs font-semibold text-[#102B55] mb-1.5">
            {isSw ? 'Namba ya Simu (WhatsApp)' : 'Phone Number (WhatsApp preferred)'} *
          </label>
          <input
            id="sm-phone"
            type="tel"
            required
            maxLength={BLUEPRINT_LIMITS.phoneMax}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+254 7XX XXX XXX"
            className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <div>
          <label htmlFor="sm-arrangement" className="block text-xs font-semibold text-[#102B55] mb-1.5">
            {isSw ? 'Mpangilio Unaopendelea' : 'Preferred Learning Arrangement'} *
          </label>
          <select
            id="sm-arrangement"
            value={arrangement}
            onChange={(e) => setArrangement(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          >
            {ARRANGEMENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {isSw ? opt.sw : opt.en}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="sm-programme" className="block text-xs font-semibold text-[#102B55] mb-1.5">
          {isSw ? 'Programu au Huduma' : 'Programme or Service'} *
        </label>
        <select
          id="sm-programme"
          required
          value={selectedProgramme}
          onChange={(e) => onProgrammeChange(e.target.value)}
          className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
        >
          <option value="">
            {isSw ? '— Chagua programu au huduma —' : '— Select a programme or service —'}
          </option>
          <optgroup label={isSw ? 'Programu Kuu' : 'Flagship Programme'}>
            <option value={SHARP_MINDS_FLAGSHIP.titleEn}>
              {isSw ? SHARP_MINDS_FLAGSHIP.titleSw : SHARP_MINDS_FLAGSHIP.titleEn}
            </option>
          </optgroup>
          <optgroup label={isSw ? 'Ushauri na Maombi Maalum' : 'Consultations & Special Requests'}>
            {SPECIAL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {isSw ? opt.sw : opt.en}
              </option>
            ))}
          </optgroup>
          {SHARP_MINDS_DEPARTMENTS.map((dept) => (
            <optgroup key={dept.id} label={`${dept.code}. ${isSw ? dept.titleSw : dept.titleEn}`}>
              {dept.items.map((item) => (
                <option key={item.id} value={item.nameEn}>
                  {isSw ? item.nameSw : item.nameEn}
                </option>
              ))}
            </optgroup>
          ))}
          <optgroup label={isSw ? 'Vifurushi' : 'Packages'}>
            {SHARP_MINDS_PACKAGES.map((pkg) => (
              <option key={pkg.id} value={`Package: ${pkg.nameEn}`}>
                {isSw ? pkg.nameSw : pkg.nameEn}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <div>
        <label htmlFor="sm-message" className="block text-xs font-semibold text-[#102B55] mb-1.5">
          {isSw ? 'Ujumbe Mfupi' : 'Brief Message'} *
        </label>
        <textarea
          id="sm-message"
          rows={4}
          required
          maxLength={BLUEPRINT_LIMITS.messageMax - 200}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            isSw
              ? 'Eleza kwa ufupi malengo yako, kiwango chako (au darasa), na muda unaopendelea...'
              : 'Share a brief note on your goals, grade/level, preferred days, or document scope...'
          }
          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
        />
      </div>

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="w-full sm:w-auto min-h-[46px] px-7 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg disabled:opacity-60 transition-colors cursor-pointer"
      >
        {status === 'submitting'
          ? isSw
            ? 'Inatuma ombi...'
            : 'Submitting enquiry...'
          : isSw
            ? 'Tuma Ombi la Programu'
            : 'Submit Enquiry'}
      </button>

      {status === 'success' && (
        <div
          role="status"
          className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {isSw
              ? 'Asante! Ombi lako limepokelewa. Timu ya Sharp Minds itakagua upatikanaji, mpangilio wa kujifunza na bei kisha kuwasiliana nawe.'
              : 'Thank you! Your enquiry has been received. Sharp Minds will confirm availability, learning arrangements, and pricing and follow up with you.'}
          </span>
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-xl p-3.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}
    </form>
  );
}
