import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  Check,
  Copy,
  Download,
  Edit3,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import {
  buildAttendeesCsvContent,
  cancelRegistrationAdmin,
  deleteTicketTypeAdmin,
  listCmsRecords,
  listEventRegistrationsAdmin,
  listEventTicketTypesAdmin,
  sanitizeSlug,
  upsertTicketTypeAdmin,
  type AdminRegistrationRow,
  type AdminTicketTypeRow,
  type TicketTierKind,
} from '../../lib/supabase/admin-cms.ts';
import {
  AdminEmptyState,
  BilingualField,
  ConfirmDialog,
  type FeedbackState,
} from './AdminPrimitives.tsx';
import { SkeletonCard } from '../ui/index.ts';

interface AdminEventTicketingDeskProps {
  canDelete: boolean;
  onFeedback: (feedback: FeedbackState) => void;
}

const TIER_LABELS: Record<TicketTierKind, string> = {
  free: 'Free Admission',
  'early-bird': 'Early Bird',
  standard: 'Standard',
  vip: 'VIP',
  group: 'Group Package',
};

function toLocalDatetimeValue(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminEventTicketingDesk({
  canDelete,
  onFeedback,
}: AdminEventTicketingDeskProps) {
  const [events, setEvents] = useState<Record<string, unknown>[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [tiers, setTiers] = useState<AdminTicketTypeRow[]>([]);
  const [registrations, setRegistrations] = useState<AdminRegistrationRow[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [activeTab, setActiveTab] = useState<'tiers' | 'attendees'>('tiers');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Ticket category editor state
  const [tierEditorOpen, setTierEditorOpen] = useState(false);
  const [editingTierId, setEditingTierId] = useState<string | null>(null);
  const [tierKind, setTierKind] = useState<TicketTierKind>('standard');
  const [nameEn, setNameEn] = useState('');
  const [nameSw, setNameSw] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descSw, setDescSw] = useState('');
  const [priceKes, setPriceKes] = useState(1500);
  const [quantityTotal, setQuantityTotal] = useState(50);
  const [minQty, setMinQty] = useState(1);
  const [maxQty, setMaxQty] = useState(10);
  const [salesEndAt, setSalesEndAt] = useState('');
  const [tierStatus, setTierStatus] = useState<'active' | 'paused' | 'sold-out'>('active');
  const [savingTier, setSavingTier] = useState(false);

  const [deleteTierTarget, setDeleteTierTarget] = useState<AdminTicketTypeRow | null>(null);
  const [cancelRegTarget, setCancelRegTarget] = useState<AdminRegistrationRow | null>(null);
  const [copiedVerifyLink, setCopiedVerifyLink] = useState(false);

  const loadEvents = async () => {
    setLoadingEvents(true);
    try {
      const rows = await listCmsRecords('events', 'start_at', true);
      setEvents(rows);
      if (rows.length > 0 && !selectedEventId) {
        setSelectedEventId(String(rows[0].id));
      }
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load events.',
      });
    } finally {
      setLoadingEvents(false);
    }
  };

  const loadEventTicketingData = async (eventId: string) => {
    if (!eventId) {
      setTiers([]);
      setRegistrations([]);
      return;
    }
    setLoadingDetail(true);
    try {
      const [tierRows, regRows] = await Promise.all([
        listEventTicketTypesAdmin(eventId),
        listEventRegistrationsAdmin(eventId),
      ]);
      setTiers(tierRows);
      setRegistrations(regRows);
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load ticket categories or registrations.',
      });
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    void loadEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      void loadEventTicketingData(selectedEventId);
    }
  }, [selectedEventId]);

  const selectedEvent = useMemo(
    () => events.find((e) => String(e.id) === selectedEventId) ?? null,
    [events, selectedEventId],
  );

  const resetTierForm = (preset: TicketTierKind = 'standard') => {
    setEditingTierId(null);
    setTierKind(preset);
    if (preset === 'free') {
      setNameEn('Educator Free Pass');
      setNameSw('Tiketi ya Bure ya Mwalimu');
      setPriceKes(0);
      setMinQty(1);
      setMaxQty(5);
    } else if (preset === 'early-bird') {
      setNameEn('Early Bird Pass');
      setNameSw('Tiketi ya Mapema');
      setPriceKes(1000);
      setMinQty(1);
      setMaxQty(5);
    } else if (preset === 'vip') {
      setNameEn('VIP Institutional Pass');
      setNameSw('Tiketi ya VIP ya Taasisi');
      setPriceKes(3500);
      setMinQty(1);
      setMaxQty(4);
    } else if (preset === 'group') {
      setNameEn('School Group Pass');
      setNameSw('Tiketi ya Kikundi cha Shule');
      setPriceKes(800);
      setMinQty(3);
      setMaxQty(20);
    } else {
      setNameEn('Standard Pass');
      setNameSw('Tiketi ya Kawaida');
      setPriceKes(1500);
      setMinQty(1);
      setMaxQty(10);
    }
    setDescEn('');
    setDescSw('');
    setQuantityTotal(50);
    setSalesEndAt('');
    setTierStatus('active');
  };

  const openEditTier = (tier: AdminTicketTypeRow) => {
    setEditingTierId(tier.id);
    setTierKind(tier.tier);
    setNameEn(tier.name_en);
    setNameSw(tier.name_sw);
    setDescEn(tier.description_en ?? '');
    setDescSw(tier.description_sw ?? '');
    setPriceKes(tier.price_kes);
    setQuantityTotal(tier.quantity_total);
    setMinQty(tier.min_quantity);
    setMaxQty(tier.max_quantity);
    setSalesEndAt(toLocalDatetimeValue(tier.sales_end_at));
    setTierStatus(tier.status);
    setTierEditorOpen(true);
  };

  const handleSaveTier = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) return;
    setSavingTier(true);
    try {
      await upsertTicketTypeAdmin({
        id: editingTierId ?? undefined,
        event_id: selectedEventId,
        name_en: nameEn,
        name_sw: nameSw,
        description_en: descEn,
        description_sw: descSw,
        tier: tierKind,
        price_kes: tierKind === 'free' ? 0 : priceKes,
        quantity_total: quantityTotal,
        min_quantity: minQty,
        max_quantity: maxQty,
        sales_end_at: salesEndAt || null,
        status: tierStatus,
      });
      onFeedback({
        type: 'success',
        message: editingTierId ? 'Ticket category updated.' : 'New ticket category created.',
      });
      setTierEditorOpen(false);
      await loadEventTicketingData(selectedEventId);
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save ticket category.',
      });
    } finally {
      setSavingTier(false);
    }
  };

  const handleDeleteTier = async () => {
    if (!deleteTierTarget) return;
    try {
      await deleteTicketTypeAdmin(deleteTierTarget.id);
      onFeedback({ type: 'success', message: 'Ticket category deleted.' });
      await loadEventTicketingData(selectedEventId);
    } catch (err) {
      onFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to delete ticket tier (registrations may already reference it).',
      });
    } finally {
      setDeleteTierTarget(null);
    }
  };

  const handleCancelRegistration = async () => {
    if (!cancelRegTarget) return;
    try {
      await cancelRegistrationAdmin(cancelRegTarget.id);
      onFeedback({
        type: 'success',
        message: 'Registration cancelled and seat capacity released.',
      });
      await Promise.all([loadEvents(), loadEventTicketingData(selectedEventId)]);
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to cancel registration.',
      });
    } finally {
      setCancelRegTarget(null);
    }
  };

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((reg) => {
      if (statusFilter !== 'all' && reg.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        reg.attendee_name,
        reg.attendee_email,
        reg.attendee_phone,
        reg.tier_name_en,
        ...reg.tickets.map((t) => t.ticket_code),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [registrations, searchQuery, statusFilter]);

  const handleExportCsv = () => {
    if (filteredRegistrations.length === 0) return;
    const csv = buildAttendeesCsvContent(filteredRegistrations);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const eventSlug = sanitizeSlug(String(selectedEvent?.slug ?? 'event'));
    anchor.href = url;
    anchor.download = `mwalimu-hub-attendees-${eventSlug}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  if (loadingEvents) {
    return <SkeletonCard heightClass="h-64" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            Ticket Categories & Attendee Management
          </h2>
          <p className="text-sm text-[#64748B]">
            Configure Free, Early-Bird, Standard, VIP, and Group ticket tiers, review member registrations, and export attendee rosters.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void loadEvents();
            if (selectedEventId) void loadEventTicketingData(selectedEventId);
          }}
          className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {events.length === 0 ? (
        <AdminEmptyState
          title="No events configured yet"
          description="Create an event inside Events Foundation first, then configure ticket tiers and view attendee registrations here."
        />
      ) : (
        <>
          {/* Event Selector & Summary */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div className="md:col-span-2">
              <label htmlFor="ticketing-event-select" className="block text-xs font-semibold text-[#102B55] mb-1">
                Select Event Workspace
              </label>
              <select
                id="ticketing-event-select"
                value={selectedEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value);
                  setTierEditorOpen(false);
                }}
                className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white font-medium text-[#102B55]"
              >
                {events.map((ev) => (
                  <option key={String(ev.id)} value={String(ev.id)}>
                    {String(ev.title_en)} ({String(ev.status)} · {String(ev.format)})
                  </option>
                ))}
              </select>
            </div>
            {selectedEvent && (
              <div className="bg-[#F4F7FB] border border-slate-200 rounded-lg p-3 text-xs space-y-2">
                <div>
                  <p className="font-semibold text-[#102B55]">
                    Capacity: <span className="tabular-nums">{String(selectedEvent.registered_count ?? 0)} / {String(selectedEvent.capacity ?? 0)}</span>
                  </p>
                  <p className="text-[#64748B] capitalize">
                    Status: {String(selectedEvent.status)} · {String(selectedEvent.format)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/verify-tickets/${selectedEventId}`;
                      void navigator.clipboard.writeText(url).then(() => {
                        setCopiedVerifyLink(true);
                        window.setTimeout(() => setCopiedVerifyLink(false), 2500);
                      });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white font-semibold text-[#102B55] hover:border-[#2563EB]"
                  >
                    {copiedVerifyLink ? (
                      <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3 text-[#2563EB]" aria-hidden="true" />
                    )}
                    <span>{copiedVerifyLink ? 'Copied' : 'Copy Verification Link'}</span>
                  </button>
                  <Link
                    to={`/verify-tickets/${selectedEventId}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#102B55] text-white font-semibold hover:bg-[#173A72]"
                  >
                    <QrCode className="w-3 h-3" aria-hidden="true" />
                    <span>Open Gate Scanner</span>
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Sub-navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" className="inline-flex p-1 bg-white border border-slate-200 rounded-xl gap-1">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'tiers'}
                onClick={() => setActiveTab('tiers')}
                className={`min-h-[38px] inline-flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  activeTab === 'tiers'
                    ? 'bg-[#102B55] text-white'
                    : 'text-[#64748B] hover:text-[#102B55]'
                }`}
              >
                <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ticket Categories ({tiers.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'attendees'}
                onClick={() => setActiveTab('attendees')}
                className={`min-h-[38px] inline-flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  activeTab === 'attendees'
                    ? 'bg-[#102B55] text-white'
                    : 'text-[#64748B] hover:text-[#102B55]'
                }`}
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Registrations & Attendees ({registrations.length})</span>
              </button>
            </div>

            {activeTab === 'tiers' ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetTierForm('free');
                    setTierEditorOpen(true);
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 bg-white text-[#102B55] text-xs font-semibold rounded-lg hover:bg-[#F4F7FB]"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Free Tier</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetTierForm('standard');
                    setTierEditorOpen(true);
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8]"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Paid / Group Tier</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={filteredRegistrations.length === 0}
                onClick={handleExportCsv}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export Attendee CSV</span>
              </button>
            )}
          </div>

          {loadingDetail ? (
            <SkeletonCard heightClass="h-48" />
          ) : activeTab === 'tiers' ? (
            <div className="space-y-5">
              {tierEditorOpen && (
                <form
                  onSubmit={handleSaveTier}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="font-display text-lg font-bold text-[#102B55]">
                      {editingTierId ? 'Edit Ticket Category' : 'New Ticket Category'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTierEditorOpen(false)}
                      className="text-xs font-semibold text-[#64748B] hover:text-[#102B55]"
                    >
                      Close
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label htmlFor="tier-kind" className="block text-xs font-semibold text-[#102B55] mb-1">
                        Category Type *
                      </label>
                      <select
                        id="tier-kind"
                        value={tierKind}
                        onChange={(e) => {
                          const next = e.target.value as TicketTierKind;
                          setTierKind(next);
                          if (next === 'free') setPriceKes(0);
                          if (next === 'group' && minQty < 3) setMinQty(3);
                        }}
                        className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="free">Free</option>
                        <option value="early-bird">Early Bird</option>
                        <option value="standard">Standard</option>
                        <option value="vip">VIP</option>
                        <option value="group">Group</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="tier-price" className="block text-xs font-semibold text-[#102B55] mb-1">
                        Price (KES) *
                      </label>
                      <input
                        id="tier-price"
                        type="number"
                        min={0}
                        step="50"
                        disabled={tierKind === 'free'}
                        value={tierKind === 'free' ? 0 : priceKes}
                        onChange={(e) => setPriceKes(Number(e.target.value))}
                        className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50 tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="tier-qty" className="block text-xs font-semibold text-[#102B55] mb-1">
                        Tier Allocation *
                      </label>
                      <input
                        id="tier-qty"
                        type="number"
                        min={1}
                        required
                        value={quantityTotal}
                        onChange={(e) => setQuantityTotal(Number(e.target.value))}
                        className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="tier-status" className="block text-xs font-semibold text-[#102B55] mb-1">
                        Sales Status
                      </label>
                      <select
                        id="tier-status"
                        value={tierStatus}
                        onChange={(e) =>
                          setTierStatus(e.target.value as 'active' | 'paused' | 'sold-out')
                        }
                        className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="active">Active</option>
                        <option value="paused">Paused</option>
                        <option value="sold-out">Sold Out</option>
                      </select>
                    </div>
                  </div>

                  <BilingualField
                    idPrefix="tier-name"
                    label="Display Name"
                    enValue={nameEn}
                    swValue={nameSw}
                    onChangeEn={setNameEn}
                    onChangeSw={setNameSw}
                    required
                  />

                  <BilingualField
                    idPrefix="tier-desc"
                    label="Perks / Notes (Optional)"
                    enValue={descEn}
                    swValue={descSw}
                    onChangeEn={setDescEn}
                    onChangeSw={setDescSw}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="tier-min" className="block text-xs font-semibold text-[#102B55] mb-1">
                        Min Per Booking
                      </label>
                      <input
                        id="tier-min"
                        type="number"
                        min={1}
                        max={20}
                        value={minQty}
                        onChange={(e) => setMinQty(Math.max(1, Number(e.target.value)))}
                        className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="tier-max" className="block text-xs font-semibold text-[#102B55] mb-1">
                        Max Per Booking
                      </label>
                      <input
                        id="tier-max"
                        type="number"
                        min={1}
                        max={50}
                        value={maxQty}
                        onChange={(e) => setMaxQty(Math.max(minQty, Number(e.target.value)))}
                        className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="tier-cutoff" className="block text-xs font-semibold text-[#102B55] mb-1">
                        Sales Cutoff (e.g. Early Bird End)
                      </label>
                      <input
                        id="tier-cutoff"
                        type="datetime-local"
                        value={salesEndAt}
                        onChange={(e) => setSalesEndAt(e.target.value)}
                        className="w-full min-h-[42px] px-3 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setTierEditorOpen(false)}
                      className="min-h-[40px] px-4 py-2 border border-slate-300 text-xs font-semibold text-[#102B55] rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingTier}
                      className="min-h-[40px] px-5 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
                    >
                      {savingTier ? 'Saving...' : 'Save Ticket Category'}
                    </button>
                  </div>
                </form>
              )}

              {tiers.length === 0 ? (
                <AdminEmptyState
                  title="No ticket categories defined for this event"
                  description="Add a Free, Early-Bird, Standard, VIP, or Group ticket tier above to enable member registration on the event page."
                />
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {tiers.map((tier) => (
                    <div
                      key={tier.id}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-display text-sm font-bold text-[#102B55]">
                            {tier.name_en}
                          </h4>
                          <span className="text-xs font-semibold text-[#2563EB]">
                            {TIER_LABELS[tier.tier]}
                          </span>
                          <span className="text-xs text-[#64748B] capitalize">
                            · {tier.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] tabular-nums">
                          {tier.price_kes > 0
                            ? `KES ${tier.price_kes.toLocaleString()}`
                            : 'Free (KES 0)'}{' '}
                          · Sold {tier.quantity_sold} / {tier.quantity_total} · Qty {tier.min_quantity}–{tier.max_quantity}
                          {tier.sales_end_at
                            ? ` · Closes ${new Date(tier.sales_end_at).toLocaleDateString()}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditTier(tier)}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 text-xs font-semibold text-[#102B55] rounded-lg hover:bg-[#F4F7FB]"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTierTarget(tier)}
                            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 border border-rose-200 text-xs font-semibold text-rose-700 rounded-lg hover:bg-rose-50"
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
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search attendee name, email, phone, or ticket code..."
                    className="w-full min-h-[40px] pl-9 pr-3 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <select
                  aria-label="Filter registrations by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="min-h-[40px] px-3 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="pending">Pending Payment</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {filteredRegistrations.length === 0 ? (
                <AdminEmptyState
                  title="No matching attendee registrations"
                  description="Member registrations for this event will appear here once educators book tickets."
                />
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#64748B] bg-[#F4F7FB]">
                        <th className="py-3 px-4 font-semibold">Attendee</th>
                        <th className="py-3 px-4 font-semibold">Contact</th>
                        <th className="py-3 px-4 font-semibold">Category & Qty</th>
                        <th className="py-3 px-4 font-semibold">Amount</th>
                        <th className="py-3 px-4 font-semibold">Booking / Payment</th>
                        <th className="py-3 px-4 font-semibold">Tickets</th>
                        <th className="py-3 px-4 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRegistrations.map((reg) => (
                        <tr key={reg.id}>
                          <td className="py-3 px-4 font-semibold text-[#102B55]">
                            {reg.attendee_name}
                          </td>
                          <td className="py-3 px-4 text-[#64748B]">
                            <div>{reg.attendee_email}</div>
                            <div className="tabular-nums">{reg.attendee_phone}</div>
                          </td>
                          <td className="py-3 px-4 text-[#172033]">
                            <div>{reg.tier_name_en}</div>
                            <div className="text-[#64748B] tabular-nums">{reg.quantity}x</div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#102B55] tabular-nums whitespace-nowrap">
                            KES {reg.total_amount_kes.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 capitalize">
                            <span className="font-semibold text-[#102B55]">{reg.status}</span>
                            <span className="text-[#64748B]"> ({reg.payment_status})</span>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-[#102B55]">
                            {reg.tickets.length > 0
                              ? reg.tickets.map((t) => `${t.ticket_code} (${t.check_in_status})`).join(', ')
                              : 'Not issued'}
                          </td>
                          <td className="py-3 px-4">
                            {reg.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => setCancelRegTarget(reg)}
                                className="inline-flex items-center gap-1 text-rose-700 font-semibold hover:underline"
                              >
                                <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Cancel</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTierTarget)}
        title="Delete Ticket Category?"
        description={`Permanently delete "${deleteTierTarget?.name_en ?? ''}"? Tiers with existing registrations cannot be deleted and should be paused instead.`}
        confirmLabel="Delete Category"
        destructive
        onCancel={() => setDeleteTierTarget(null)}
        onConfirm={() => void handleDeleteTier()}
      />

      <ConfirmDialog
        open={Boolean(cancelRegTarget)}
        title="Cancel Member Registration?"
        description={`Cancel registration for ${cancelRegTarget?.attendee_name ?? 'this attendee'} and release ${cancelRegTarget?.quantity ?? 0} seat(s) back to available capacity?`}
        confirmLabel="Confirm Cancellation"
        destructive
        onCancel={() => setCancelRegTarget(null)}
        onConfirm={() => void handleCancelRegistration()}
      />
    </div>
  );
}
