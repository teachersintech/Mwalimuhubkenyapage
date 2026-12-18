import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Check, Copy, Edit3, Eye, ExternalLink, Image as ImageIcon, Plus, QrCode, RefreshCw, Search, Trash2, Video } from 'lucide-react';
import {
  createCmsRecord,
  deleteCmsRecord,
  isSafeHttpOrRelativeUrl,
  listCmsRecords,
  sanitizeSlug,
  updateCmsPublicationStatus,
  updateCmsRecord,
  type CmsStatusValue,
  type CmsTableName,
} from '../../lib/supabase/admin-cms.ts';
import {
  AdminEmptyState,
  BilingualField,
  ConfirmDialog,
  MediaUrlField,
  StatusControlRow,
  type FeedbackState,
} from './AdminPrimitives.tsx';
import { SkeletonCard } from '../ui/index.ts';

export type CollectionModuleKey =
  | 'pages'
  | 'team'
  | 'programmes'
  | 'partners'
  | 'articles'
  | 'courses'
  | 'opportunities'
  | 'resources'
  | 'testimonials'
  | 'events';

interface ModuleConfig {
  key: CollectionModuleKey;
  table: CmsTableName;
  title: string;
  subtitle: string;
  orderColumn: string;
  orderAsc: boolean;
  supportsSchedule: boolean;
  supportsArchive: boolean;
}

const MODULE_CONFIGS: Record<CollectionModuleKey, ModuleConfig> = {
  pages: {
    key: 'pages',
    table: 'pages',
    title: 'Website Page Management',
    subtitle: 'Create, edit, schedule, publish, unpublish, or remove bilingual CMS pages.',
    orderColumn: 'updated_at',
    orderAsc: false,
    supportsSchedule: true,
    supportsArchive: true,
  },
  team: {
    key: 'team',
    table: 'team_members',
    title: 'Leadership & Team Management',
    subtitle: 'Manage board directors, advisory council, and executive profiles.',
    orderColumn: 'sort_order',
    orderAsc: true,
    supportsSchedule: false,
    supportsArchive: false,
  },
  programmes: {
    key: 'programmes',
    table: 'programmes',
    title: 'Programme Management',
    subtitle: 'Maintain bilingual education, innovation, and teacher development initiatives.',
    orderColumn: 'updated_at',
    orderAsc: false,
    supportsSchedule: true,
    supportsArchive: true,
  },
  partners: {
    key: 'partners',
    table: 'partners',
    title: 'Partner Management',
    subtitle: 'Manage institutional partners and verify public visibility governance.',
    orderColumn: 'sort_order',
    orderAsc: true,
    supportsSchedule: false,
    supportsArchive: false,
  },
  articles: {
    key: 'articles',
    table: 'articles',
    title: 'News & Article Publishing',
    subtitle: 'Publish, draft, schedule, and manage bilingual news, insights, and notices.',
    orderColumn: 'updated_at',
    orderAsc: false,
    supportsSchedule: true,
    supportsArchive: true,
  },
  courses: {
    key: 'courses',
    table: 'courses',
    title: 'Sharp Minds Courses',
    subtitle: 'Manage online courses, verified instructors, delivery methods, and accurate availability.',
    orderColumn: 'updated_at',
    orderAsc: false,
    supportsSchedule: true,
    supportsArchive: true,
  },
  opportunities: {
    key: 'opportunities',
    table: 'opportunities',
    title: 'Opportunity Publishing',
    subtitle: 'Publish calls, vacancies, scholarships, and partnership opportunities with deadlines.',
    orderColumn: 'deadline',
    orderAsc: true,
    supportsSchedule: true,
    supportsArchive: true,
  },
  resources: {
    key: 'resources',
    table: 'resources',
    title: 'Resource Management',
    subtitle: 'Publish bilingual guides, reports, publications, and educator learning materials.',
    orderColumn: 'updated_at',
    orderAsc: false,
    supportsSchedule: true,
    supportsArchive: true,
  },
  testimonials: {
    key: 'testimonials',
    table: 'testimonials',
    title: 'Testimonial Management',
    subtitle: 'Review, approve, publish, or unpublish community and educator testimonials.',
    orderColumn: 'created_at',
    orderAsc: false,
    supportsSchedule: false,
    supportsArchive: false,
  },
  events: {
    key: 'events',
    table: 'events',
    title: 'Events Management Foundation',
    subtitle: 'Configure event schedules, venues, bilingual agendas, capacities, and publishing states.',
    orderColumn: 'start_at',
    orderAsc: true,
    supportsSchedule: true,
    supportsArchive: true,
  },
};

function toLocalDatetimeValue(iso?: unknown): string {
  if (typeof iso !== 'string' || !iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toLocalDateValue(raw?: unknown): string {
  if (typeof raw !== 'string' || !raw) return new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10);
  return raw.slice(0, 10);
}

function arrayToLines(val: unknown): string {
  if (Array.isArray(val)) return val.map((v) => String(v)).join('\n');
  return '';
}

function linesToArray(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function resolvePublicPreviewHref(moduleKey: CollectionModuleKey, row: Record<string, unknown>): string | null {
  const slug = typeof row.slug === 'string' ? row.slug : '';
  if (moduleKey === 'pages') {
    if (slug === 'about-us' || slug === 'mission-vision') return '/en/about?preview=true';
    if (slug === 'home') return '/en';
    return '/en/about?preview=true';
  }
  if (moduleKey === 'events' && slug) return `/en/events/${slug}?preview=true`;
  if (moduleKey === 'articles' && slug) return `/en/news/${slug}?preview=true`;
  if (moduleKey === 'courses') return '/en/learning?preview=true';
  if (moduleKey === 'programmes') return '/en/our-work?preview=true';
  if (moduleKey === 'opportunities') return '/en/opportunities?preview=true';
  if (moduleKey === 'resources') return '/en/resources?preview=true';
  if (moduleKey === 'team') return '/en/leadership?preview=true';
  if (moduleKey === 'partners') return '/en/partners?preview=true';
  return null;
}

interface AdminCollectionManagerProps {
  moduleKey: CollectionModuleKey;
  canDelete: boolean;
  onFeedback: (feedback: FeedbackState) => void;
}

export function AdminCollectionManager({
  moduleKey,
  canDelete,
  onFeedback,
}: AdminCollectionManagerProps) {
  const cfg = MODULE_CONFIGS[moduleKey];

  const [records, setRecords] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);

  // Confirm dialogs
  const [deleteTarget, setDeleteTarget] = useState<Record<string, unknown> | null>(null);
  const [unpublishPending, setUnpublishPending] = useState<{
    id: string;
    nextStatus: CmsStatusValue;
  } | null>(null);

  // Shared bilingual & metadata form fields
  const [slug, setSlug] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleSw, setTitleSw] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [summarySw, setSummarySw] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodySw, setBodySw] = useState('');
  const [category, setCategory] = useState('');
  const [secondaryName, setSecondaryName] = useState('');
  const [urlField, setUrlField] = useState('');
  const [secondaryUrl, setSecondaryUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [booleanFlag, setBooleanFlag] = useState(false);
  const [publicFlag, setPublicFlag] = useState(true);
  const [isPlaceholder, setIsPlaceholder] = useState(false);
  const [status, setStatus] = useState<CmsStatusValue>('draft');
  const [scheduledAt, setScheduledAt] = useState('');

  // Event / Opportunity specific fields
  const [eventFormat, setEventFormat] = useState<'physical' | 'virtual' | 'hybrid'>('hybrid');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [regDeadline, setRegDeadline] = useState('');
  const [capacity, setCapacity] = useState(100);
  const [venueEn, setVenueEn] = useState('');
  const [venueSw, setVenueSw] = useState('');
  const [agendaEnText, setAgendaEnText] = useState('');
  const [agendaSwText, setAgendaSwText] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [eventMediaChoice, setEventMediaChoice] = useState<'image' | 'video'>('image');
  const [copiedVerifyId, setCopiedVerifyId] = useState<string | null>(null);
  const [fileType, setFileType] = useState('PDF');
  const [deadlineDate, setDeadlineDate] = useState(toLocalDateValue());
  const [deliveryMethod, setDeliveryMethod] = useState('online-live');
  const [availability, setAvailability] = useState('enquire');
  const [durationLabel, setDurationLabel] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setSlug('');
    setTitleEn('');
    setTitleSw('');
    setSummaryEn('');
    setSummarySw('');
    setBodyEn('');
    setBodySw('');
    setUrlField('');
    setSecondaryUrl('');
    setVideoUrl('');
    setEventMediaChoice('image');
    setSortOrder(0);
    setBooleanFlag(false);
    setPublicFlag(true);
    setIsPlaceholder(false);
    setStatus('draft');
    setScheduledAt('');
    setSecondaryName('');
    setVenueEn('');
    setVenueSw('');
    setAgendaEnText('');
    setAgendaSwText('');
    setFileType('PDF');
    setCapacity(100);
    setEventFormat('hybrid');
    setStartAt(toLocalDatetimeValue(new Date(Date.now() + 14 * 86400_000).toISOString()));
    setEndAt('');
    setRegDeadline('');
    setDeadlineDate(toLocalDateValue());
    setDeliveryMethod('online-live');
    setAvailability('enquire');
    setDurationLabel('');

    if (moduleKey === 'programmes') setCategory('teacher-development');
    else if (moduleKey === 'articles') setCategory('news');
    else if (moduleKey === 'courses') setCategory('english-communication');
    else if (moduleKey === 'opportunities') setCategory('call');
    else if (moduleKey === 'resources') setCategory('guide');
    else if (moduleKey === 'events') setCategory('Symposium');
    else setCategory('');
  };

  const loadRecords = async () => {
    setLoading(true);
    try {
      const rows = await listCmsRecords(cfg.table, cfg.orderColumn, cfg.orderAsc);
      setRecords(rows);
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : `Unable to load ${cfg.title}.`,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    resetForm();
    setEditorOpen(false);
    setSearch('');
    setStatusFilter('all');
    void loadRecords();
  }, [moduleKey]);

  const openCreate = () => {
    resetForm();
    setEditorOpen(true);
  };

  const openEdit = (row: Record<string, unknown>) => {
    resetForm();
    setEditingId(String(row.id));
    setStatus((row.status as CmsStatusValue) ?? 'draft');
    setScheduledAt(toLocalDatetimeValue(row.scheduled_publish_at));
    setIsPlaceholder(Boolean(row.is_placeholder));

    if (moduleKey === 'pages') {
      setSlug(String(row.slug ?? ''));
      setTitleEn(String(row.title_en ?? ''));
      setTitleSw(String(row.title_sw ?? ''));
      setBodyEn(String(row.body_en ?? ''));
      setBodySw(String(row.body_sw ?? ''));
    } else if (moduleKey === 'team') {
      setSecondaryName(String(row.full_name ?? ''));
      setTitleEn(String(row.role_en ?? ''));
      setTitleSw(String(row.role_sw ?? ''));
      setBodyEn(String(row.bio_en ?? ''));
      setBodySw(String(row.bio_sw ?? ''));
      setUrlField(String(row.photo_url ?? ''));
      setSortOrder(Number(row.sort_order ?? 0));
    } else if (moduleKey === 'programmes') {
      setSlug(String(row.slug ?? ''));
      setCategory(String(row.category ?? 'teacher-development'));
      setTitleEn(String(row.title_en ?? ''));
      setTitleSw(String(row.title_sw ?? ''));
      setSummaryEn(String(row.summary_en ?? ''));
      setSummarySw(String(row.summary_sw ?? ''));
      setBodyEn(String(row.description_en ?? ''));
      setBodySw(String(row.description_sw ?? ''));
      setUrlField(String(row.image_url ?? ''));
    } else if (moduleKey === 'partners') {
      setSecondaryName(String(row.name ?? ''));
      setBodyEn(String(row.description_en ?? ''));
      setBodySw(String(row.description_sw ?? ''));
      setUrlField(String(row.logo_url ?? ''));
      setSecondaryUrl(String(row.website_url ?? ''));
      setBooleanFlag(Boolean(row.verified));
      setSortOrder(Number(row.sort_order ?? 0));
    } else if (moduleKey === 'articles') {
      setSlug(String(row.slug ?? ''));
      setCategory(String(row.category ?? 'news'));
      setTitleEn(String(row.title_en ?? ''));
      setTitleSw(String(row.title_sw ?? ''));
      setSummaryEn(String(row.excerpt_en ?? ''));
      setSummarySw(String(row.excerpt_sw ?? ''));
      setBodyEn(String(row.body_en ?? ''));
      setBodySw(String(row.body_sw ?? ''));
      setSecondaryName(String(row.author_name ?? ''));
      setUrlField(String(row.image_url ?? ''));
    } else if (moduleKey === 'courses') {
      setSlug(String(row.slug ?? ''));
      setCategory(String(row.category ?? 'english-communication'));
      setTitleEn(String(row.title_en ?? ''));
      setTitleSw(String(row.title_sw ?? ''));
      setSummaryEn(String(row.summary_en ?? ''));
      setSummarySw(String(row.summary_sw ?? ''));
      setBodyEn(String(row.description_en ?? ''));
      setBodySw(String(row.description_sw ?? ''));
      setSecondaryName(String(row.instructor_name ?? ''));
      setDeliveryMethod(String(row.delivery_method ?? 'online-live'));
      setAvailability(String(row.availability ?? 'enquire'));
      setDurationLabel(String(row.duration_label ?? ''));
      setUrlField(String(row.image_url ?? ''));
      setSecondaryUrl(String(row.enquiry_url ?? ''));
    } else if (moduleKey === 'opportunities') {
      setSlug(String(row.slug ?? ''));
      setCategory(String(row.opportunity_type ?? 'call'));
      setTitleEn(String(row.title_en ?? ''));
      setTitleSw(String(row.title_sw ?? ''));
      setSummaryEn(String(row.summary_en ?? ''));
      setSummarySw(String(row.summary_sw ?? ''));
      setBodyEn(String(row.details_en ?? ''));
      setBodySw(String(row.details_sw ?? ''));
      setDeadlineDate(toLocalDateValue(row.deadline));
      setUrlField(String(row.external_url ?? ''));
    } else if (moduleKey === 'resources') {
      setSlug(String(row.slug ?? ''));
      setCategory(String(row.category ?? 'guide'));
      setTitleEn(String(row.title_en ?? ''));
      setTitleSw(String(row.title_sw ?? ''));
      setBodyEn(String(row.description_en ?? ''));
      setBodySw(String(row.description_sw ?? ''));
      setUrlField(String(row.file_url ?? ''));
      setFileType(String(row.file_type ?? 'PDF'));
      setPublicFlag(row.is_public !== false);
    } else if (moduleKey === 'testimonials') {
      setSecondaryName(String(row.author_name ?? ''));
      setTitleEn(String(row.author_role_en ?? ''));
      setTitleSw(String(row.author_role_sw ?? ''));
      setCategory(String(row.organisation ?? ''));
      setBodyEn(String(row.quote_en ?? ''));
      setBodySw(String(row.quote_sw ?? ''));
      setUrlField(String(row.photo_url ?? ''));
      setBooleanFlag(Boolean(row.approved));
    } else if (moduleKey === 'events') {
      setSlug(String(row.slug ?? ''));
      setTitleEn(String(row.title_en ?? ''));
      setTitleSw(String(row.title_sw ?? ''));
      setBodyEn(String(row.description_en ?? ''));
      setBodySw(String(row.description_sw ?? ''));
      setSecondaryName(String(row.organiser_name ?? 'Mwalimu Hub Kenya'));
      setCategory(String(row.category ?? 'Symposium'));
      setEventFormat((row.format as 'physical' | 'virtual' | 'hybrid') ?? 'hybrid');
      setStartAt(toLocalDatetimeValue(row.start_at));
      setEndAt(toLocalDatetimeValue(row.end_at));
      setRegDeadline(toLocalDatetimeValue(row.registration_deadline));
      setVenueEn(String(row.venue_en ?? ''));
      setVenueSw(String(row.venue_sw ?? ''));
      setAgendaEnText(arrayToLines(row.agenda_en));
      setAgendaSwText(arrayToLines(row.agenda_sw));
      setUrlField(String(row.image_url ?? ''));
      const existingVideo = String(row.video_url ?? '');
      setVideoUrl(existingVideo);
      setEventMediaChoice(existingVideo && !row.image_url ? 'video' : 'image');
      setCapacity(Number(row.capacity ?? 0));
      setBooleanFlag(Boolean(row.featured));
      setSummaryEn(String(row.ticket_summary_en ?? ''));
      setSummarySw(String(row.ticket_summary_sw ?? ''));
    }

    setEditorOpen(true);
  };

  const buildPayload = (targetStatus: CmsStatusValue): Record<string, unknown> => {
    if (urlField && !isSafeHttpOrRelativeUrl(urlField)) {
      throw new Error('Image/File/External URL must begin with https://, http://, or /');
    }
    if (videoUrl && !isSafeHttpOrRelativeUrl(videoUrl)) {
      throw new Error('Event Video URL must begin with https://, http://, or /');
    }
    if (secondaryUrl && !isSafeHttpOrRelativeUrl(secondaryUrl)) {
      throw new Error('Website URL must begin with https:// or http://');
    }
    if (targetStatus === 'scheduled' && cfg.supportsSchedule && !scheduledAt) {
      throw new Error('Select a scheduled publication date and time first.');
    }

    const computedSlug = sanitizeSlug(slug || titleEn);
    const scheduleFields = cfg.supportsSchedule
      ? {
          scheduled_publish_at:
            targetStatus === 'scheduled' && scheduledAt ? new Date(scheduledAt).toISOString() : null,
        }
      : {};

    switch (moduleKey) {
      case 'pages':
        if (!computedSlug) throw new Error('Page slug is required.');
        return {
          slug: computedSlug,
          title_en: titleEn.trim(),
          title_sw: titleSw.trim(),
          body_en: bodyEn.trim(),
          body_sw: bodySw.trim(),
          status: targetStatus,
          is_placeholder: isPlaceholder,
          ...scheduleFields,
        };
      case 'team':
        return {
          full_name: secondaryName.trim(),
          role_en: titleEn.trim(),
          role_sw: titleSw.trim(),
          bio_en: bodyEn.trim() || null,
          bio_sw: bodySw.trim() || null,
          photo_url: urlField.trim() || null,
          sort_order: Number(sortOrder) || 0,
          status: targetStatus === 'published' ? 'published' : 'draft',
          is_placeholder: isPlaceholder,
        };
      case 'programmes':
        if (!computedSlug) throw new Error('Programme slug is required.');
        return {
          slug: computedSlug,
          category: category || 'teacher-development',
          title_en: titleEn.trim(),
          title_sw: titleSw.trim(),
          summary_en: summaryEn.trim(),
          summary_sw: summarySw.trim(),
          description_en: bodyEn.trim() || null,
          description_sw: bodySw.trim() || null,
          image_url: urlField.trim() || null,
          status: targetStatus,
          is_placeholder: isPlaceholder,
          ...scheduleFields,
        };
      case 'partners':
        return {
          name: secondaryName.trim(),
          description_en: bodyEn.trim() || null,
          description_sw: bodySw.trim() || null,
          logo_url: urlField.trim() || null,
          website_url: secondaryUrl.trim() || null,
          verified: booleanFlag,
          sort_order: Number(sortOrder) || 0,
          status: targetStatus === 'published' ? 'published' : 'draft',
        };
      case 'articles':
        if (!computedSlug) throw new Error('Article slug is required.');
        return {
          slug: computedSlug,
          category: category || 'news',
          title_en: titleEn.trim(),
          title_sw: titleSw.trim(),
          excerpt_en: summaryEn.trim(),
          excerpt_sw: summarySw.trim(),
          body_en: bodyEn.trim(),
          body_sw: bodySw.trim(),
          author_name: secondaryName.trim() || null,
          image_url: urlField.trim() || null,
          published_at: targetStatus === 'published' ? new Date().toISOString() : null,
          status: targetStatus,
          is_placeholder: isPlaceholder,
          ...scheduleFields,
        };
      case 'courses':
        if (!computedSlug) throw new Error('Course slug is required.');
        return {
          slug: computedSlug,
          category: category || 'english-communication',
          title_en: titleEn.trim(),
          title_sw: titleSw.trim(),
          summary_en: summaryEn.trim(),
          summary_sw: summarySw.trim(),
          description_en: bodyEn.trim() || null,
          description_sw: bodySw.trim() || null,
          instructor_name: secondaryName.trim() || null,
          delivery_method: deliveryMethod,
          availability,
          duration_label: durationLabel.trim() || null,
          image_url: urlField.trim() || null,
          enquiry_url: secondaryUrl.trim() || null,
          status: targetStatus,
          is_placeholder: isPlaceholder,
          ...scheduleFields,
        };
      case 'opportunities':
        if (!computedSlug) throw new Error('Opportunity slug is required.');
        return {
          slug: computedSlug,
          opportunity_type: category || 'call',
          title_en: titleEn.trim(),
          title_sw: titleSw.trim(),
          summary_en: summaryEn.trim(),
          summary_sw: summarySw.trim(),
          details_en: bodyEn.trim() || null,
          details_sw: bodySw.trim() || null,
          deadline: deadlineDate,
          external_url: urlField.trim() || null,
          status: targetStatus,
          is_placeholder: isPlaceholder,
          ...scheduleFields,
        };
      case 'resources':
        if (!computedSlug) throw new Error('Resource slug is required.');
        return {
          slug: computedSlug,
          category: category || 'guide',
          title_en: titleEn.trim(),
          title_sw: titleSw.trim(),
          description_en: bodyEn.trim(),
          description_sw: bodySw.trim(),
          file_url: urlField.trim() || null,
          file_type: fileType.trim() || null,
          is_public: publicFlag,
          status: targetStatus,
          is_placeholder: isPlaceholder,
          ...scheduleFields,
        };
      case 'testimonials':
        return {
          author_name: secondaryName.trim(),
          author_role_en: titleEn.trim(),
          author_role_sw: titleSw.trim(),
          organisation: category.trim() || null,
          quote_en: bodyEn.trim(),
          quote_sw: bodySw.trim(),
          photo_url: urlField.trim() || null,
          approved: booleanFlag,
          status: targetStatus === 'published' ? 'published' : 'draft',
          is_placeholder: isPlaceholder,
        };
      case 'events':
        if (!computedSlug) throw new Error('Event slug is required.');
        if (!startAt) throw new Error('Event start date and time is required.');
        return {
          slug: computedSlug,
          title_en: titleEn.trim(),
          title_sw: titleSw.trim(),
          description_en: bodyEn.trim(),
          description_sw: bodySw.trim(),
          organiser_name: secondaryName.trim() || 'Mwalimu Hub Kenya',
          category: category.trim() || 'Symposium',
          format: eventFormat,
          start_at: new Date(startAt).toISOString(),
          end_at: endAt ? new Date(endAt).toISOString() : null,
          registration_deadline: regDeadline ? new Date(regDeadline).toISOString() : null,
          venue_en: venueEn.trim() || null,
          venue_sw: venueSw.trim() || null,
          agenda_en: linesToArray(agendaEnText),
          agenda_sw: linesToArray(agendaSwText),
          image_url: urlField.trim() || null,
          video_url: videoUrl.trim() || null,
          capacity: Math.max(0, Number(capacity) || 0),
          featured: booleanFlag,
          ticket_summary_en: summaryEn.trim() || null,
          ticket_summary_sw: summarySw.trim() || null,
          status: targetStatus,
          is_placeholder: isPlaceholder,
          ...scheduleFields,
        };
    }
  };

  const handleSave = async (e?: FormEvent, overrideStatus?: CmsStatusValue) => {
    if (e) e.preventDefault();
    const targetStatus = overrideStatus ?? status;
    setSaving(true);
    try {
      const payload = buildPayload(targetStatus);
      if (editingId) {
        await updateCmsRecord(cfg.table, editingId, payload);
        onFeedback({ type: 'success', message: `${cfg.title} item updated (${targetStatus}).` });
      } else {
        await createCmsRecord(cfg.table, payload);
        onFeedback({ type: 'success', message: `New ${cfg.title} entry created (${targetStatus}).` });
      }
      setEditorOpen(false);
      resetForm();
      await loadRecords();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save entry.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (row: Record<string, unknown>, nextStatus: CmsStatusValue) => {
    const id = String(row.id);
    if (row.status === 'published' && (nextStatus === 'draft' || nextStatus === 'archived')) {
      setUnpublishPending({ id, nextStatus });
      return;
    }
    setSaving(true);
    try {
      await updateCmsPublicationStatus(
        cfg.table,
        id,
        nextStatus,
        (row.scheduled_publish_at as string | null) ?? undefined,
      );
      onFeedback({ type: 'success', message: `Entry status updated to ${nextStatus}.` });
      await loadRecords();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update status.',
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmUnpublishAction = async () => {
    if (!unpublishPending) return;
    setSaving(true);
    try {
      await updateCmsPublicationStatus(cfg.table, unpublishPending.id, unpublishPending.nextStatus);
      onFeedback({
        type: 'success',
        message: `Entry moved to ${unpublishPending.nextStatus}.`,
      });
      await loadRecords();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to unpublish entry.',
      });
    } finally {
      setSaving(false);
      setUnpublishPending(null);
    }
  };

  const confirmDeleteAction = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteCmsRecord(cfg.table, String(deleteTarget.id));
      onFeedback({ type: 'success', message: 'Record permanently deleted from Cloud Firestore.' });
      if (editingId === String(deleteTarget.id)) {
        setEditorOpen(false);
        resetForm();
      }
      await loadRecords();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Delete failed (Administrator role required).',
      });
    } finally {
      setSaving(false);
      setDeleteTarget(null);
    }
  };

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        row.title_en,
        row.title_sw,
        row.full_name,
        row.name,
        row.author_name,
        row.slug,
        row.category,
        row.opportunity_type,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [records, search, statusFilter]);

  const rowTitle = (row: Record<string, unknown>) =>
    String(row.title_en ?? row.full_name ?? row.name ?? row.author_name ?? row.slug ?? row.id);

  const rowSubtitle = (row: Record<string, unknown>) => {
    if (moduleKey === 'team') return `${String(row.role_en ?? '')} · Order ${String(row.sort_order ?? 0)}`;
    if (moduleKey === 'partners')
      return `${row.verified ? 'Verified Partner' : 'Pending Verification'} · Order ${String(row.sort_order ?? 0)}`;
    if (moduleKey === 'testimonials')
      return `${String(row.author_role_en ?? '')} · ${row.approved ? 'Approved' : 'Pending Approval'}`;
    if (moduleKey === 'events')
      return `${String(row.format ?? '')} · ${row.start_at ? new Date(String(row.start_at)).toLocaleDateString() : ''} · Cap ${String(row.capacity ?? 0)}`;
    if (moduleKey === 'courses')
      return `${String(row.category ?? '')} · ${String(row.availability ?? 'enquire')} · ${String(row.delivery_method ?? '')}`;
    if (moduleKey === 'opportunities')
      return `${String(row.opportunity_type ?? '')} · Deadline ${String(row.deadline ?? '')}`;
    return String(row.slug ?? row.category ?? '');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">{cfg.title}</h2>
          <p className="text-sm text-[#64748B]">{cfg.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadRecords()}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Create New</span>
          </button>
        </div>
      </div>

      {editorOpen && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="font-display text-lg font-bold text-[#102B55]">
              {editingId ? 'Edit Record' : 'Create New Entry'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditorOpen(false);
                resetForm();
              }}
              className="text-xs font-semibold text-[#64748B] hover:text-[#102B55]"
            >
              Close Editor
            </button>
          </div>

          {/* Slug + Category / Type rows */}
          {['pages', 'programmes', 'articles', 'courses', 'opportunities', 'resources', 'events'].includes(moduleKey) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cms-slug" className="block text-xs font-semibold text-[#102B55] mb-1">
                  URL Slug *
                </label>
                <input
                  id="cms-slug"
                  type="text"
                  required
                  placeholder="auto-generated-from-title"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>

              {moduleKey === 'programmes' && (
                <div>
                  <label htmlFor="cms-prog-cat" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Programme Category *
                  </label>
                  <select
                    id="cms-prog-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="teacher-development">Teacher Development</option>
                    <option value="digital-education">Digital Education</option>
                    <option value="innovation">Education Innovation</option>
                    <option value="collaboration">Collaborative Initiatives</option>
                  </select>
                </div>
              )}

              {moduleKey === 'articles' && (
                <div>
                  <label htmlFor="cms-art-cat" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Article Category *
                  </label>
                  <select
                    id="cms-art-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="news">News</option>
                    <option value="insight">Insight</option>
                    <option value="notice">Notice</option>
                    <option value="announcement">Announcement</option>
                  </select>
                </div>
              )}

              {moduleKey === 'courses' && (
                <div>
                  <label htmlFor="cms-course-cat" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Course Category *
                  </label>
                  <select
                    id="cms-course-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="english-communication">English &amp; Communication</option>
                    <option value="academic-writing">Academic &amp; Professional Writing</option>
                    <option value="digital-ai-skills">Digital Skills &amp; AI Literacy</option>
                    <option value="career-migration-english">Career &amp; Migration English</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              )}

              {moduleKey === 'opportunities' && (
                <div>
                  <label htmlFor="cms-opp-type" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Opportunity Type *
                  </label>
                  <select
                    id="cms-opp-type"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="call">Open Call</option>
                    <option value="vacancy">Vacancy / Role</option>
                    <option value="scholarship">Scholarship / Fellowship</option>
                    <option value="partnership">Partnership Call</option>
                  </select>
                </div>
              )}

              {moduleKey === 'resources' && (
                <div>
                  <label htmlFor="cms-res-cat" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Resource Category *
                  </label>
                  <select
                    id="cms-res-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="publication">Publication</option>
                    <option value="report">Report</option>
                    <option value="guide">Educator Guide</option>
                    <option value="learning-material">Learning Material</option>
                  </select>
                </div>
              )}

              {moduleKey === 'events' && (
                <div>
                  <label htmlFor="cms-ev-cat" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Event Category *
                  </label>
                  <input
                    id="cms-ev-cat"
                    type="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Symposium, Workshop, Conference"
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}
            </div>
          )}

          {/* Non-bilingual primary identity fields for team / partners / testimonials */}
          {moduleKey === 'team' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label htmlFor="cms-team-name" className="block text-xs font-semibold text-[#102B55] mb-1">
                  Full Name *
                </label>
                <input
                  id="cms-team-name"
                  type="text"
                  required
                  value={secondaryName}
                  onChange={(e) => setSecondaryName(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="cms-team-order" className="block text-xs font-semibold text-[#102B55] mb-1">
                  Display Order
                </label>
                <input
                  id="cms-team-order"
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {moduleKey === 'partners' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label htmlFor="cms-partner-name" className="block text-xs font-semibold text-[#102B55] mb-1">
                  Partner Organisation Name *
                </label>
                <input
                  id="cms-partner-name"
                  type="text"
                  required
                  value={secondaryName}
                  onChange={(e) => setSecondaryName(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="cms-partner-order" className="block text-xs font-semibold text-[#102B55] mb-1">
                  Display Order
                </label>
                <input
                  id="cms-partner-order"
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {moduleKey === 'testimonials' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cms-test-author" className="block text-xs font-semibold text-[#102B55] mb-1">
                  Author Full Name *
                </label>
                <input
                  id="cms-test-author"
                  type="text"
                  required
                  value={secondaryName}
                  onChange={(e) => setSecondaryName(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="cms-test-org" className="block text-xs font-semibold text-[#102B55] mb-1">
                  Institution / School
                </label>
                <input
                  id="cms-test-org"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {/* Primary Bilingual Title / Role */}
          {moduleKey !== 'partners' && (
            <BilingualField
              idPrefix="cms-title"
              label={
                moduleKey === 'team' || moduleKey === 'testimonials' ? 'Role / Title' : 'Title'
              }
              enValue={titleEn}
              swValue={titleSw}
              onChangeEn={setTitleEn}
              onChangeSw={setTitleSw}
              required
            />
          )}

          {/* Bilingual Summary / Excerpt / Ticket Summary */}
          {['programmes', 'articles', 'courses', 'opportunities', 'events'].includes(moduleKey) && (
            <BilingualField
              idPrefix="cms-summary"
              label={moduleKey === 'events' ? 'Ticket Summary' : 'Summary / Excerpt'}
              enValue={summaryEn}
              swValue={summarySw}
              onChangeEn={setSummaryEn}
              onChangeSw={setSummarySw}
              multiline
              rows={2}
              required={moduleKey !== 'events'}
            />
          )}

          {/* Bilingual Body / Quote / Bio */}
          <BilingualField
            idPrefix="cms-body"
            label={
              moduleKey === 'testimonials'
                ? 'Quote'
                : moduleKey === 'team'
                  ? 'Biography'
                  : 'Detailed Description / Body'
            }
            enValue={bodyEn}
            swValue={bodySw}
            onChangeEn={setBodyEn}
            onChangeSw={setBodySw}
            multiline
            rows={moduleKey === 'pages' || moduleKey === 'articles' ? 6 : 4}
            required={['pages', 'articles', 'resources', 'testimonials', 'events'].includes(moduleKey)}
          />

          {moduleKey === 'articles' && (
            <div>
              <label htmlFor="cms-article-author" className="block text-xs font-semibold text-[#102B55] mb-1">
                Author Name (Optional)
              </label>
              <input
                id="cms-article-author"
                type="text"
                placeholder="e.g. Teachers in Tech Editorial Team"
                value={secondaryName}
                onChange={(e) => setSecondaryName(e.target.value)}
                className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          )}

          {moduleKey === 'courses' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-100 pt-4">
              <div>
                <label htmlFor="course-instructor" className="block text-xs font-semibold text-[#102B55] mb-1">
                  Verified Instructor
                </label>
                <input
                  id="course-instructor"
                  type="text"
                  placeholder="Educator name"
                  value={secondaryName}
                  onChange={(e) => setSecondaryName(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="course-delivery" className="block text-xs font-semibold text-[#102B55] mb-1">
                  Delivery Method *
                </label>
                <select
                  id="course-delivery"
                  value={deliveryMethod}
                  onChange={(e) => setDeliveryMethod(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="online-live">Online (Live Sessions)</option>
                  <option value="online-self-paced">Online (Self-Paced)</option>
                  <option value="blended">Blended</option>
                  <option value="in-person">In-Person</option>
                </select>
              </div>
              <div>
                <label htmlFor="course-availability" className="block text-xs font-semibold text-[#102B55] mb-1">
                  Availability Status *
                </label>
                <select
                  id="course-availability"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="enquire">Enquire for Schedule</option>
                  <option value="coming-soon">Coming Soon</option>
                  <option value="open">Open for Enrolment</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div>
                <label htmlFor="course-duration" className="block text-xs font-semibold text-[#102B55] mb-1">
                  Duration Label
                </label>
                <input
                  id="course-duration"
                  type="text"
                  placeholder="e.g. 6 Weeks"
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {/* Event Schedule, Venue & Agenda */}
          {moduleKey === 'events' && (
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="ev-format" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Format *
                  </label>
                  <select
                    id="ev-format"
                    value={eventFormat}
                    onChange={(e) => setEventFormat(e.target.value as 'physical' | 'virtual' | 'hybrid')}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="physical">In-Person (Physical)</option>
                    <option value="virtual">Virtual</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ev-start" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Start Date & Time *
                  </label>
                  <input
                    id="ev-start"
                    type="datetime-local"
                    required
                    value={startAt}
                    onChange={(e) => setStartAt(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="ev-end" className="block text-xs font-semibold text-[#102B55] mb-1">
                    End Date & Time
                  </label>
                  <input
                    id="ev-end"
                    type="datetime-local"
                    value={endAt}
                    onChange={(e) => setEndAt(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="ev-cap" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Seat Capacity *
                  </label>
                  <input
                    id="ev-cap"
                    type="number"
                    min={0}
                    required
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ev-org" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Organiser Name
                  </label>
                  <input
                    id="ev-org"
                    type="text"
                    value={secondaryName}
                    onChange={(e) => setSecondaryName(e.target.value)}
                    placeholder="Mwalimu Hub Kenya"
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="ev-reg-deadline" className="block text-xs font-semibold text-[#102B55] mb-1">
                    Registration Deadline
                  </label>
                  <input
                    id="ev-reg-deadline"
                    type="datetime-local"
                    value={regDeadline}
                    onChange={(e) => setRegDeadline(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <BilingualField
                idPrefix="ev-venue"
                label="Venue / Access Location"
                enValue={venueEn}
                swValue={venueSw}
                onChangeEn={setVenueEn}
                onChangeSw={setVenueSw}
              />

              <BilingualField
                idPrefix="ev-agenda"
                label="Agenda Items (One session per line)"
                enValue={agendaEnText}
                swValue={agendaSwText}
                onChangeEn={setAgendaEnText}
                onChangeSw={setAgendaSwText}
                multiline
                rows={4}
              />
            </div>
          )}

          {/* Opportunity deadline */}
          {moduleKey === 'opportunities' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="opp-deadline" className="block text-xs font-semibold text-[#102B55] mb-1">
                  Application Deadline *
                </label>
                <input
                  id="opp-deadline"
                  type="date"
                  required
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="opp-url" className="block text-xs font-semibold text-[#102B55] mb-1">
                  External Application URL
                </label>
                <input
                  id="opp-url"
                  type="text"
                  placeholder="https://..."
                  value={urlField}
                  onChange={(e) => setUrlField(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {/* URL & Metadata fields */}
          {['team', 'programmes', 'partners', 'articles', 'courses', 'resources', 'testimonials', 'events'].includes(
            moduleKey,
          ) && (
            <div className="space-y-4">
              {moduleKey === 'events' ? (
                <div className="bg-[#F4F7FB] border border-slate-200 rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#102B55]">
                        Event Cover Media (Picture or Video Alternative)
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Upload an event video (MP4/WebM) or paste a YouTube/Vimeo link as an alternative to the event cover photo.
                      </p>
                    </div>
                    <div className="inline-flex p-1 bg-white border border-slate-200 rounded-lg gap-1">
                      <button
                        type="button"
                        onClick={() => setEventMediaChoice('image')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                          eventMediaChoice === 'image'
                            ? 'bg-[#102B55] text-white'
                            : 'text-[#64748B] hover:text-[#102B55]'
                        }`}
                      >
                        <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Event Picture</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEventMediaChoice('video')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                          eventMediaChoice === 'video'
                            ? 'bg-[#102B55] text-white'
                            : 'text-[#64748B] hover:text-[#102B55]'
                        }`}
                      >
                        <Video className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Event Video</span>
                      </button>
                    </div>
                  </div>

                  {eventMediaChoice === 'image' ? (
                    <MediaUrlField
                      id="cms-media-url"
                      label="Event Cover Picture URL (Optional)"
                      value={urlField}
                      onChange={setUrlField}
                      bucket="public-media"
                      mediaType="image"
                      placeholder="https://... or /assets/..."
                    />
                  ) : (
                    <MediaUrlField
                      id="cms-event-video-url"
                      label="Event Video URL (MP4/WebM upload or YouTube/Vimeo link)"
                      value={videoUrl}
                      onChange={setVideoUrl}
                      bucket="public-media"
                      mediaType="video"
                      placeholder="https://youtube.com/watch?v=... or uploaded MP4"
                    />
                  )}

                  {videoUrl.trim() && eventMediaChoice === 'image' && (
                    <p className="text-[11px] text-[#2563EB]">
                      Video also linked ({videoUrl.trim()}). Visitors will see the event video player with this picture as poster.
                    </p>
                  )}
                </div>
              ) : (
                <MediaUrlField
                  id="cms-media-url"
                  label={
                    moduleKey === 'resources'
                      ? 'Resource Document URL'
                      : moduleKey === 'partners'
                        ? 'Partner Logo URL'
                        : 'Featured Image / Photo URL'
                  }
                  value={urlField}
                  onChange={setUrlField}
                  bucket={moduleKey === 'resources' ? 'private-documents' : 'public-media'}
                  mediaType={moduleKey === 'resources' ? 'document' : 'image'}
                  placeholder="https://... or /assets/..."
                />
              )}

              {(moduleKey === 'partners' || moduleKey === 'courses') && (
                <div>
                  <label htmlFor="cms-partner-site" className="block text-xs font-semibold text-[#102B55] mb-1">
                    {moduleKey === 'courses' ? 'External Enquiry / Enrolment URL (Optional)' : 'Partner Website URL'}
                  </label>
                  <input
                    id="cms-partner-site"
                    type="url"
                    placeholder="https://..."
                    value={secondaryUrl}
                    onChange={(e) => setSecondaryUrl(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              {moduleKey === 'resources' && (
                <div>
                  <label htmlFor="cms-file-type" className="block text-xs font-semibold text-[#102B55] mb-1">
                    File Format Label
                  </label>
                  <input
                    id="cms-file-type"
                    type="text"
                    placeholder="PDF, DOCX, Video"
                    value={fileType}
                    onChange={(e) => setFileType(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}
            </div>
          )}

          {/* Governance Toggles */}
          <div className="flex flex-wrap gap-6 text-xs text-[#102B55]">
            {moduleKey === 'partners' && (
              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={booleanFlag}
                  onChange={(e) => setBooleanFlag(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#2563EB]"
                />
                <span>Verified Institutional Partner (Required for public visibility)</span>
              </label>
            )}

            {moduleKey === 'testimonials' && (
              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={booleanFlag}
                  onChange={(e) => setBooleanFlag(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#2563EB]"
                />
                <span>Approved for Public Display (Moderation Verified)</span>
              </label>
            )}

            {moduleKey === 'events' && (
              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={booleanFlag}
                  onChange={(e) => setBooleanFlag(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#2563EB]"
                />
                <span>Feature Event on Homepage</span>
              </label>
            )}

            {moduleKey === 'resources' && (
              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={publicFlag}
                  onChange={(e) => setPublicFlag(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#2563EB]"
                />
                <span>Publicly Accessible Download</span>
              </label>
            )}

            {moduleKey !== 'partners' && (
              <label className="inline-flex items-center gap-2 text-[#64748B]">
                <input
                  type="checkbox"
                  checked={isPlaceholder}
                  onChange={(e) => setIsPlaceholder(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#2563EB]"
                />
                <span>Mark as demonstration / placeholder record</span>
              </label>
            )}
          </div>

          <StatusControlRow
            status={status}
            supportsSchedule={cfg.supportsSchedule}
            supportsArchive={cfg.supportsArchive}
            scheduledAt={scheduledAt}
            onScheduledAtChange={setScheduledAt}
            busy={saving}
            onTransition={(nextStatus) => {
              setStatus(nextStatus);
              void handleSave(undefined, nextStatus);
            }}
          />
        </form>
      )}

      {/* Search & Status Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${cfg.title.toLowerCase()}...`}
            aria-label={`Search ${cfg.title}`}
            className="w-full min-h-[42px] pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by publication status"
          className="min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
        >
          <option value="all">All Statuses ({records.length})</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          {cfg.supportsSchedule && <option value="scheduled">Scheduled</option>}
          {cfg.supportsArchive && <option value="archived">Archived</option>}
        </select>
      </div>

      {/* Records List */}
      {loading ? (
        <div className="space-y-3">
          <SkeletonCard heightClass="h-24" />
          <SkeletonCard heightClass="h-24" />
        </div>
      ) : filteredRecords.length === 0 ? (
        <AdminEmptyState
          title="No matching entries found"
          description="Create a new bilingual entry or adjust your status filter."
        />
      ) : (
        <div className="space-y-3">
          {filteredRecords.map((row) => {
            const id = String(row.id);
            const rowStatus = String(row.status ?? 'draft') as CmsStatusValue;
            return (
              <div
                key={id}
                className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-[#102B55] truncate">
                      {rowTitle(row)}
                    </h3>
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md ${
                        rowStatus === 'published'
                          ? 'bg-emerald-50 text-emerald-700'
                          : rowStatus === 'scheduled'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-slate-100 text-[#64748B]'
                      }`}
                    >
                      {rowStatus}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] truncate">{rowSubtitle(row)}</p>
                  {rowStatus === 'scheduled' && Boolean(row.scheduled_publish_at) && (
                    <p className="inline-flex items-center gap-1 text-[11px] text-[#2563EB]">
                      <Calendar className="w-3 h-3" aria-hidden="true" />
                      <span>
                        Scheduled: {new Date(String(row.scheduled_publish_at)).toLocaleString()}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(row)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#102B55] bg-[#F4F7FB] border border-slate-200 rounded-lg hover:border-[#2563EB]"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {rowStatus !== 'published' ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleQuickStatus(row, 'published')}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Publish
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleQuickStatus(row, 'draft')}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
                    >
                      Unpublish
                    </button>
                  )}

                  {moduleKey === 'events' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const link = `${window.location.origin}/verify-tickets/${id}`;
                          void navigator.clipboard.writeText(link).then(() => {
                            setCopiedVerifyId(id);
                            window.setTimeout(() => setCopiedVerifyId(null), 2500);
                          });
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:border-[#2563EB] whitespace-nowrap shrink-0"
                      >
                        {copiedVerifyId === id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                        )}
                        <span>{copiedVerifyId === id ? 'Copied Link' : 'Copy Verify Link'}</span>
                      </button>
                      <Link
                        to={`/verify-tickets/${id}`}
                        className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap shrink-0"
                      >
                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Verify Gate</span>
                      </Link>
                    </>
                  )}

                  {(() => {
                    const previewHref = resolvePublicPreviewHref(moduleKey, row);
                    if (!previewHref) return null;
                    return (
                      <Link
                        to={previewHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] bg-blue-50/70 border border-blue-200 rounded-lg hover:bg-blue-50 whitespace-nowrap shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Preview</span>
                      </Link>
                    );
                  })()}

                  {moduleKey === 'partners' && typeof row.website_url === 'string' && isSafeHttpOrRelativeUrl(row.website_url) && (
                    <a
                      href={row.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visit ${rowTitle(row)}`}
                      className="min-h-[38px] inline-flex items-center px-2.5 text-[#64748B] hover:text-[#2563EB]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}

                  {canDelete && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setDeleteTarget(row)}
                      aria-label={`Delete ${rowTitle(row)}`}
                      className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(unpublishPending)}
        title="Unpublish Live Content?"
        description="This entry will immediately disappear from the public Mwalimu Hub Kenya website until published again."
        confirmLabel="Unpublish"
        destructive
        busy={saving}
        onCancel={() => setUnpublishPending(null)}
        onConfirm={() => void confirmUnpublishAction()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Permanently Delete Record?"
        description={`Are you sure you want to permanently delete "${deleteTarget ? rowTitle(deleteTarget) : ''}"? This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        destructive
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDeleteAction()}
      />
    </div>
  );
}
