import { useEffect, useState, type FormEvent } from 'react';
import {
  Calendar,
  Eye,
  FileCode2,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  deleteNewsletterCampaignAdmin,
  dispatchEventUpdateAdmin,
  dispatchNewsletterCampaignAdmin,
  listEventsForUpdatesAdmin,
  listNewsletterCampaignsAdmin,
  upsertNewsletterCampaignAdmin,
  type NewsletterCampaignRow,
} from '../../lib/supabase/admin-cms.ts';
import {
  AdminEmptyState,
  BilingualField,
  ConfirmDialog,
  type FeedbackState,
} from './AdminPrimitives.tsx';
import { SkeletonCard } from '../ui/index.ts';

type TemplateKey =
  | 'account_verification'
  | 'password_recovery'
  | 'event_registration'
  | 'payment_confirmation'
  | 'digital_ticket_delivery'
  | 'event_update'
  | 'newsletter_confirmation';

const TEMPLATE_CATALOG: {
  key: TemplateKey;
  label: string;
  trigger: string;
  enSubject: string;
  swSubject: string;
  enHeader: string;
  swHeader: string;
  enBody: string;
  swBody: string;
  enCta?: string;
  swCta?: string;
  hasUnsubscribe: boolean;
}[] = [
  {
    key: 'account_verification',
    label: 'Account Verification',
    trigger: 'Member account signup (Firebase Auth bilingual verification template)',
    enSubject: 'Verify Your Mwalimu Hub Kenya Account',
    swSubject: 'Thibitisha Akaunti Yako ya Mwalimu Hub Kenya',
    enHeader: 'Account Verification',
    swHeader: 'Uthibitisho wa Akaunti',
    enBody:
      'Thank you for joining Mwalimu Hub Kenya. Please verify your email address to secure your account and unlock member dashboard access.',
    swBody:
      'Asante kwa kujiunga na Mwalimu Hub Kenya. Tafadhali thibitisha anwani yako ya barua pepe ili kulinda akaunti yako na kufikia dashibodi ya mwanachama.',
    enCta: 'Verify Email Address',
    swCta: 'Thibitisha Barua Pepe Yangu',
    hasUnsubscribe: false,
  },
  {
    key: 'password_recovery',
    label: 'Password Recovery',
    trigger: 'Forgot password reset flow (Firebase Auth bilingual recovery template)',
    enSubject: 'Reset Your Mwalimu Hub Kenya Password',
    swSubject: 'Weka Upya Nenosiri Lako la Mwalimu Hub Kenya',
    enHeader: 'Password Recovery',
    swHeader: 'Urejeshaji wa Nenosiri',
    enBody:
      'We received a request to reset the password for your Mwalimu Hub Kenya account. Use the button below to choose a new password.',
    swBody:
      'Tumepokea ombi la kubadilisha nenosiri la akaunti yako ya Mwalimu Hub Kenya. Tumia kitufe kilicho hapa chini kuchagua nenosiri jipya.',
    enCta: 'Reset Password',
    swCta: 'Weka Nenosiri Jipya',
    hasUnsubscribe: false,
  },
  {
    key: 'event_registration',
    label: 'Event Registration',
    trigger: 'Dispatched via connected transactional email provider when EMAIL_SERVICE_API_KEY is active',
    enSubject: 'Event Registration: Kenya Educators Innovation Symposium',
    swSubject: 'Usajili wa Tukio: Kongamano la Ubunifu wa Elimu Kenya',
    enHeader: 'Event Registration Summary',
    swHeader: 'Uthibitisho wa Usajili wa Tukio',
    enBody:
      'Your event registration summary (date, venue, ticket category, quantity, and pending or confirmed status) is recorded on your Member Dashboard.',
    swBody:
      'Muhtasari wako wa usajili wa tukio (tarehe, mahali, aina ya tiketi, idadi, na hali ya uthibitisho) umehifadhiwa kwenye Dashibodi yako.',
    enCta: 'Open Member Dashboard',
    swCta: 'Fungua Dashibodi Yako',
    hasUnsubscribe: false,
  },
  {
    key: 'payment_confirmation',
    label: 'Payment Confirmation',
    trigger: 'Dispatched automatically on verified M-Pesa Daraja / Card webhook or reconciliation settlement',
    enSubject: 'Payment Confirmed (MHK-MPESA-2026): Event Booking Receipt',
    swSubject: 'Risiti ya Malipo (MHK-MPESA-2026): Uthibitisho wa Tukio',
    enHeader: 'Payment Receipt & Confirmation',
    swHeader: 'Uthibitisho wa Malipo',
    enBody:
      'Your KES settlement has been verified and confirmed with the payment provider. Digital QR tickets are now unlocked in your account.',
    swBody:
      'Malipo yako ya KES yamethibitishwa na kukamilika kwa usalama. Tiketi zako za QR sasa zinapatikana kwenye akaunti yako.',
    enCta: 'View & Download Tickets',
    swCta: 'Pakua Tiketi Zako',
    hasUnsubscribe: false,
  },
  {
    key: 'digital_ticket_delivery',
    label: 'Digital Ticket Delivery',
    trigger: 'Dispatched on free registration, settlement webhook, or "Email My Ticket" button in Dashboard',
    enSubject: 'Your Mwalimu Hub Kenya Tickets: Event Pass',
    swSubject: 'Tiketi Zako za Tukio: Mwalimu Hub Kenya',
    enHeader: 'Digital QR Event Pass',
    swHeader: 'Tiketi ya Kidijitali ya QR',
    enBody:
      'Includes verified Ticket ID table, ticket category, attendee name, and direct link to download your scannable QR PDF pass.',
    swBody:
      'Inajumuisha jedwali la nambari ya tiketi, aina ya tiketi, jina la mshiriki, na kiungo cha kupakua tiketi yako ya PDF yenye msimbo wa QR.',
    enCta: 'Download PDF Ticket in Member Dashboard',
    swCta: 'Pakua Tiketi ya PDF Kwenye Dashibodi',
    hasUnsubscribe: false,
  },
  {
    key: 'event_update',
    label: 'Event Updates',
    trigger: 'Dispatched to confirmed attendees via the Event Attendee Updates tab',
    enSubject: 'Event Update: Schedule & Venue Briefing',
    swSubject: 'Taarifa ya Tukio: Ratiba na Maelekezo ya Ukumbi',
    enHeader: 'Registered Attendee Update',
    swHeader: 'Taarifa Rasmi kwa Washiriki',
    enBody:
      'Important speaker schedule updates, check-in desk times, or virtual room guidance sent exclusively to confirmed registrants.',
    swBody:
      'Taarifa muhimu kuhusu ratiba ya wazungumzaji, muda wa kuingia ukumbini, au viungo vya vikao vya mtandaoni kwa washiriki waliothibitishwa.',
    enCta: 'View Event Details',
    swCta: 'Tazama Maelezo ya Tukio',
    hasUnsubscribe: true,
  },
  {
    key: 'newsletter_confirmation',
    label: 'Newsletter Confirmation',
    trigger: 'Dispatched via connected transactional email provider upon explicit user consent',
    enSubject: 'Welcome to the Mwalimu Hub Kenya Newsletter',
    swSubject: 'Karibu kwenye Jarida la Mwalimu Hub Kenya',
    enHeader: 'Newsletter Subscription Confirmed',
    swHeader: 'Uthibitisho wa Usajili wa Jarida',
    enBody:
      'Confirms explicit subscriber consent, preferred English or Kiswahili language, Privacy Policy link, and signed one-click unsubscribe link.',
    swBody:
      'Inathibitisha idhini ya mwanachama, chaguo la lugha (Kiingereza au Kiswahili), Sera ya Faragha, na kiungo cha kujiondoa mara moja.',
    enCta: 'Unsubscribe Instantly',
    swCta: 'Jiondoe Wakati Wowote',
    hasUnsubscribe: true,
  },
];

export function NewsletterCampaignsManager({
  isAdmin,
  onFeedback,
}: {
  isAdmin: boolean;
  onFeedback: (f: FeedbackState) => void;
}) {
  const [subTab, setSubTab] = useState<'campaigns' | 'event-updates' | 'templates'>(
    isAdmin ? 'campaigns' : 'event-updates',
  );

  // Campaigns state
  const [campaigns, setCampaigns] = useState<NewsletterCampaignRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [subjectEn, setSubjectEn] = useState('');
  const [subjectSw, setSubjectSw] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodySw, setBodySw] = useState('');
  const [targetLanguage, setTargetLanguage] = useState<'all' | 'en' | 'sw'>('all');
  const [testEmail, setTestEmail] = useState('');
  const [sendTarget, setSendTarget] = useState<NewsletterCampaignRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NewsletterCampaignRow | null>(null);

  // Event updates state
  const [events, setEvents] = useState<
    { id: string; slug: string; title_en: string; title_sw: string; start_at: string; status: string }[]
  >([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [updateHeadlineEn, setUpdateHeadlineEn] = useState('');
  const [updateHeadlineSw, setUpdateHeadlineSw] = useState('');
  const [updateBodyEn, setUpdateBodyEn] = useState('');
  const [updateBodySw, setUpdateBodySw] = useState('');
  const [sendingUpdate, setSendingUpdate] = useState(false);

  // Template previewer state
  const [previewKey, setPreviewKey] = useState<TemplateKey>('newsletter_confirmation');
  const [previewLang, setPreviewLang] = useState<'en' | 'sw'>('en');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [evtRows, campRows] = await Promise.all([
        listEventsForUpdatesAdmin(),
        isAdmin ? listNewsletterCampaignsAdmin() : Promise.resolve([]),
      ]);
      setEvents(evtRows);
      if (evtRows.length > 0 && !selectedEventId) {
        setSelectedEventId(evtRows[0].id);
      }
      setCampaigns(campRows);
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load communications workspace.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [isAdmin]);

  const resetForm = () => {
    setEditingId(null);
    setSubjectEn('');
    setSubjectSw('');
    setBodyEn('');
    setBodySw('');
    setTargetLanguage('all');
  };

  const handleSaveCampaign = async (e: FormEvent) => {
    e.preventDefault();
    if (!subjectEn.trim() || !bodyEn.trim()) {
      onFeedback({
        type: 'error',
        message: 'English subject and body are required to save a campaign draft.',
      });
      return;
    }
    setSaving(true);
    try {
      await upsertNewsletterCampaignAdmin({
        id: editingId ?? undefined,
        subject_en: subjectEn,
        subject_sw: subjectSw,
        body_en: bodyEn,
        body_sw: bodySw,
        target_language: targetLanguage,
      });
      onFeedback({
        type: 'success',
        message: editingId ? 'Campaign draft updated.' : 'Campaign draft saved to Cloud Firestore.',
      });
      resetForm();
      await loadAll();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save newsletter campaign.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestSend = async (campaign: NewsletterCampaignRow) => {
    if (!testEmail.trim() || !testEmail.includes('@')) {
      onFeedback({
        type: 'error',
        message: 'Enter a valid email address in the Test Recipient field first.',
      });
      return;
    }
    setDispatchingId(campaign.id);
    try {
      const res = await dispatchNewsletterCampaignAdmin(campaign.id, testEmail.trim());
      onFeedback({
        type: res.delivered ? 'success' : 'error',
        message: res.message,
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to send test email.',
      });
    } finally {
      setDispatchingId(null);
    }
  };

  const handleConfirmSendCampaign = async () => {
    if (!sendTarget) return;
    setDispatchingId(sendTarget.id);
    try {
      const res = await dispatchNewsletterCampaignAdmin(sendTarget.id);
      onFeedback({
        type: res.delivered ? 'success' : 'error',
        message: res.message,
      });
      await loadAll();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Campaign delivery failed.',
      });
    } finally {
      setDispatchingId(null);
      setSendTarget(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDispatchingId(deleteTarget.id);
    try {
      await deleteNewsletterCampaignAdmin(deleteTarget.id);
      if (editingId === deleteTarget.id) resetForm();
      onFeedback({ type: 'success', message: 'Campaign deleted.' });
      await loadAll();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete campaign.',
      });
    } finally {
      setDispatchingId(null);
      setDeleteTarget(null);
    }
  };

  const handleSendEventUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !updateHeadlineEn.trim() || !updateBodyEn.trim()) {
      onFeedback({
        type: 'error',
        message: 'Select an event and provide an update headline and message.',
      });
      return;
    }
    setSendingUpdate(true);
    try {
      const res = await dispatchEventUpdateAdmin({
        eventId: selectedEventId,
        headlineEn: updateHeadlineEn,
        headlineSw: updateHeadlineSw,
        bodyEn: updateBodyEn,
        bodySw: updateBodySw,
      });
      onFeedback({
        type: res.delivered ? 'success' : 'error',
        message: res.message,
      });
      if (res.delivered) {
        setUpdateHeadlineEn('');
        setUpdateHeadlineSw('');
        setUpdateBodyEn('');
        setUpdateBodySw('');
      }
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to send event update.',
      });
    } finally {
      setSendingUpdate(false);
    }
  };

  const activeTemplate =
    TEMPLATE_CATALOG.find((item) => item.key === previewKey) ?? TEMPLATE_CATALOG[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            Newsletter Campaigns & Bilingual Email System
          </h2>
          <p className="text-sm text-[#64748B]">
            Author EN/SW campaigns, dispatch confirmed event updates, and inspect all 7 email templates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Communications Mode"
        className="flex flex-wrap gap-2 bg-white border border-slate-200 rounded-xl p-2"
      >
        {isAdmin && (
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'campaigns'}
            onClick={() => setSubTab('campaigns')}
            className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              subTab === 'campaigns'
                ? 'bg-[#102B55] text-white'
                : 'text-[#64748B] hover:bg-[#F4F7FB] hover:text-[#102B55]'
            }`}
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>Newsletter Campaigns</span>
          </button>
        )}
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'event-updates'}
          onClick={() => setSubTab('event-updates')}
          className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            subTab === 'event-updates'
              ? 'bg-[#102B55] text-white'
              : 'text-[#64748B] hover:bg-[#F4F7FB] hover:text-[#102B55]'
          }`}
        >
          <Calendar className="w-4 h-4" aria-hidden="true" />
          <span>Event Attendee Updates</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'templates'}
          onClick={() => setSubTab('templates')}
          className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            subTab === 'templates'
              ? 'bg-[#102B55] text-white'
              : 'text-[#64748B] hover:bg-[#F4F7FB] hover:text-[#102B55]'
          }`}
        >
          <FileCode2 className="w-4 h-4" aria-hidden="true" />
          <span>7 Bilingual Email Templates</span>
        </button>
      </div>

      {/* Honest delivery guarantee notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3 text-xs text-[#102B55]">
        <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong>Provider-Verified Dispatch:</strong> Campaigns and event updates deliver through
          the configured transactional mail provider (<code>EMAIL_SERVICE_API_KEY</code>) with
          cryptographically signed one-click unsubscribe links and never report delivery unless the
          provider returns confirmation.
        </p>
      </div>

      {loading ? (
        <SkeletonCard heightClass="h-56" />
      ) : subTab === 'campaigns' && isAdmin ? (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveCampaign}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-bold text-[#102B55]">
                {editingId ? 'Edit Campaign Draft' : 'Create Bilingual Campaign'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Cancel Editing
                </button>
              )}
            </div>

            <div className="max-w-xs">
              <label
                htmlFor="campaign-target-lang"
                className="block text-xs font-semibold text-[#102B55] mb-1"
              >
                Subscriber Language Segment
              </label>
              <select
                id="campaign-target-lang"
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value as 'all' | 'en' | 'sw')}
                className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="all">All Active Subscribers (Auto EN / SW by preference)</option>
                <option value="en">English Subscribers Only (EN)</option>
                <option value="sw">Kiswahili Subscribers Only (SW)</option>
              </select>
            </div>

            <BilingualField
              idPrefix="campaign-subject"
              label="Email Subject Line"
              required
              enValue={subjectEn}
              swValue={subjectSw}
              onChangeEn={setSubjectEn}
              onChangeSw={setSubjectSw}
            />

            <BilingualField
              idPrefix="campaign-body"
              label="Campaign Message Body (Plain text paragraphs, Privacy & Unsubscribe links added automatically)"
              required
              multiline
              rows={6}
              enValue={bodyEn}
              swValue={bodySw}
              onChangeEn={setBodyEn}
              onChangeSw={setBodySw}
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-5 py-2.5 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingId ? 'Update Draft' : 'Save Campaign Draft'}
              </button>
            </div>
          </form>

          {/* Optional Test Email Recipient Input */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#102B55]">Optional Test Dispatch Address</p>
              <p className="text-xs text-[#64748B]">
                Verify formatting in your inbox before sending to all consented subscribers.
              </p>
            </div>
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="hartglobalfoundation@gmail.com"
              aria-label="Test email recipient"
              className="w-full sm:w-72 min-h-[40px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>

          {campaigns.length === 0 ? (
            <AdminEmptyState
              title="No newsletter campaigns created yet"
              description="Draft your first English & Kiswahili educator dispatch above."
            />
          ) : (
            <div className="space-y-4">
              {campaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-display text-base font-bold text-[#102B55]">
                          {camp.subject_en}
                        </h4>
                        <span
                          className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-md ${
                            camp.status === 'sent'
                              ? 'bg-emerald-50 text-emerald-700'
                              : camp.status === 'failed'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-slate-100 text-[#64748B]'
                          }`}
                        >
                          {camp.status}
                        </span>
                        <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-md bg-blue-50 text-[#2563EB]">
                          Segment: {camp.target_language.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B]">
                        SW: {camp.subject_sw} · Created {new Date(camp.created_at).toLocaleString()}
                        {camp.sent_at
                          ? ` · Confirmed ${camp.sent_count}/${camp.recipient_count} sent (${new Date(camp.sent_at).toLocaleString()})`
                          : ''}
                      </p>
                      {camp.last_error && (
                        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 mt-1">
                          Last delivery status: {camp.last_error}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {camp.status !== 'sent' && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(camp.id);
                            setSubjectEn(camp.subject_en);
                            setSubjectSw(camp.subject_sw);
                            setBodyEn(camp.body_en);
                            setBodySw(camp.body_sw);
                            setTargetLanguage(camp.target_language);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#102B55] bg-[#F4F7FB] border border-slate-200 rounded-lg hover:border-[#2563EB]"
                        >
                          Edit Draft
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={dispatchingId === camp.id}
                        onClick={() => void handleTestSend(camp)}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB] disabled:opacity-50"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Send Test</span>
                      </button>
                      <button
                        type="button"
                        disabled={dispatchingId === camp.id}
                        onClick={() => setSendTarget(camp)}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{dispatchingId === camp.id ? 'Sending...' : 'Send Campaign'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={dispatchingId === camp.id}
                        onClick={() => setDeleteTarget(camp)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-[#172033] whitespace-pre-wrap bg-[#F4F7FB] rounded-lg p-3 line-clamp-4">
                    {camp.body_en}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : subTab === 'event-updates' ? (
        <form
          onSubmit={handleSendEventUpdate}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div>
            <h3 className="font-display text-lg font-bold text-[#102B55]">
              Send Event Update to Confirmed Attendees
            </h3>
            <p className="text-xs text-[#64748B]">
              Sends bilingual notifications (in each attendee&apos;s preferred EN/SW language) with
              direct event links, Privacy Policy link, and one-click unsubscribe control.
            </p>
          </div>

          {events.length === 0 ? (
            <AdminEmptyState
              title="No events found"
              description="Create and publish an event first before dispatching attendee updates."
            />
          ) : (
            <>
              <div>
                <label
                  htmlFor="event-update-select"
                  className="block text-xs font-semibold text-[#102B55] mb-1"
                >
                  Target Event *
                </label>
                <select
                  id="event-update-select"
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title_en} ({new Date(ev.start_at).toLocaleDateString()} · {ev.status})
                    </option>
                  ))}
                </select>
              </div>

              <BilingualField
                idPrefix="event-update-headline"
                label="Update Headline"
                required
                enValue={updateHeadlineEn}
                swValue={updateHeadlineSw}
                onChangeEn={setUpdateHeadlineEn}
                onChangeSw={setUpdateHeadlineSw}
              />

              <BilingualField
                idPrefix="event-update-body"
                label="Update Message for Registered Delegates"
                required
                multiline
                rows={5}
                enValue={updateBodyEn}
                swValue={updateBodySw}
                onChangeEn={setUpdateBodyEn}
                onChangeSw={setUpdateBodySw}
              />

              <button
                type="submit"
                disabled={sendingUpdate}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{sendingUpdate ? 'Dispatching...' : 'Send Event Update'}</span>
              </button>
            </>
          )}
        </form>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[#102B55]">
                Bilingual Email Template Library (7 System Templates)
              </h3>
              <p className="text-xs text-[#64748B]">
                Every template renders safely in English and Kiswahili with Kenya Data Protection privacy controls.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-300 p-1 bg-[#F4F7FB]">
              <button
                type="button"
                onClick={() => setPreviewLang('en')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                  previewLang === 'en' ? 'bg-[#102B55] text-white' : 'text-[#64748B]'
                }`}
              >
                English (EN)
              </button>
              <button
                type="button"
                onClick={() => setPreviewLang('sw')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                  previewLang === 'sw' ? 'bg-[#102B55] text-white' : 'text-[#64748B]'
                }`}
              >
                Kiswahili (SW)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {TEMPLATE_CATALOG.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setPreviewKey(item.key)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  previewKey === item.key
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-[#F4F7FB] text-[#102B55] border-slate-200 hover:border-[#2563EB]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-[#64748B]">
            <strong>Trigger / Integration:</strong> {activeTemplate.trigger}
          </p>

          {/* Safe JSX Rendered Email Card Preview */}
          <div className="bg-[#F4F7FB] border border-slate-200 rounded-xl p-4 sm:p-6">
            <p className="text-xs text-[#64748B] mb-3">
              <strong>Subject:</strong>{' '}
              <span className="text-[#102B55]">
                {previewLang === 'sw' ? activeTemplate.swSubject : activeTemplate.enSubject}
              </span>
            </p>
            <div className="max-w-xl bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs">
              <div className="bg-[#102B55] text-white px-5 py-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-sky-300">
                  Mwalimu Hub Kenya
                </p>
                <p className="font-display text-lg font-bold mt-1">
                  {previewLang === 'sw' ? activeTemplate.swHeader : activeTemplate.enHeader}
                </p>
              </div>
              <div className="p-5 space-y-4 text-sm text-[#172033]">
                <p>{previewLang === 'sw' ? 'Habari Mwalimu,' : 'Hello Educator,'}</p>
                <p className="leading-relaxed">
                  {previewLang === 'sw' ? activeTemplate.swBody : activeTemplate.enBody}
                </p>
                {(previewLang === 'sw' ? activeTemplate.swCta : activeTemplate.enCta) && (
                  <div>
                    <span className="inline-block bg-[#2563EB] text-white text-xs font-bold px-4 py-2.5 rounded-lg">
                      {previewLang === 'sw' ? activeTemplate.swCta : activeTemplate.enCta}
                    </span>
                  </div>
                )}
              </div>
              <div className="bg-slate-50 border-t border-slate-200 px-5 py-3 text-[11px] text-[#64748B] space-y-1">
                <p>
                  {activeTemplate.hasUnsubscribe
                    ? previewLang === 'sw'
                      ? 'Umepokea barua pepe hii kwa sababu ulikubali kupokea taarifa au ulisajiliwa katika Mwalimu Hub Kenya.'
                      : 'You received this communication because you opted in to updates or registered with Mwalimu Hub Kenya.'
                    : previewLang === 'sw'
                      ? 'Hii ni arifa muhimu ya huduma kuhusu akaunti au usajili wako wa Mwalimu Hub Kenya.'
                      : 'This is a service notification regarding your Mwalimu Hub Kenya account or event booking.'}
                </p>
                <p className="flex flex-wrap gap-3 font-medium">
                  <span className="text-[#2563EB] underline">
                    {previewLang === 'sw' ? 'Sera ya Faragha' : 'Privacy Policy'}
                  </span>
                  {activeTemplate.hasUnsubscribe && (
                    <span className="text-rose-700 underline">
                      {previewLang === 'sw' ? 'Jiondoe kwenye Jarida' : 'Unsubscribe'}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(sendTarget)}
        title="Dispatch Newsletter Campaign?"
        description={`Send "${sendTarget?.subject_en ?? ''}" (${sendTarget?.target_language.toUpperCase() ?? 'ALL'} segment) via your configured transactional email provider? Only confirmed HTTP 2xx deliveries are counted as sent.`}
        confirmLabel="Confirm & Dispatch"
        busy={Boolean(dispatchingId)}
        onCancel={() => setSendTarget(null)}
        onConfirm={() => void handleConfirmSendCampaign()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Newsletter Campaign?"
        description={`Permanently delete campaign "${deleteTarget?.subject_en ?? ''}"?`}
        confirmLabel="Delete Campaign"
        destructive
        busy={Boolean(dispatchingId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
