import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import {
  fetchPageBySlugAdmin,
  fetchSiteSettingsAdmin,
  upsertPageBySlugAdmin,
  upsertSiteSettingsAdmin,
  type CmsStatusValue,
} from '../../lib/supabase/admin-cms.ts';
import { DEFAULT_SITE_SETTINGS } from '../../data/previewContent.ts';
import { DEFAULT_MWALIMU_HUB_TOOL_URL } from '../../lib/supabase/config.ts';
import {
  BilingualField,
  ConfirmDialog,
  MediaUrlField,
  StatusControlRow,
  type FeedbackState,
} from './AdminPrimitives.tsx';
import { SkeletonCard } from '../ui/index.ts';

function toLocalDatetimeValue(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AboutUsEditor({ onFeedback }: { onFeedback: (f: FeedbackState) => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [titleEn, setTitleEn] = useState('About Mwalimu Hub Kenya');
  const [titleSw, setTitleSw] = useState('Kuhusu Mwalimu Hub Kenya');
  const [bodyEn, setBodyEn] = useState('');
  const [bodySw, setBodySw] = useState('');
  const [status, setStatus] = useState<CmsStatusValue>('draft');
  const [scheduledAt, setScheduledAt] = useState('');
  const [isPlaceholder, setIsPlaceholder] = useState(true);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const page = await fetchPageBySlugAdmin('about-us');
      if (page) {
        setTitleEn(String(page.title_en ?? 'About Mwalimu Hub Kenya'));
        setTitleSw(String(page.title_sw ?? 'Kuhusu Mwalimu Hub Kenya'));
        setBodyEn(String(page.body_en ?? ''));
        setBodySw(String(page.body_sw ?? ''));
        setStatus((page.status as CmsStatusValue) ?? 'draft');
        setScheduledAt(toLocalDatetimeValue(page.scheduled_publish_at as string | null));
        setIsPlaceholder(Boolean(page.is_placeholder));
      }
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load About Us page.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveAbout = async (nextStatus: CmsStatusValue) => {
    setSaving(true);
    try {
      const saved = await upsertPageBySlugAdmin({
        slug: 'about-us',
        title_en: titleEn,
        title_sw: titleSw,
        body_en: bodyEn,
        body_sw: bodySw,
        status: nextStatus,
        scheduled_publish_at: scheduledAt || null,
        is_placeholder: isPlaceholder,
      });
      setStatus((saved.status as CmsStatusValue) ?? nextStatus);
      onFeedback({
        type: 'success',
        message: `About Us content saved (${nextStatus}).`,
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save About Us content.',
      });
    } finally {
      setSaving(false);
      setConfirmUnpublish(false);
    }
  };

  if (loading) return <SkeletonCard heightClass="h-80" />;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">About Us Content Editing</h2>
          <p className="text-sm text-[#64748B]">
            Manages the live bilingual <code>about-us</code> page record displayed on the public About Us page.
          </p>
        </div>
        <Link
          to="/en/about?preview=true"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#2563EB] bg-blue-50/70 border border-blue-200 rounded-lg hover:bg-blue-50 whitespace-nowrap shrink-0"
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Preview Public Page</span>
        </Link>
      </div>

      <BilingualField
        idPrefix="about-title"
        label="Page Heading"
        enValue={titleEn}
        swValue={titleSw}
        onChangeEn={setTitleEn}
        onChangeSw={setTitleSw}
        required
      />

      <BilingualField
        idPrefix="about-body"
        label="Organisational History & Overview"
        enValue={bodyEn}
        swValue={bodySw}
        onChangeEn={setBodyEn}
        onChangeSw={setBodySw}
        multiline
        rows={8}
        required
      />

      <label className="flex items-center gap-2 text-xs text-[#64748B]">
        <input
          type="checkbox"
          checked={isPlaceholder}
          onChange={(e) => setIsPlaceholder(e.target.checked)}
          className="w-4 h-4 rounded border-slate-300 text-[#2563EB]"
        />
        <span>Display template preview notice until verified organisational details are finalised</span>
      </label>

      <StatusControlRow
        status={status}
        supportsSchedule
        supportsArchive
        scheduledAt={scheduledAt}
        onScheduledAtChange={setScheduledAt}
        busy={saving}
        onTransition={(next) => {
          if (status === 'published' && (next === 'draft' || next === 'archived')) {
            setConfirmUnpublish(true);
          } else {
            void saveAbout(next);
          }
        }}
      />

      <ConfirmDialog
        open={confirmUnpublish}
        title="Unpublish About Us Content?"
        description="Unpublishing removes your custom organisational copy from public view and reverts the About Us page to the default placeholder notice."
        confirmLabel="Unpublish"
        destructive
        busy={saving}
        onCancel={() => setConfirmUnpublish(false)}
        onConfirm={() => void saveAbout('draft')}
      />
    </div>
  );
}

export function MissionVisionEditor({ onFeedback }: { onFeedback: (f: FeedbackState) => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [missionEn, setMissionEn] = useState('');
  const [missionSw, setMissionSw] = useState('');
  const [visionEn, setVisionEn] = useState('');
  const [visionSw, setVisionSw] = useState('');
  const [pageStatus, setPageStatus] = useState<CmsStatusValue>('published');
  const [scheduledAt, setScheduledAt] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [settings, mvPage] = await Promise.all([
          fetchSiteSettingsAdmin(),
          fetchPageBySlugAdmin('mission-vision'),
        ]);
        if (!active) return;
        setMissionEn(settings?.mission_en ?? '');
        setMissionSw(settings?.mission_sw ?? '');
        setVisionEn(settings?.vision_en ?? '');
        setVisionSw(settings?.vision_sw ?? '');
        if (mvPage) {
          setPageStatus((mvPage.status as CmsStatusValue) ?? 'published');
          setScheduledAt(toLocalDatetimeValue(mvPage.scheduled_publish_at as string | null));
        }
      } catch (err) {
        if (active) {
          onFeedback({
            type: 'error',
            message: err instanceof Error ? err.message : 'Unable to load Mission & Vision settings.',
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const saveAll = async (nextStatus: CmsStatusValue) => {
    setSaving(true);
    try {
      const existing = await fetchSiteSettingsAdmin();
      await upsertSiteSettingsAdmin({
        ...(existing ?? {}),
        mission_en: missionEn,
        mission_sw: missionSw,
        vision_en: visionEn,
        vision_sw: visionSw,
      });
      await upsertPageBySlugAdmin({
        slug: 'mission-vision',
        title_en: 'Mission & Vision',
        title_sw: 'Dhamira na Maono',
        body_en: `Mission:\n${missionEn}\n\nVision:\n${visionEn}`,
        body_sw: `Dhamira:\n${missionSw}\n\nMaono:\n${visionSw}`,
        status: nextStatus,
        scheduled_publish_at: scheduledAt || null,
        is_placeholder: false,
      });
      setPageStatus(nextStatus);
      onFeedback({
        type: 'success',
        message: 'Mission and Vision statements saved to Cloud Firestore.',
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save Mission & Vision.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <SkeletonCard heightClass="h-80" />;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            Mission & Vision Management
          </h2>
          <p className="text-sm text-[#64748B]">
            Updates bilingual Mission and Vision statements displayed across the Homepage and About Us page.
          </p>
        </div>
        <Link
          to="/en/about?preview=true"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#2563EB] bg-blue-50/70 border border-blue-200 rounded-lg hover:bg-blue-50 whitespace-nowrap shrink-0"
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Preview Public Page</span>
        </Link>
      </div>

      <BilingualField
        idPrefix="mission"
        label="Mission Statement"
        enValue={missionEn}
        swValue={missionSw}
        onChangeEn={setMissionEn}
        onChangeSw={setMissionSw}
        multiline
        rows={4}
        required
      />

      <BilingualField
        idPrefix="vision"
        label="Vision Statement"
        enValue={visionEn}
        swValue={visionSw}
        onChangeEn={setVisionEn}
        onChangeSw={setVisionSw}
        multiline
        rows={4}
        required
      />

      <StatusControlRow
        status={pageStatus}
        supportsSchedule
        supportsArchive={false}
        scheduledAt={scheduledAt}
        onScheduledAtChange={setScheduledAt}
        busy={saving}
        onTransition={(next) => void saveAll(next)}
      />
    </div>
  );
}

export function SiteSettingsEditor({ onFeedback }: { onFeedback: (f: FeedbackState) => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [orgName, setOrgName] = useState(DEFAULT_SITE_SETTINGS.organisationName);
  const [taglineEn, setTaglineEn] = useState(DEFAULT_SITE_SETTINGS.taglineEn);
  const [taglineSw, setTaglineSw] = useState(DEFAULT_SITE_SETTINGS.taglineSw);
  const [supportEn, setSupportEn] = useState(DEFAULT_SITE_SETTINGS.supportMessageEn ?? '');
  const [supportSw, setSupportSw] = useState(DEFAULT_SITE_SETTINGS.supportMessageSw ?? '');
  const [logoUrl, setLogoUrl] = useState('');
  const [platformUrl, setPlatformUrl] = useState(DEFAULT_MWALIMU_HUB_TOOL_URL);
  const [platformOpenNewTab, setPlatformOpenNewTab] = useState(true);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [locationEn, setLocationEn] = useState('');
  const [locationSw, setLocationSw] = useState('');
  const [seoSuffix, setSeoSuffix] = useState('Mwalimu Hub Kenya');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [xUrl, setXUrl] = useState('');

  useEffect(() => {
    let active = true;
    fetchSiteSettingsAdmin()
      .then((row) => {
        if (!active || !row) return;
        setOrgName(row.organisation_name || DEFAULT_SITE_SETTINGS.organisationName);
        setTaglineEn(row.tagline_en || DEFAULT_SITE_SETTINGS.taglineEn);
        setTaglineSw(row.tagline_sw || DEFAULT_SITE_SETTINGS.taglineSw);
        setSupportEn(row.support_message_en ?? '');
        setSupportSw(row.support_message_sw ?? '');
        setLogoUrl(row.logo_url ?? '');
        setPlatformUrl(row.external_platform_url || DEFAULT_MWALIMU_HUB_TOOL_URL);
        setPlatformOpenNewTab(row.external_platform_open_new_tab !== false);
        setContactEmail(row.contact_email ?? '');
        setContactPhone(row.contact_phone ?? '');
        setLocationEn(row.location_en ?? '');
        setLocationSw(row.location_sw ?? '');
        setSeoSuffix(row.seo_settings?.titleSuffix ?? 'Mwalimu Hub Kenya');
        setLinkedinUrl(row.social_links?.linkedin ?? '');
        setXUrl(row.social_links?.x ?? '');
      })
      .catch((err) => {
        if (active) {
          onFeedback({
            type: 'error',
            message: err instanceof Error ? err.message : 'Unable to load Site Settings.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const existing = await fetchSiteSettingsAdmin();
      await upsertSiteSettingsAdmin({
        ...(existing ?? {}),
        organisation_name: orgName,
        tagline_en: taglineEn,
        tagline_sw: taglineSw,
        support_message_en: supportEn,
        support_message_sw: supportSw,
        logo_url: logoUrl,
        external_platform_url: platformUrl,
        external_platform_open_new_tab: platformOpenNewTab,
        contact_email: contactEmail,
        contact_phone: contactPhone,
        location_en: locationEn,
        location_sw: locationSw,
        social_links: { linkedin: linkedinUrl.trim(), x: xUrl.trim() },
        seo_settings: { titleSuffix: seoSuffix.trim() },
      });
      onFeedback({
        type: 'success',
        message: 'Site settings saved and published.',
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save site settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <SkeletonCard heightClass="h-96" />;

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#102B55]">Site Settings</h2>
        <p className="text-sm text-[#64748B]">
          Global branding, bilingual hero copy, official supplied logo slot, Mwalimu Hub Tool redirection, and contact details.
        </p>
      </div>

      <div>
        <label htmlFor="settings-org-name" className="block text-xs font-semibold text-[#102B55] mb-1">
          Organisation Name *
        </label>
        <input
          id="settings-org-name"
          type="text"
          required
          value={orgName}
          onChange={(e) => setOrgName(e.target.value)}
          className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
        />
      </div>

      <div className="bg-[#F4F7FB] border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-[#102B55]">
              Mwalimu Hub Tool Redirection
            </h3>
            <p className="text-xs text-[#64748B]">
              Configure the destination URL for the school-records Mwalimu Hub Tool buttons across the website, member dashboard, and footer.
            </p>
          </div>
          {platformUrl.trim() && (
            <a
              href={platformUrl.trim()}
              target={platformOpenNewTab ? '_blank' : '_self'}
              rel={platformOpenNewTab ? 'noopener noreferrer' : undefined}
              className="min-h-[34px] inline-flex items-center px-3 py-1 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-[#2563EB] hover:border-[#2563EB]"
            >
              Test Tool Link ↗
            </a>
          )}
        </div>

        <div>
          <label htmlFor="settings-platform-url" className="block text-xs font-semibold text-[#102B55] mb-1">
            Mwalimu Hub Tool — Sign-In / Redirection URL
          </label>
          <input
            id="settings-platform-url"
            type="url"
            placeholder={DEFAULT_MWALIMU_HUB_TOOL_URL}
            value={platformUrl}
            onChange={(e) => setPlatformUrl(e.target.value)}
            className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#102B55]">
          <input
            type="checkbox"
            checked={platformOpenNewTab}
            onChange={(e) => setPlatformOpenNewTab(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-[#2563EB]"
          />
          <span>Open Mwalimu Hub Tool link in a new browser tab</span>
        </label>
      </div>

      <MediaUrlField
        id="settings-logo-url"
        label="Supplied Official Logo URL (Upload or select from Media Library)"
        value={logoUrl}
        onChange={setLogoUrl}
        bucket="public-media"
        mediaType="image"
        placeholder="https://... or /assets/logo.png"
      />

      <BilingualField
        idPrefix="settings-tagline"
        label="Primary Tagline"
        enValue={taglineEn}
        swValue={taglineSw}
        onChangeEn={setTaglineEn}
        onChangeSw={setTaglineSw}
        required
      />

      <BilingualField
        idPrefix="settings-support"
        label="Supporting Message"
        enValue={supportEn}
        swValue={supportSw}
        onChangeEn={setSupportEn}
        onChangeSw={setSupportSw}
        multiline
        rows={3}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="settings-email" className="block text-xs font-semibold text-[#102B55] mb-1">
            Official Contact Email
          </label>
          <input
            id="settings-email"
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label htmlFor="settings-phone" className="block text-xs font-semibold text-[#102B55] mb-1">
            Official Telephone
          </label>
          <input
            id="settings-phone"
            type="text"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <BilingualField
        idPrefix="settings-location"
        label="Office Location"
        enValue={locationEn}
        swValue={locationSw}
        onChangeEn={setLocationEn}
        onChangeSw={setLocationSw}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label htmlFor="settings-seo" className="block text-xs font-semibold text-[#102B55] mb-1">
            SEO Title Suffix
          </label>
          <input
            id="settings-seo"
            type="text"
            value={seoSuffix}
            onChange={(e) => setSeoSuffix(e.target.value)}
            className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label htmlFor="settings-linkedin" className="block text-xs font-semibold text-[#102B55] mb-1">
            LinkedIn URL
          </label>
          <input
            id="settings-linkedin"
            type="url"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label htmlFor="settings-x" className="block text-xs font-semibold text-[#102B55] mb-1">
            X / Social URL
          </label>
          <input
            id="settings-x"
            type="url"
            value={xUrl}
            onChange={(e) => setXUrl(e.target.value)}
            className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="min-h-[44px] px-6 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
      >
        {saving ? 'Saving Settings...' : 'Save Site Settings'}
      </button>
    </form>
  );
}
