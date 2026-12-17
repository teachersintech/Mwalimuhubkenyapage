import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Columns2,
  ExternalLink,
  Image as ImageIcon,
  Upload,
  X,
} from 'lucide-react';
import {
  listMediaAssetsAdmin,
  uploadMediaAssetAdmin,
  type CmsStatusValue,
  type MediaAssetRow,
} from '../../lib/supabase/admin-cms.ts';

export interface FeedbackState {
  type: 'success' | 'error';
  message: string;
}

export function AdminFeedback({
  feedback,
  onDismiss,
}: {
  feedback: FeedbackState | null;
  onDismiss: () => void;
}) {
  if (!feedback) return null;

  const isSuccess = feedback.type === 'success';
  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${
        isSuccess
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
          : 'bg-rose-50 border-rose-200 text-rose-900'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
        ) : (
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
        )}
        <span>{feedback.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-current opacity-70 hover:opacity-100 p-0.5"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = true,
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1B36]/50 backdrop-blur-xs"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
        <h2 id="confirm-dialog-title" className="font-display text-lg font-bold text-[#102B55]">
          {title}
        </h2>
        <p className="text-sm text-[#64748B] leading-relaxed">{description}</p>
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#102B55] border border-slate-300 rounded-lg hover:bg-[#F4F7FB] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`min-h-[40px] px-4 py-2 text-xs font-semibold text-white rounded-lg disabled:opacity-50 ${
              destructive
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
            }`}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface BilingualFieldProps {
  idPrefix: string;
  label: string;
  enValue: string;
  swValue: string;
  onChangeEn: (val: string) => void;
  onChangeSw: (val: string) => void;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
}

export function BilingualField({
  idPrefix,
  label,
  enValue,
  swValue,
  onChangeEn,
  onChangeSw,
  multiline = false,
  rows = 4,
  required = false,
}: BilingualFieldProps) {
  const [viewMode, setViewMode] = useState<'en' | 'sw' | 'both'>('en');

  const renderEnInput = () => (
    <div>
      <label
        htmlFor={`${idPrefix}-en`}
        className="block text-xs font-semibold text-[#102B55] mb-1.5"
      >
        {label} (English){required ? ' *' : ''}
      </label>
      {multiline ? (
        <textarea
          id={`${idPrefix}-en`}
          rows={rows}
          required={required}
          value={enValue}
          onChange={(e) => onChangeEn(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
        />
      ) : (
        <input
          id={`${idPrefix}-en`}
          type="text"
          required={required}
          value={enValue}
          onChange={(e) => onChangeEn(e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
        />
      )}
    </div>
  );

  const renderSwInput = () => (
    <div>
      <label
        htmlFor={`${idPrefix}-sw`}
        className="block text-xs font-semibold text-[#102B55] mb-1.5"
      >
        {label} (Kiswahili){required ? ' *' : ''}
      </label>
      {multiline ? (
        <textarea
          id={`${idPrefix}-sw`}
          rows={rows}
          required={required}
          value={swValue}
          onChange={(e) => onChangeSw(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
        />
      ) : (
        <input
          id={`${idPrefix}-sw`}
          type="text"
          required={required}
          value={swValue}
          onChange={(e) => onChangeSw(e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
        />
      )}
    </div>
  );

  return (
    <div className="space-y-2.5 bg-[#F4F7FB]/60 border border-slate-200 rounded-xl p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#102B55]">
          {label}
          {required ? ' *' : ''}
        </span>
        <div className="inline-flex items-center p-0.5 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setViewMode('en')}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              viewMode === 'en'
                ? 'bg-[#102B55] text-white'
                : 'text-[#64748B] hover:text-[#102B55]'
            }`}
          >
            English {enValue.trim() ? '·' : ''}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('sw')}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              viewMode === 'sw'
                ? 'bg-[#102B55] text-white'
                : 'text-[#64748B] hover:text-[#102B55]'
            }`}
          >
            Kiswahili {swValue.trim() ? '·' : ''}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('both')}
            title="Compare side-by-side"
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
              viewMode === 'both'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#64748B] hover:text-[#102B55]'
            }`}
          >
            <Columns2 className="w-3 h-3" aria-hidden="true" />
            <span>Both</span>
          </button>
        </div>
      </div>

      {viewMode === 'both' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderEnInput()}
          {renderSwInput()}
        </div>
      ) : viewMode === 'en' ? (
        renderEnInput()
      ) : (
        renderSwInput()
      )}
    </div>
  );
}

interface MediaUrlFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  bucket?: 'public-media' | 'private-documents';
  mediaType?: 'image' | 'video' | 'document';
  placeholder?: string;
}

export function MediaUrlField({
  id,
  label,
  value,
  onChange,
  bucket = 'public-media',
  mediaType = 'image',
  placeholder = 'https://... or /assets/...',
}: MediaUrlFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [libraryItems, setLibraryItems] = useState<MediaAssetRow[]>([]);
  const [loadingLib, setLoadingLib] = useState(false);
  const [imgPreviewFailed, setImgPreviewFailed] = useState(false);

  useEffect(() => {
    setImgPreviewFailed(false);
  }, [value]);

  const openLibrary = async () => {
    setPickerOpen(true);
    setLoadingLib(true);
    try {
      const rows = await listMediaAssetsAdmin();
      setLibraryItems(
        rows.filter((r) => (mediaType === 'document' ? true : r.media_type === mediaType)),
      );
    } catch {
      setLibraryItems([]);
    } finally {
      setLoadingLib(false);
    }
  };

  const handleUpload = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const asset = await uploadMediaAssetAdmin({
        file,
        bucket,
        mediaType,
        altEn: file.name,
        altSw: file.name,
      });
      onChange(asset.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const acceptAttr =
    mediaType === 'document'
      ? 'application/pdf,.pdf,.docx,.csv'
      : mediaType === 'video'
        ? 'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov'
        : 'image/png,image/jpeg,image/webp,image/svg+xml';

  return (
    <div className="space-y-2.5">
      <label htmlFor={id} className="block text-xs font-semibold text-[#102B55]">
        {label}
      </label>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          id={id}
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
        />
        <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-[#102B55] hover:bg-[#F4F7FB] cursor-pointer min-h-[42px] shrink-0">
          <Upload className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
          <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          <input
            type="file"
            accept={acceptAttr}
            className="sr-only"
            disabled={uploading}
            onChange={(e) => void handleUpload(e.target.files?.[0] ?? null)}
          />
        </label>
        <button
          type="button"
          onClick={() => void openLibrary()}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#F4F7FB] border border-slate-300 rounded-lg text-xs font-semibold text-[#102B55] hover:border-[#2563EB] min-h-[42px] shrink-0"
        >
          <ImageIcon className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
          <span>Library</span>
        </button>
      </div>

      {uploadError && <p className="text-xs text-rose-700">{uploadError}</p>}

      {value.trim() && mediaType === 'image' && !imgPreviewFailed && (
        <div className="flex items-center gap-3 p-2.5 bg-[#F4F7FB] border border-slate-200 rounded-lg">
          <img
            src={value}
            alt="Preview"
            onError={() => setImgPreviewFailed(true)}
            className="w-16 h-12 object-cover rounded-md border border-slate-200 bg-white shrink-0"
          />
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-semibold text-[#102B55] truncate">Live Media Preview</p>
            <p className="text-[#64748B] truncate font-mono text-[11px]">{value}</p>
          </div>
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open media in new tab"
            className="p-2 text-[#64748B] hover:text-[#2563EB]"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      )}

      {value.trim() && mediaType === 'video' && (
        <div className="p-2.5 bg-[#F4F7FB] border border-slate-200 rounded-lg space-y-2">
          {!/youtube\.com|youtu\.be|vimeo\.com/i.test(value) ? (
            <video
              src={value}
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-48 rounded-md bg-[#0A1B36]"
            />
          ) : null}
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="font-semibold text-[#102B55] truncate">Event Video Linked</p>
              <p className="text-[#64748B] truncate font-mono text-[11px]">{value}</p>
            </div>
            <a
              href={value}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open video in new tab"
              className="p-2 text-[#64748B] hover:text-[#2563EB] shrink-0"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      {pickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose from Media Library"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1B36]/50 backdrop-blur-xs"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-xl space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-base font-bold text-[#102B55]">
                Select Asset from Media Library
              </h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close media picker"
                className="p-1.5 text-[#64748B] hover:text-[#102B55]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
              {loadingLib ? (
                <p className="text-xs text-[#64748B] py-6 text-center">Loading media library...</p>
              ) : libraryItems.length === 0 ? (
                <p className="text-xs text-[#64748B] py-6 text-center">
                  No uploaded assets found yet. Upload an image directly above or in Media Library.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {libraryItems.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        onChange(asset.url);
                        setPickerOpen(false);
                      }}
                      className="text-left border border-slate-200 rounded-xl overflow-hidden hover:border-[#2563EB] transition-colors bg-[#F4F7FB]"
                    >
                      {asset.media_type === 'image' ? (
                        <img
                          src={asset.url}
                          alt={asset.alt_en || asset.file_name}
                          className="w-full h-24 object-cover bg-white"
                        />
                      ) : (
                        <div className="w-full h-24 flex items-center justify-center text-xs font-mono text-[#102B55] bg-white">
                          {asset.media_type.toUpperCase()}
                        </div>
                      )}
                      <p className="p-2 text-[11px] font-semibold text-[#102B55] truncate">
                        {asset.file_name}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface StatusControlRowProps {
  status: CmsStatusValue;
  supportsSchedule: boolean;
  supportsArchive: boolean;
  scheduledAt: string;
  onScheduledAtChange: (value: string) => void;
  onTransition: (nextStatus: CmsStatusValue) => void;
  busy?: boolean;
}

export function StatusControlRow({
  status,
  supportsSchedule,
  supportsArchive,
  scheduledAt,
  onScheduledAtChange,
  onTransition,
  busy = false,
}: StatusControlRowProps) {
  return (
    <div className="bg-[#F4F7FB] border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#102B55]">
          Publication Status: <span className="capitalize text-[#2563EB]">{status}</span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => onTransition('published')}
          className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
        >
          Publish Now
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => onTransition('draft')}
          className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
        >
          {status === 'published' ? 'Unpublish to Draft' : 'Save as Draft'}
        </button>

        {supportsArchive && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onTransition('archived')}
            className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#64748B] bg-white border border-slate-300 rounded-lg hover:text-[#102B55] disabled:opacity-50"
          >
            Archive
          </button>
        )}
      </div>

      {supportsSchedule && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-slate-200">
          <label htmlFor="schedule-publish-input" className="text-xs font-medium text-[#64748B]">
            Schedule publish:
          </label>
          <input
            id="schedule-publish-input"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => onScheduledAtChange(e.target.value)}
            className="min-h-[38px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
          />
          <button
            type="button"
            disabled={busy || !scheduledAt}
            onClick={() => onTransition('scheduled')}
            className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            Schedule
          </button>
        </div>
      )}
    </div>
  );
}

export function AdminEmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-1.5">
      <p className="font-display text-base font-bold text-[#102B55]">{title}</p>
      <p className="text-sm text-[#64748B] max-w-md mx-auto">{description}</p>
    </div>
  );
}
