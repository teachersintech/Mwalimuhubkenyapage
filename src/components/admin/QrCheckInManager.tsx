import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Ban,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  QrCode,
  RefreshCw,
  Search,
  ShieldX,
  XCircle,
} from 'lucide-react';
import {
  buildAttendeesCsvContent,
  fetchEventAttendanceStatsAdmin,
  listCmsRecords,
  listEventCheckInsAdmin,
  listEventRegistrationsAdmin,
  sanitizeSlug,
  verifyEventTicketCheckInAdmin,
  type AdminCheckInLogRow,
  type CheckInOutcome,
  type CheckInVerificationResult,
  type EventAttendanceStats,
} from '../../lib/supabase/admin-cms.ts';
import { AdminEmptyState, type FeedbackState } from './AdminPrimitives.tsx';
import { SkeletonCard } from '../ui/index.ts';

interface QrCheckInManagerProps {
  initialEventId?: string;
  creatorMode?: boolean;
  onFeedback: (feedback: FeedbackState) => void;
}

const OUTCOME_STYLES: Record<
  CheckInOutcome,
  { label: string; container: string; badge: string; icon: typeof CheckCircle2 }
> = {
  valid: {
    label: 'VALID · ADMITTED',
    container: 'bg-emerald-50 border-emerald-400 text-emerald-950',
    badge: 'bg-emerald-700 text-white',
    icon: CheckCircle2,
  },
  'already-used': {
    label: 'ALREADY USED · DUPLICATE BLOCKED',
    container: 'bg-amber-50 border-amber-400 text-amber-950',
    badge: 'bg-amber-700 text-white',
    icon: AlertTriangle,
  },
  unpaid: {
    label: 'UNPAID · PAYMENT REQUIRED',
    container: 'bg-orange-50 border-orange-400 text-orange-950',
    badge: 'bg-orange-700 text-white',
    icon: Clock,
  },
  cancelled: {
    label: 'CANCELLED / REFUNDED',
    container: 'bg-slate-100 border-slate-400 text-slate-900',
    badge: 'bg-slate-700 text-white',
    icon: Ban,
  },
  invalid: {
    label: 'INVALID TICKET',
    container: 'bg-rose-50 border-rose-400 text-rose-950',
    badge: 'bg-rose-700 text-white',
    icon: XCircle,
  },
};

export function QrCheckInManager({
  initialEventId,
  creatorMode = false,
  onFeedback,
}: QrCheckInManagerProps) {
  const [events, setEvents] = useState<Record<string, unknown>[]>([]);
  const [selectedEventId, setSelectedEventId] = useState(initialEventId ?? '');
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingStats, setLoadingStats] = useState(false);

  const [stats, setStats] = useState<EventAttendanceStats | null>(null);
  const [checkIns, setCheckIns] = useState<AdminCheckInLogRow[]>([]);
  const [manualInput, setManualInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [lastResult, setLastResult] = useState<CheckInVerificationResult | null>(null);
  const [exporting, setExporting] = useState(false);
  const [copiedGateLink, setCopiedGateLink] = useState(false);

  // Camera scanner state
  const [cameraState, setCameraState] = useState<
    'idle' | 'requesting' | 'active' | 'denied' | 'unsupported'
  >('idle');
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const scanLockRef = useRef<{ payload: string; untilMs: number }>({ payload: '', untilMs: 0 });

  const selectedEvent = useMemo(
    () => events.find((e) => String(e.id) === selectedEventId) ?? null,
    [events, selectedEventId],
  );

  const stopCamera = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraState((prev) => (prev === 'active' || prev === 'requesting' ? 'idle' : prev));
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const loadEvents = useCallback(async () => {
    setLoadingEvents(true);
    try {
      const rows = await listCmsRecords('events', 'start_at', true);
      setEvents(rows);
      if (rows.length > 0) {
        const matchedInitial =
          initialEventId && rows.some((r) => String(r.id) === initialEventId)
            ? initialEventId
            : '';
        if (matchedInitial) {
          setSelectedEventId(matchedInitial);
        } else if (!selectedEventId || !rows.some((r) => String(r.id) === selectedEventId)) {
          setSelectedEventId(String(rows[0].id));
        }
      }
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load events for check-in.',
      });
    } finally {
      setLoadingEvents(false);
    }
  }, [initialEventId, onFeedback, selectedEventId]);

  const loadAttendanceData = useCallback(
    async (eventId: string) => {
      if (!eventId) return;
      setLoadingStats(true);
      try {
        const [statsData, logRows] = await Promise.all([
          fetchEventAttendanceStatsAdmin(eventId),
          listEventCheckInsAdmin(eventId, 80),
        ]);
        setStats(statsData);
        setCheckIns(logRows);
      } catch (err) {
        onFeedback({
          type: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Unable to load event attendance statistics from Cloud Firestore.',
        });
      } finally {
        setLoadingStats(false);
      }
    },
    [onFeedback],
  );

  useEffect(() => {
    void loadEvents();
  }, []);

  useEffect(() => {
    if (initialEventId && events.some((e) => String(e.id) === initialEventId)) {
      setSelectedEventId(initialEventId);
    }
  }, [initialEventId, events]);

  useEffect(() => {
    if (selectedEventId) {
      setLastResult(null);
      void loadAttendanceData(selectedEventId);
    }
  }, [selectedEventId, loadAttendanceData]);

  const processVerification = useCallback(
    async (rawPayload: string) => {
      if (!selectedEventId || verifying) return;
      setVerifying(true);
      try {
        const res = await verifyEventTicketCheckInAdmin(selectedEventId, rawPayload);
        setLastResult(res);
        setManualInput('');
        await loadAttendanceData(selectedEventId);
      } catch (err) {
        onFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : 'Check-in verification failed.',
        });
      } finally {
        setVerifying(false);
      }
    },
    [selectedEventId, verifying, loadAttendanceData, onFeedback],
  );

  const startCamera = async () => {
    setCameraError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('unsupported');
      setCameraError(
        'Camera capture is not available in this browser context. Use the manual ticket code box or a handheld scanner below.',
      );
      return;
    }

    stopCamera();
    setCameraState('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      setCameraState('active');

      // Attach stream after render
      window.setTimeout(async () => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play().catch(() => {});

        timerRef.current = window.setInterval(() => {
          const vid = videoRef.current;
          const canvas = canvasRef.current;
          if (!vid || !canvas || vid.readyState < 2 || vid.videoWidth === 0) return;

          canvas.width = vid.videoWidth;
          canvas.height = vid.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return;

          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (decoded?.data) {
            const now = Date.now();
            const val = decoded.data.trim();
            if (scanLockRef.current.payload === val && now < scanLockRef.current.untilMs) {
              return;
            }
            scanLockRef.current = { payload: val, untilMs: now + 3000 };
            void processVerification(val);
          }
        }, 180);
      }, 60);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Camera permission was denied.';
      setCameraState('denied');
      setCameraError(
        `Camera access denied or unavailable (${msg}). Allow camera access in browser settings or enter ticket codes below.`,
      );
    }
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    await processVerification(manualInput);
  };

  const handleExportAttendees = async () => {
    if (!selectedEventId) return;
    setExporting(true);
    try {
      const regs = await listEventRegistrationsAdmin(selectedEventId);
      if (regs.length === 0) {
        onFeedback({ type: 'error', message: 'No attendee registrations found to export.' });
        return;
      }
      const csv = buildAttendeesCsvContent(regs);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const slug = sanitizeSlug(String(selectedEvent?.slug ?? 'event'));
      anchor.href = url;
      anchor.download = `mwalimu-hub-attendance-${slug}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      onFeedback({ type: 'success', message: 'Attendee check-in report exported as CSV.' });
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to export attendee report.',
      });
    } finally {
      setExporting(false);
    }
  };

  if (loadingEvents) {
    return <SkeletonCard heightClass="h-64" />;
  }

  const turnoutPct =
    stats && stats.issued_tickets > 0
      ? Math.round((stats.checked_in_tickets / stats.issued_tickets) * 100)
      : 0;

  const activeOutcomeMeta = lastResult ? OUTCOME_STYLES[lastResult.result] : null;
  const OutcomeIcon = activeOutcomeMeta?.icon ?? QrCode;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            QR Event Check-In & Gate Control
          </h2>
          <p className="text-sm text-[#64748B]">
            Scan educator QR passes via mobile or desktop camera, verify payment & event matching atomically, and monitor live turnout.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!selectedEventId}
            onClick={() => void loadAttendanceData(selectedEventId)}
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh Stats</span>
          </button>
          <button
            type="button"
            disabled={!selectedEventId || exporting}
            onClick={() => void handleExportAttendees()}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{exporting ? 'Exporting...' : 'Export Attendee CSV'}</span>
          </button>
        </div>
      </div>

      {events.length === 0 ? (
        <AdminEmptyState
          title="No events found"
          description="Create and publish an event inside Events Foundation before opening gate check-in."
        />
      ) : (
        <>
          {/* Event Selector & Creator Verification Link */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <label htmlFor="checkin-event-select" className="block text-xs font-semibold text-[#102B55] mb-1">
                Active Check-In Event *
              </label>
              <select
                id="checkin-event-select"
                value={selectedEventId}
                onChange={(e) => {
                  stopCamera();
                  setSelectedEventId(e.target.value);
                }}
                className="w-full min-h-[44px] px-3 text-sm border border-slate-300 rounded-lg bg-white font-medium text-[#102B55]"
              >
                {events.map((ev) => (
                  <option key={String(ev.id)} value={String(ev.id)}>
                    {String(ev.title_en)} · {new Date(String(ev.start_at)).toLocaleDateString()} ({String(ev.status)})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#64748B] mt-1.5">
                Tickets issued for any other event are automatically rejected as Invalid when scanned here.
              </p>
            </div>

            {selectedEventId && (
              <div className="border-t border-slate-100 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#102B55]">
                    Ticket Verification Link for Event Creators
                  </p>
                  <p className="text-[11px] text-[#64748B] font-mono truncate">
                    {typeof window !== 'undefined'
                      ? `${window.location.origin}/verify-tickets/${selectedEventId}`
                      : `/verify-tickets/${selectedEventId}`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const gateUrl = `${window.location.origin}/verify-tickets/${selectedEventId}`;
                      void navigator.clipboard.writeText(gateUrl).then(() => {
                        setCopiedGateLink(true);
                        window.setTimeout(() => setCopiedGateLink(false), 2500);
                      });
                    }}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#102B55] bg-[#F4F7FB] border border-slate-300 rounded-lg hover:border-[#2563EB]"
                  >
                    {copiedGateLink ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                    )}
                    <span>{copiedGateLink ? 'Copied Verify Link' : 'Copy Verify Link'}</span>
                  </button>
                  {!creatorMode && (
                    <Link
                      to={`/verify-tickets/${selectedEventId}`}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#102B55] rounded-lg hover:bg-[#173A72]"
                    >
                      <span>Open Dedicated Gate Link</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Scanner + Verification Outcome Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-[#102B55] inline-flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
                  <span>Gate QR Scanner</span>
                </h3>
                {cameraState === 'active' ? (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-lg hover:bg-rose-100"
                  >
                    <CameraOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Stop Camera</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8]"
                  >
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{cameraState === 'requesting' ? 'Starting...' : 'Start Camera Scanner'}</span>
                  </button>
                )}
              </div>

              {cameraState === 'active' ? (
                <div className="relative rounded-xl overflow-hidden bg-[#0A1B36] aspect-[4/3] border border-slate-300">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <div className="w-48 h-48 sm:w-56 sm:h-56 border-2 border-white/80 rounded-2xl shadow-[0_0_0_9999px_rgba(10,27,54,0.35)]" />
                  </div>
                  <canvas ref={canvasRef} className="hidden" />
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-[#F4F7FB] p-6 text-center space-y-2">
                  <Camera className="w-8 h-8 text-[#64748B] mx-auto" aria-hidden="true" />
                  <p className="text-xs font-semibold text-[#102B55]">
                    {cameraState === 'denied' || cameraState === 'unsupported'
                      ? 'Camera Unavailable'
                      : 'Ready to Scan QR Passes'}
                  </p>
                  <p className="text-xs text-[#64748B] max-w-sm mx-auto">
                    {cameraError ||
                      'Tap Start Camera Scanner to grant rear-camera permission, or use manual entry / handheld barcode input below.'}
                  </p>
                </div>
              )}

              <form onSubmit={handleManualSubmit} className="space-y-2 pt-2 border-t border-slate-100">
                <label htmlFor="manual-qr-input" className="block text-xs font-semibold text-[#102B55]">
                  Manual Ticket Code or QR Payload
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search
                      className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="manual-qr-input"
                      type="text"
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      placeholder="MHK-AB12CD34EF or MHK1|..."
                      className="w-full min-h-[42px] pl-9 pr-3 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={verifying || !manualInput.trim()}
                    className="min-h-[42px] px-4 py-2 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] disabled:opacity-50 shrink-0"
                  >
                    {verifying ? 'Checking...' : 'Verify & Admit'}
                  </button>
                </div>
              </form>
            </section>

            {/* Scan Result Banner & Reference Guide */}
            <section className="lg:col-span-6 space-y-4">
              {lastResult && activeOutcomeMeta ? (
                <div
                  role="status"
                  aria-live="polite"
                  className={`border-2 rounded-xl p-5 space-y-3 ${activeOutcomeMeta.container}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold tracking-wide ${activeOutcomeMeta.badge}`}
                    >
                      <OutcomeIcon className="w-4 h-4" aria-hidden="true" />
                      <span>{activeOutcomeMeta.label}</span>
                    </span>
                    {lastResult.scanned_at && (
                      <span className="text-[11px] font-medium tabular-nums opacity-80">
                        {new Date(lastResult.scanned_at).toLocaleTimeString()}
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-semibold">{lastResult.reason}</p>

                  <dl className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-current/15">
                    <div>
                      <dt className="opacity-75">Ticket Code</dt>
                      <dd className="font-mono font-bold">{lastResult.ticket_code || '—'}</dd>
                    </div>
                    <div>
                      <dt className="opacity-75">Attendee</dt>
                      <dd className="font-bold">{lastResult.attendee_name || '—'}</dd>
                    </div>
                    <div>
                      <dt className="opacity-75">Category / Payment</dt>
                      <dd className="font-semibold capitalize">
                        {lastResult.ticket_category || '—'}
                        {lastResult.payment_status ? ` · ${lastResult.payment_status}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="opacity-75">Admitted At</dt>
                      <dd className="font-semibold tabular-nums">
                        {lastResult.checked_in_at
                          ? new Date(lastResult.checked_in_at).toLocaleString()
                          : 'Not admitted'}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-2 text-[#102B55]">
                    <ShieldX className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
                    <h3 className="font-display text-base font-bold">
                      Atomic Check-In Validation States
                    </h3>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Every scan executes an atomic Cloud Firestore transaction so two gates scanning simultaneously cannot admit the same ticket twice.
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <li className="rounded-lg px-3 py-2 bg-emerald-50 border border-emerald-200 font-semibold text-emerald-900">
                      Valid — Paid/Free & unused
                    </li>
                    <li className="rounded-lg px-3 py-2 bg-amber-50 border border-amber-200 font-semibold text-amber-900">
                      Already used — Re-entry blocked
                    </li>
                    <li className="rounded-lg px-3 py-2 bg-orange-50 border border-orange-200 font-semibold text-orange-900">
                      Unpaid — Pending payment
                    </li>
                    <li className="rounded-lg px-3 py-2 bg-slate-100 border border-slate-300 font-semibold text-slate-900">
                      Cancelled — Refunded / voided
                    </li>
                    <li className="sm:col-span-2 rounded-lg px-3 py-2 bg-rose-50 border border-rose-200 font-semibold text-rose-900">
                      Invalid — Unknown code, wrong event, or tampered QR token
                    </li>
                  </ul>
                </div>
              )}

              {/* Live Attendance Statistics */}
              {loadingStats && !stats ? (
                <SkeletonCard heightClass="h-40" />
              ) : (
                stats && (
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-[#102B55]">
                        Live Event Attendance Statistics
                      </h3>
                      <span className="text-xs font-bold text-[#2563EB] tabular-nums">
                        {turnoutPct}% Checked In
                      </span>
                    </div>

                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#2563EB] transition-all"
                        style={{ width: `${Math.min(100, turnoutPct)}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="bg-[#F4F7FB] rounded-lg p-3">
                        <p className="text-[#64748B]">Checked In</p>
                        <p className="font-display text-lg font-bold text-emerald-700 tabular-nums">
                          {stats.checked_in_tickets} / {stats.issued_tickets}
                        </p>
                      </div>
                      <div className="bg-[#F4F7FB] rounded-lg p-3">
                        <p className="text-[#64748B]">Unused Passes</p>
                        <p className="font-display text-lg font-bold text-[#102B55] tabular-nums">
                          {stats.unused_valid_tickets}
                        </p>
                      </div>
                      <div className="bg-[#F4F7FB] rounded-lg p-3">
                        <p className="text-[#64748B]">Pending / Unpaid</p>
                        <p className="font-display text-lg font-bold text-amber-700 tabular-nums">
                          {stats.pending_registrations}
                        </p>
                      </div>
                      <div className="bg-[#F4F7FB] rounded-lg p-3">
                        <p className="text-[#64748B]">Capacity</p>
                        <p className="font-display text-lg font-bold text-[#102B55] tabular-nums">
                          {stats.registered_count} / {stats.capacity || '∞'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-[11px] text-[#64748B] border-t border-slate-100 pt-3 tabular-nums">
                      <span>Scans: {stats.total_scan_attempts}</span>
                      <span>Valid: {stats.valid_scans}</span>
                      <span>Already Used: {stats.already_used_scans}</span>
                      <span>Unpaid: {stats.unpaid_scans}</span>
                      <span>Cancelled: {stats.cancelled_scans}</span>
                      <span>Invalid: {stats.invalid_scans}</span>
                      <span>Confirmed Revenue: KES {stats.confirmed_revenue_kes.toLocaleString()}</span>
                    </div>
                  </div>
                )
              )}
            </section>
          </div>

          {/* Check-In Log Table */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#102B55]">
                Check-In Verification Feed ({checkIns.length})
              </h3>
            </div>

            {checkIns.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                No QR scans recorded for this event yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[#64748B] bg-[#F4F7FB]">
                      <th className="py-2.5 px-3 font-semibold">Timestamp</th>
                      <th className="py-2.5 px-3 font-semibold">Ticket Code</th>
                      <th className="py-2.5 px-3 font-semibold">Attendee</th>
                      <th className="py-2.5 px-3 font-semibold">Category</th>
                      <th className="py-2.5 px-3 font-semibold">Result</th>
                      <th className="py-2.5 px-3 font-semibold">Scanned By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {checkIns.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2.5 px-3 tabular-nums text-[#64748B] whitespace-nowrap">
                          {new Date(row.scanned_at).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-[#102B55]">
                          {row.ticket_code}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-[#172033]">
                          {row.attendee_name}
                        </td>
                        <td className="py-2.5 px-3 text-[#64748B]">{row.ticket_category}</td>
                        <td className="py-2.5 px-3 font-bold uppercase text-[11px]">
                          <span
                            className={
                              row.result === 'valid'
                                ? 'text-emerald-700'
                                : row.result === 'already-used'
                                  ? 'text-amber-700'
                                  : row.result === 'unpaid'
                                    ? 'text-orange-700'
                                    : row.result === 'cancelled'
                                      ? 'text-slate-600'
                                      : 'text-rose-700'
                            }
                          >
                            {row.result}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[#64748B]">{row.operator_name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
