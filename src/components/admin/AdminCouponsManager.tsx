import { useEffect, useState, type FormEvent } from 'react';
import { Edit3, Plus, RefreshCw, Tag, Trash2 } from 'lucide-react';
import {
  deleteCouponAdmin,
  listCmsRecords,
  listCouponsAdmin,
  upsertCouponAdmin,
  type AdminCouponRow,
} from '../../lib/supabase/admin-cms.ts';
import { AdminEmptyState, ConfirmDialog, type FeedbackState } from './AdminPrimitives.tsx';
import { SkeletonCard } from '../ui/index.ts';

interface AdminCouponsManagerProps {
  onFeedback: (f: FeedbackState) => void;
}

export function AdminCouponsManager({ onFeedback }: AdminCouponsManagerProps) {
  const [coupons, setCoupons] = useState<AdminCouponRow[]>([]);
  const [events, setEvents] = useState<{ id: string; title_en: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [eventId, setEventId] = useState('ALL');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed_kes'>('percentage');
  const [discountValue, setDiscountValue] = useState(15);
  const [maxUses, setMaxUses] = useState(0);
  const [expiresAt, setExpiresAt] = useState('');
  const [active, setActive] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<AdminCouponRow | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [couponRows, eventRows] = await Promise.all([
        listCouponsAdmin(),
        listCmsRecords('events', 'start_at', false),
      ]);
      setCoupons(couponRows);
      setEvents(
        eventRows.map((ev) => ({
          id: String(ev.id),
          title_en: String(ev.title_en ?? ev.slug ?? ev.id),
        })),
      );
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load promo coupons.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const resetForm = () => {
    setEditingCode(null);
    setCode('');
    setEventId('ALL');
    setDiscountType('percentage');
    setDiscountValue(15);
    setMaxUses(0);
    setExpiresAt('');
    setActive(true);
  };

  const handleEdit = (coupon: AdminCouponRow) => {
    setEditingCode(coupon.code);
    setCode(coupon.code);
    setEventId(coupon.event_id || 'ALL');
    setDiscountType(coupon.discount_type);
    setDiscountValue(coupon.discount_value);
    setMaxUses(coupon.max_uses);
    setExpiresAt(coupon.expires_at ? coupon.expires_at.slice(0, 16) : '');
    setActive(coupon.active);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertCouponAdmin({
        isEdit: Boolean(editingCode),
        code,
        event_id: eventId,
        discount_type: discountType,
        discount_value: discountValue,
        max_uses: maxUses,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        active,
      });
      onFeedback({
        type: 'success',
        message: editingCode
          ? `Coupon "${code.trim().toUpperCase()}" updated.`
          : `Promo coupon "${code.trim().toUpperCase()}" created.`,
      });
      resetForm();
      await loadAll();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save coupon.',
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteCouponAdmin(deleteTarget.code);
      onFeedback({ type: 'success', message: `Coupon "${deleteTarget.code}" deleted.` });
      if (editingCode === deleteTarget.code) resetForm();
      await loadAll();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete coupon.',
      });
    } finally {
      setSaving(false);
      setDeleteTarget(null);
    }
  };

  const eventLabelMap = new Map(events.map((e) => [e.id, e.title_en]));

  if (loading) {
    return <SkeletonCard heightClass="h-64" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            Promo Coupons & Event Discounts
          </h2>
          <p className="text-sm text-[#64748B]">
            Create percentage or KES fixed-value promo codes applied by members at event checkout.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Create / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-display text-base font-bold text-[#102B55] inline-flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            <span>{editingCode ? `Edit Coupon: ${editingCode}` : 'Create New Promo Coupon'}</span>
          </h3>
          {editingCode && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#64748B] hover:text-[#102B55]"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="coupon-code" className="block text-xs font-semibold text-[#102B55] mb-1">
              Coupon Code *
            </label>
            <input
              id="coupon-code"
              type="text"
              required
              disabled={Boolean(editingCode)}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="MWALIMU20"
              className="w-full min-h-[40px] px-3 text-sm font-mono uppercase border border-slate-300 rounded-lg disabled:bg-slate-100"
            />
          </div>

          <div>
            <label htmlFor="coupon-event" className="block text-xs font-semibold text-[#102B55] mb-1">
              Eligible Event
            </label>
            <select
              id="coupon-event"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="w-full min-h-[40px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
            >
              <option value="ALL">All Published Events</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title_en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="coupon-type" className="block text-xs font-semibold text-[#102B55] mb-1">
              Discount Type
            </label>
            <select
              id="coupon-type"
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value === 'fixed_kes' ? 'fixed_kes' : 'percentage')
              }
              className="w-full min-h-[40px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
            >
              <option value="percentage">Percentage Off (%)</option>
              <option value="fixed_kes">Fixed Amount Off (KES)</option>
            </select>
          </div>

          <div>
            <label htmlFor="coupon-value" className="block text-xs font-semibold text-[#102B55] mb-1">
              {discountType === 'percentage' ? 'Discount Percentage (1–100) *' : 'Discount Amount (KES) *'}
            </label>
            <input
              id="coupon-value"
              type="number"
              required
              min={1}
              max={discountType === 'percentage' ? 100 : undefined}
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="coupon-max-uses" className="block text-xs font-semibold text-[#102B55] mb-1">
              Max Redemptions (0 = Unlimited)
            </label>
            <input
              id="coupon-max-uses"
              type="number"
              min={0}
              value={maxUses}
              onChange={(e) => setMaxUses(Number(e.target.value))}
              className="w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="coupon-expiry" className="block text-xs font-semibold text-[#102B55] mb-1">
              Expiry Date & Time (Optional)
            </label>
            <input
              id="coupon-expiry"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102B55]">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#2563EB]"
            />
            <span>Coupon is active and redeemable at checkout</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : editingCode ? 'Save Coupon Changes' : 'Create Coupon'}</span>
          </button>
        </div>
      </form>

      {/* Coupons List */}
      {coupons.length === 0 ? (
        <AdminEmptyState
          title="No promo coupons created yet"
          description="Create a discount code above to let educators apply fee waivers or early-bird rebates during checkout."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[#64748B] bg-[#F4F7FB]">
                <th className="py-3 px-4 font-semibold">Code</th>
                <th className="py-3 px-4 font-semibold">Discount</th>
                <th className="py-3 px-4 font-semibold">Event Scope</th>
                <th className="py-3 px-4 font-semibold">Redemptions</th>
                <th className="py-3 px-4 font-semibold">Expires</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.map((c) => {
                const expired = Boolean(c.expires_at && new Date(c.expires_at).getTime() <= Date.now());
                return (
                  <tr key={c.code}>
                    <td className="py-3 px-4 font-mono font-bold text-[#102B55]">{c.code}</td>
                    <td className="py-3 px-4 font-semibold text-[#2563EB] tabular-nums">
                      {c.discount_type === 'percentage'
                        ? `${c.discount_value}% OFF`
                        : `KES ${c.discount_value.toLocaleString()} OFF`}
                    </td>
                    <td className="py-3 px-4 text-[#172033] max-w-[220px] truncate">
                      {c.event_id === 'ALL'
                        ? 'All Events'
                        : eventLabelMap.get(c.event_id) ?? c.event_id}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#102B55]">
                      {c.used_count} / {c.max_uses === 0 ? '∞' : c.max_uses}
                    </td>
                    <td className="py-3 px-4 text-[#64748B] tabular-nums">
                      {c.expires_at ? new Date(c.expires_at).toLocaleString('en-KE') : 'No expiry'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          c.active && !expired
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-300'
                        }`}
                      >
                        {expired ? 'Expired' : c.active ? 'Active' : 'Paused'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(c)}
                          className="inline-flex items-center gap-1 text-[#102B55] font-semibold hover:text-[#2563EB]"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          className="inline-flex items-center gap-1 text-rose-700 font-semibold hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Promo Coupon?"
        description={`Remove "${deleteTarget?.code ?? ''}"? Members will no longer be able to redeem this code at checkout.`}
        confirmLabel="Delete Coupon"
        destructive
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
