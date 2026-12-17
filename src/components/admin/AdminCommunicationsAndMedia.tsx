import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Mail,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteContactMessageAdmin,
  deleteMediaAssetAdmin,
  deleteSubscriberAdmin,
  isSafeHttpOrRelativeUrl,
  listActivityLogsAdmin,
  listContactMessagesAdmin,
  listMediaAssetsAdmin,
  listSubscribersAdmin,
  updateContactMessageStatusAdmin,
  updateSubscriberStatusAdmin,
  uploadMediaAssetAdmin,
  type ActivityLogRow,
  type ContactMessageRow,
  type MediaAssetRow,
  type NewsletterSubscriberRow,
} from '../../lib/supabase/admin-cms.ts';
import {
  AdminEmptyState,
  BilingualField,
  ConfirmDialog,
  type FeedbackState,
} from './AdminPrimitives.tsx';
import { SkeletonCard } from '../ui/index.ts';

function sanitizeCsvCell(val: string): string {
  const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function MediaLibraryManager({
  canDelete,
  onFeedback,
}: {
  canDelete: boolean;
  onFeedback: (f: FeedbackState) => void;
}) {
  const [assets, setAssets] = useState<MediaAssetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAssetRow | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [bucket, setBucket] = useState<'public-media' | 'private-documents'>('public-media');
  const [mediaType, setMediaType] = useState<'image' | 'video' | 'document'>('image');
  const [altEn, setAltEn] = useState('');
  const [altSw, setAltSw] = useState('');
  const [captionEn, setCaptionEn] = useState('');
  const [captionSw, setCaptionSw] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      setAssets(await listMediaAssetsAdmin());
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load Media Library.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      onFeedback({ type: 'error', message: 'Choose a file to upload first.' });
      return;
    }
    setUploading(true);
    try {
      await uploadMediaAssetAdmin({
        file: selectedFile,
        bucket,
        mediaType,
        altEn,
        altSw,
        captionEn,
        captionSw,
      });
      setSelectedFile(null);
      setAltEn('');
      setAltSw('');
      setCaptionEn('');
      setCaptionSw('');
      onFeedback({ type: 'success', message: 'Media file uploaded and indexed in Cloud Firestore.' });
      await load();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'File upload failed.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = async (asset: MediaAssetRow) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onFeedback({ type: 'error', message: 'Unable to copy URL to clipboard.' });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setUploading(true);
    try {
      await deleteMediaAssetAdmin(deleteTarget);
      onFeedback({ type: 'success', message: 'Media asset removed from Storage and database.' });
      await load();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete media asset.',
      });
    } finally {
      setUploading(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">Media Library</h2>
          <p className="text-sm text-[#64748B]">
            Upload public brand assets or private documents to Firebase Storage with bilingual captions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      <form onSubmit={handleUpload} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="media-file-input" className="block text-xs font-semibold text-[#102B55] mb-1">
              Select File *
            </label>
            <input
              id="media-file-input"
              type="file"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-[#64748B] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-slate-300 file:bg-[#F4F7FB] file:text-xs file:font-semibold file:text-[#102B55]"
            />
          </div>

          <div>
            <label htmlFor="media-bucket-select" className="block text-xs font-semibold text-[#102B55] mb-1">
              Storage Bucket
            </label>
            <select
              id="media-bucket-select"
              value={bucket}
              onChange={(e) => setBucket(e.target.value as 'public-media' | 'private-documents')}
              className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
            >
              <option value="public-media">public-media (Public Website Assets)</option>
              <option value="private-documents">private-documents (Restricted Staff Files)</option>
            </select>
          </div>

          <div>
            <label htmlFor="media-type-select" className="block text-xs font-semibold text-[#102B55] mb-1">
              Asset Type
            </label>
            <select
              id="media-type-select"
              value={mediaType}
              onChange={(e) => setMediaType(e.target.value as 'image' | 'video' | 'document')}
              className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
            >
              <option value="image">Image</option>
              <option value="document">Document</option>
              <option value="video">Video</option>
            </select>
          </div>
        </div>

        <BilingualField
          idPrefix="media-alt"
          label="Alternative Text"
          enValue={altEn}
          swValue={altSw}
          onChangeEn={setAltEn}
          onChangeSw={setAltSw}
        />

        <BilingualField
          idPrefix="media-caption"
          label="Caption"
          enValue={captionEn}
          swValue={captionSw}
          onChangeEn={setCaptionEn}
          onChangeSw={setCaptionSw}
        />

        <button
          type="submit"
          disabled={uploading}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span>{uploading ? 'Uploading...' : 'Upload to Firebase Storage'}</span>
        </button>
      </form>

      {loading ? (
        <SkeletonCard heightClass="h-48" />
      ) : assets.length === 0 ? (
        <AdminEmptyState
          title="No media uploaded yet"
          description="Upload images or PDF guides above to use across pages, events, and publications."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                {asset.media_type === 'image' && asset.is_public && isSafeHttpOrRelativeUrl(asset.url) ? (
                  <img
                    src={asset.url}
                    alt={asset.alt_en || asset.file_name}
                    className="w-full h-36 object-cover rounded-lg bg-[#F4F7FB] border border-slate-100"
                  />
                ) : (
                  <div className="w-full h-24 rounded-lg bg-[#F4F7FB] border border-slate-100 flex items-center justify-center text-[#64748B]">
                    {asset.media_type === 'image' ? (
                      <ImageIcon className="w-6 h-6" aria-hidden="true" />
                    ) : (
                      <FileText className="w-6 h-6" aria-hidden="true" />
                    )}
                  </div>
                )}
                <p className="text-sm font-semibold text-[#102B55] truncate" title={asset.file_name}>
                  {asset.file_name}
                </p>
                <p className="text-xs text-[#64748B]">
                  {asset.storage_bucket} · {asset.media_type}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => void handleCopy(asset)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#102B55] bg-[#F4F7FB] border border-slate-200 rounded-lg hover:border-[#2563EB]"
                >
                  {copiedId === asset.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedId === asset.id ? 'Copied' : 'Copy Path/URL'}</span>
                </button>

                {canDelete && (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => setDeleteTarget(asset)}
                    className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Media Asset?"
        description={`Remove "${deleteTarget?.file_name ?? ''}" from Firebase Storage and the media index? Linked public pages will lose this URL.`}
        confirmLabel="Delete File"
        destructive
        busy={uploading}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}

export function ContactInboxManager({ onFeedback }: { onFeedback: (f: FeedbackState) => void }) {
  const [messages, setMessages] = useState<ContactMessageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'read' | 'resolved'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<ContactMessageRow | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const rows = await listContactMessagesAdmin();
      setMessages(rows);
      const initialNotes: Record<string, string> = {};
      for (const r of rows) {
        initialNotes[r.id] = r.admin_notes ?? '';
      }
      setNotesDraft(initialNotes);
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load Contact Inbox.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateStatus = async (
    id: string,
    status: 'unread' | 'read' | 'resolved',
    markReplied = false,
  ) => {
    setBusyId(id);
    try {
      await updateContactMessageStatusAdmin(id, status, {
        adminNotes: notesDraft[id],
        markReplied,
      });
      onFeedback({
        type: 'success',
        message: markReplied
          ? `Enquiry marked as ${status} and reply recorded.`
          : `Enquiry marked as ${status}.`,
      });
      await load();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update enquiry status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteContactMessageAdmin(deleteTarget.id);
      onFeedback({ type: 'success', message: 'Contact message deleted.' });
      await load();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete contact message.',
      });
    } finally {
      setBusyId(null);
      setDeleteTarget(null);
    }
  };

  const unreadCount = useMemo(
    () => messages.filter((m) => m.status === 'unread').length,
    [messages],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-2xl font-bold text-[#102B55]">
              Contact Enquiry Inbox
            </h2>
            {unreadCount > 0 && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="text-sm text-[#64748B]">
            Review, triage, record notes, reply by email, and resolve enquiries from the public Contact page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'unread' | 'read' | 'resolved')}
            aria-label="Filter enquiries by status"
            className="min-h-[42px] px-3 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
          >
            <option value="all">All ({messages.length})</option>
            <option value="unread">Unread ({unreadCount})</option>
            <option value="read">Read</option>
            <option value="resolved">Resolved</option>
          </select>
          <button
            type="button"
            onClick={() => void load()}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search enquiries by sender name, email, subject, or message..."
        aria-label="Search contact enquiries"
        className="w-full min-h-[42px] px-3.5 text-sm bg-white border border-slate-300 rounded-lg"
      />

      {loading ? (
        <SkeletonCard heightClass="h-48" />
      ) : filtered.length === 0 ? (
        <AdminEmptyState
          title="No contact enquiries"
          description="Submitted public enquiries appear here securely for administrator triage."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((msg) => (
            <div key={msg.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Mail className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                    <h3 className="font-display text-base font-bold text-[#102B55]">{msg.subject}</h3>
                    <span
                      className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-md ${
                        msg.status === 'unread'
                          ? 'bg-amber-50 text-amber-800'
                          : msg.status === 'resolved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-[#64748B]'
                      }`}
                    >
                      {msg.status}
                    </span>
                    {msg.replied_at && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-[#2563EB]">
                        Replied {new Date(msg.replied_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B]">
                    From {msg.name} · {msg.email}
                    {msg.phone ? ` · ${msg.phone}` : ''} · {new Date(msg.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                    onClick={() => void updateStatus(msg.id, msg.status === 'unread' ? 'read' : msg.status, true)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#2563EB] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reply by Email</span>
                  </a>
                  {msg.status !== 'read' && (
                    <button
                      type="button"
                      disabled={busyId === msg.id}
                      onClick={() => void updateStatus(msg.id, 'read')}
                      className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#102B55] bg-[#F4F7FB] border border-slate-200 rounded-lg hover:border-[#2563EB]"
                    >
                      Mark Read
                    </button>
                  )}
                  {msg.status !== 'resolved' ? (
                    <button
                      type="button"
                      disabled={busyId === msg.id}
                      onClick={() => void updateStatus(msg.id, 'resolved')}
                      className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700"
                    >
                      Resolve
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === msg.id}
                      onClick={() => void updateStatus(msg.id, 'unread')}
                      className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg"
                    >
                      Reopen
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === msg.id}
                    onClick={() => setDeleteTarget(msg)}
                    className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#172033] whitespace-pre-wrap leading-relaxed bg-[#F4F7FB] rounded-lg p-3.5">
                {msg.message}
              </p>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  value={notesDraft[msg.id] ?? ''}
                  onChange={(e) =>
                    setNotesDraft((prev) => ({ ...prev, [msg.id]: e.target.value }))
                  }
                  placeholder="Internal triage or follow-up note (admin only)..."
                  aria-label={`Internal follow-up note for ${msg.subject}`}
                  className="flex-1 min-h-[36px] px-3 text-xs bg-white border border-slate-200 rounded-lg"
                />
                <button
                  type="button"
                  disabled={busyId === msg.id}
                  onClick={() => void updateStatus(msg.id, msg.status, false)}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB] shrink-0"
                >
                  Save Note
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Contact Enquiry?"
        description={`Permanently delete the enquiry "${deleteTarget?.subject ?? ''}" from ${deleteTarget?.name ?? ''}?`}
        confirmLabel="Delete Message"
        destructive
        busy={Boolean(busyId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

export function NewsletterSubscribersManager({
  onFeedback,
}: {
  onFeedback: (f: FeedbackState) => void;
}) {
  const [subscribers, setSubscribers] = useState<NewsletterSubscriberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'unsubscribed'>('all');
  const [deleteTarget, setDeleteTarget] = useState<NewsletterSubscriberRow | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setSubscribers(await listSubscribersAdmin());
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load newsletter subscribers.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleStatus = async (sub: NewsletterSubscriberRow) => {
    const next = sub.status === 'active' ? 'unsubscribed' : 'active';
    setBusyId(sub.id);
    try {
      await updateSubscriberStatusAdmin(sub.id, next);
      onFeedback({ type: 'success', message: `${sub.email} updated to ${next}.` });
      await load();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update subscriber.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteSubscriberAdmin(deleteTarget.id);
      onFeedback({ type: 'success', message: 'Subscriber record deleted.' });
      await load();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete subscriber.',
      });
    } finally {
      setBusyId(null);
      setDeleteTarget(null);
    }
  };

  const filtered = useMemo(
    () => subscribers.filter((s) => statusFilter === 'all' || s.status === statusFilter),
    [subscribers, statusFilter],
  );

  const exportCsv = () => {
    const header = [
      'Email',
      'Language',
      'Consent Given',
      'Consent Source',
      'Status',
      'Confirmation Email Sent At',
      'Subscribed At',
    ].map(sanitizeCsvCell);
    const rows = filtered.map((s) =>
      [
        s.email,
        s.preferred_language,
        String(s.consent_given),
        s.consent_source ?? 'website-form',
        s.status,
        s.confirmation_sent_at ?? 'Pending email provider',
        s.created_at,
      ]
        .map(sanitizeCsvCell)
        .join(','),
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mwalimu-hub-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            Newsletter Subscriber Management
          </h2>
          <p className="text-sm text-[#64748B]">
            View consent-verified subscribers, confirmation email status, language segments, or export CSV.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'unsubscribed')}
            aria-label="Filter subscribers"
            className="min-h-[42px] px-3 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
          >
            <option value="all">All ({subscribers.length})</option>
            <option value="active">Active</option>
            <option value="unsubscribed">Unsubscribed</option>
          </select>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB] disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {loading ? (
        <SkeletonCard heightClass="h-48" />
      ) : filtered.length === 0 ? (
        <AdminEmptyState
          title="No subscribers found"
          description="Subscribers who opt in via the website footer or newsletter form appear here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {filtered.map((sub) => (
            <div
              key={sub.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[#102B55]">{sub.email}</p>
                  <span
                    className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-md ${
                      sub.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-[#64748B]'
                    }`}
                  >
                    {sub.status}
                  </span>
                </div>
                <p className="text-xs text-[#64748B]">
                  Language: {sub.preferred_language.toUpperCase()} · Source:{' '}
                  {sub.consent_source ?? 'website-form'} · Confirmation email:{' '}
                  {sub.confirmation_sent_at
                    ? `Confirmed ${new Date(sub.confirmation_sent_at).toLocaleDateString()}`
                    : 'Not yet delivered'}{' '}
                  · {new Date(sub.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === sub.id}
                  onClick={() => void toggleStatus(sub)}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#102B55] bg-[#F4F7FB] border border-slate-200 rounded-lg hover:border-[#2563EB]"
                >
                  {sub.status === 'active' ? 'Unsubscribe' : 'Reactivate'}
                </button>
                <button
                  type="button"
                  disabled={busyId === sub.id}
                  onClick={() => setDeleteTarget(sub)}
                  className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Subscriber Record?"
        description={`Permanently delete ${deleteTarget?.email ?? ''} from the newsletter subscriber registry?`}
        confirmLabel="Remove Subscriber"
        destructive
        busy={Boolean(busyId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

export function ActivityLogsViewer({ onFeedback }: { onFeedback: (f: FeedbackState) => void }) {
  const [logs, setLogs] = useState<ActivityLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [entityFilter, setEntityFilter] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      setLogs(await listActivityLogsAdmin(100));
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load activity logs.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = entityFilter.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.action.toLowerCase().includes(q) ||
        l.entity_type.toLowerCase().includes(q) ||
        l.entity_id.toLowerCase().includes(q),
    );
  }, [logs, entityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">Activity Logs</h2>
          <p className="text-sm text-[#64748B]">
            Immutable Cloud Firestore audit trail recording CMS updates, publishing changes, and governance events.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh Logs</span>
        </button>
      </div>

      <input
        type="search"
        value={entityFilter}
        onChange={(e) => setEntityFilter(e.target.value)}
        placeholder="Filter logs by action or entity (e.g. articles, site_settings)..."
        aria-label="Filter activity logs"
        className="w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
      />

      {loading ? (
        <SkeletonCard heightClass="h-64" />
      ) : filtered.length === 0 ? (
        <AdminEmptyState
          title="No activity logs recorded"
          description="CMS saves, role assignments, and governance actions appear automatically here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {filtered.map((log) => (
            <div
              key={log.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="space-y-1 min-w-0">
                <p className="font-semibold text-[#102B55]">{log.action}</p>
                <p className="text-[#64748B] truncate">
                  {log.entity_type} · {log.entity_id}
                </p>
              </div>
              <span className="font-mono text-[#64748B] shrink-0">
                {new Date(log.created_at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
