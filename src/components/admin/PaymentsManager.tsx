import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  CreditCard,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  confirmPaymentAndIssueTicketsAdmin,
  listPaymentsAdmin,
  reconcilePaymentAdmin,
  refundPaymentAdmin,
  type AdminPaymentRow,
} from '../../lib/supabase/admin-cms.ts';
import { AdminEmptyState, type FeedbackState } from './AdminPrimitives.tsx';
import { SkeletonCard } from '../ui/index.ts';

interface PaymentsManagerProps {
  onFeedback: (feedback: FeedbackState) => void;
}

export function PaymentsManager({ onFeedback }: PaymentsManagerProps) {
  const [payments, setPayments] = useState<AdminPaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [providerFilter, setProviderFilter] = useState('all');
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);

  // Confirm settlement modal state
  const [confirmTarget, setConfirmTarget] = useState<AdminPaymentRow | null>(null);
  const [receiptRefInput, setReceiptRefInput] = useState('');
  const [processingConfirm, setProcessingConfirm] = useState(false);

  // Refund modal state
  const [refundTarget, setRefundTarget] = useState<AdminPaymentRow | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [refundAmountKes, setRefundAmountKes] = useState(0);
  const [externalRefundRef, setExternalRefundRef] = useState('');
  const [processingRefund, setProcessingRefund] = useState(false);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const rows = await listPaymentsAdmin();
      setPayments(rows);
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load payment transactions.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPayments();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (providerFilter !== 'all' && p.provider !== providerFilter) return false;
      if (!q) return true;
      const hay = [
        p.provider_reference,
        p.gateway_checkout_id,
        p.mpesa_receipt_number,
        p.attendee_name,
        p.attendee_email,
        p.payer_phone,
        p.event_title_en,
        p.refund_reference,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [payments, searchQuery, statusFilter, providerFilter]);

  const summary = useMemo(() => {
    let confirmedKes = 0;
    let refundedKes = 0;
    let initiatedCount = 0;
    let failedCount = 0;

    for (const p of payments) {
      if (p.status === 'confirmed') confirmedKes += p.amount_kes;
      else if (p.status === 'refunded') refundedKes += p.refund_amount_kes || p.amount_kes;
      else if (p.status === 'initiated') initiatedCount += 1;
      else if (p.status === 'failed') failedCount += 1;
    }

    return { confirmedKes, refundedKes, initiatedCount, failedCount };
  }, [payments]);

  const handleReconcile = async (payment: AdminPaymentRow) => {
    setReconcilingId(payment.id);
    try {
      const res = await reconcilePaymentAdmin(payment.id);
      onFeedback({
        type: 'success',
        message: `Reconciled ${payment.provider_reference}: status is "${res.status}"${res.detail ? ` — ${res.detail}` : ''}.`,
      });
      await loadPayments();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Transaction reconciliation failed.',
      });
    } finally {
      setReconcilingId(null);
    }
  };

  const openConfirmDialog = (payment: AdminPaymentRow) => {
    setConfirmTarget(payment);
    setReceiptRefInput(payment.mpesa_receipt_number ?? '');
  };

  const handleConfirmSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!confirmTarget) return;
    setProcessingConfirm(true);
    try {
      await confirmPaymentAndIssueTicketsAdmin(confirmTarget.id, receiptRefInput);
      onFeedback({
        type: 'success',
        message: `Confirmed payment ${confirmTarget.provider_reference} and issued verified QR ticket(s) to ${confirmTarget.attendee_name}.`,
      });
      setConfirmTarget(null);
      await loadPayments();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to confirm payment.',
      });
    } finally {
      setProcessingConfirm(false);
    }
  };

  const openRefundDialog = (payment: AdminPaymentRow) => {
    setRefundTarget(payment);
    setRefundAmountKes(payment.amount_kes);
    setRefundReason('');
    setExternalRefundRef('');
  };

  const handleRefundSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setProcessingRefund(true);
    try {
      const res = await refundPaymentAdmin({
        paymentId: refundTarget.id,
        provider: refundTarget.provider,
        refundReason,
        refundAmountKes,
        externalRefundReference: externalRefundRef,
      });
      onFeedback({
        type: 'success',
        message: `Refund ${res.refundReference} recorded (KES ${res.refundAmountKes.toLocaleString()}). Associated tickets were cancelled and seats released.`,
      });
      setRefundTarget(null);
      await loadPayments();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to process refund.',
      });
    } finally {
      setProcessingRefund(false);
    }
  };

  if (loading) {
    return <SkeletonCard heightClass="h-64" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            Payments, Reconciliation & Refunds
          </h2>
          <p className="text-sm text-[#64748B]">
            Audit M-Pesa Daraja and card checkout references, reconcile pending transactions directly against provider APIs, and record verified refunds.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadPayments()}
          className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh Ledger</span>
        </button>
      </div>

      {/* Summary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-[#64748B]">Confirmed Revenue</p>
          <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums">
            KES {summary.confirmedKes.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-[#64748B]">Refunded Total</p>
          <p className="font-display text-2xl font-bold text-[#102B55] tabular-nums">
            KES {summary.refundedKes.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-[#64748B]">Pending Reconciliation</p>
          <p className="font-display text-2xl font-bold text-amber-700 tabular-nums">
            {summary.initiatedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-[#64748B]">Failed Attempts</p>
          <p className="font-display text-2xl font-bold text-rose-700 tabular-nums">
            {summary.failedCount}
          </p>
        </div>
      </div>

      {/* Search & Filter */}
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
            placeholder="Search reference, M-Pesa receipt, phone, attendee, or event..."
            className="w-full min-h-[40px] pl-9 pr-3 text-xs border border-slate-300 rounded-lg"
          />
        </div>
        <select
          aria-label="Filter payments by provider"
          value={providerFilter}
          onChange={(e) => setProviderFilter(e.target.value)}
          className="min-h-[40px] px-3 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="all">All Providers</option>
          <option value="mpesa">M-Pesa</option>
          <option value="card">Card</option>
        </select>
        <select
          aria-label="Filter payments by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[40px] px-3 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="initiated">Initiated (Pending)</option>
          <option value="confirmed">Confirmed</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <AdminEmptyState
          title="No payment transactions found"
          description="Payment attempts, webhook settlements, and refund records will appear here once educators initiate paid ticket checkout."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[#64748B] bg-[#F4F7FB]">
                <th className="py-3 px-4 font-semibold">Date & Event</th>
                <th className="py-3 px-4 font-semibold">Member / Payer</th>
                <th className="py-3 px-4 font-semibold">Provider & References</th>
                <th className="py-3 px-4 font-semibold">Amount</th>
                <th className="py-3 px-4 font-semibold">Status & Audit</th>
                <th className="py-3 px-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((pay) => (
                <tr key={pay.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#102B55]">{pay.event_title_en}</div>
                    <div className="text-[#64748B] tabular-nums">
                      {new Date(pay.created_at).toLocaleString()}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#172033]">{pay.attendee_name}</div>
                    <div className="text-[#64748B]">{pay.attendee_email}</div>
                    {pay.payer_phone && (
                      <div className="text-[#64748B] tabular-nums">{pay.payer_phone}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px]">
                    <div className="font-sans font-bold uppercase text-[#2563EB] flex items-center gap-1">
                      <CreditCard className="w-3 h-3" aria-hidden="true" />
                      <span>{pay.provider}</span>
                    </div>
                    <div className="text-[#102B55]">{pay.provider_reference}</div>
                    {pay.gateway_checkout_id && (
                      <div className="text-[#64748B] truncate max-w-[200px]" title={pay.gateway_checkout_id}>
                        GW: {pay.gateway_checkout_id}
                      </div>
                    )}
                    {pay.mpesa_receipt_number && (
                      <div className="text-emerald-700 font-semibold">
                        Receipt: {pay.mpesa_receipt_number}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#102B55] tabular-nums whitespace-nowrap">
                    <div>
                      {pay.currency} {pay.amount_kes.toLocaleString()}
                    </div>
                    {pay.refund_amount_kes > 0 && (
                      <div className="text-[11px] text-rose-700">
                        Refunded: KES {pay.refund_amount_kes.toLocaleString()}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                        pay.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : pay.status === 'failed'
                            ? 'bg-rose-50 text-rose-800 border border-rose-200'
                            : pay.status === 'refunded'
                              ? 'bg-slate-100 text-slate-800 border border-slate-300'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {pay.status}
                    </span>
                    {pay.failure_reason && (
                      <p className="text-[11px] text-rose-700 mt-1 max-w-[220px]">
                        {pay.failure_reason}
                      </p>
                    )}
                    {pay.refund_reference && (
                      <p className="text-[11px] text-[#64748B] mt-1">
                        Ref: {pay.refund_reference}
                        {pay.refund_reason ? ` · ${pay.refund_reason}` : ''}
                      </p>
                    )}
                    {pay.reconciled_at && (
                      <p className="text-[10px] text-[#64748B] mt-1 tabular-nums">
                        Checked: {new Date(pay.reconciled_at).toLocaleString()}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4 space-y-1.5">
                    {pay.status === 'initiated' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openConfirmDialog(pay)}
                          className="inline-flex items-center gap-1 w-full justify-center min-h-[32px] px-2.5 py-1 bg-emerald-700 text-white font-semibold rounded-md hover:bg-emerald-800"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Confirm &amp; Issue Tickets</span>
                        </button>
                        <button
                          type="button"
                          disabled={reconcilingId === pay.id}
                          onClick={() => void handleReconcile(pay)}
                          className="block w-full min-h-[32px] px-2.5 py-1 bg-[#F4F7FB] border border-slate-300 text-[#102B55] font-semibold rounded-md hover:bg-slate-100 disabled:opacity-50"
                        >
                          {reconcilingId === pay.id ? 'Checking...' : 'Reconcile'}
                        </button>
                      </>
                    )}
                    {pay.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => openRefundDialog(pay)}
                        className="inline-flex items-center gap-1 text-rose-700 font-semibold hover:underline"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Refund / Cancel</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Refund Confirmation Modal */}
      {refundTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Process Payment Refund"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1B36]/60"
        >
          <form
            onSubmit={handleRefundSubmit}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-bold text-[#102B55]">
                Refund & Cancel Registration
              </h3>
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                aria-label="Close refund modal"
                className="p-1 text-[#64748B] hover:text-[#102B55]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-[#F4F7FB] border border-slate-200 rounded-lg p-3 text-xs space-y-1">
              <p className="font-semibold text-[#102B55]">
                {refundTarget.attendee_name} · {refundTarget.provider_reference}
              </p>
              <p className="text-[#64748B] tabular-nums">
                Original Amount: KES {refundTarget.amount_kes.toLocaleString()} ({refundTarget.provider.toUpperCase()})
              </p>
              <p className="text-rose-800">
                Confirming will cancel all issued QR tickets for this registration and release the reserved seats back to the event.
              </p>
            </div>

            <div>
              <label htmlFor="refund-amount" className="block text-xs font-semibold text-[#102B55] mb-1">
                Refund Amount (KES) *
              </label>
              <input
                id="refund-amount"
                type="number"
                min={1}
                max={refundTarget.amount_kes}
                step="0.01"
                required
                value={refundAmountKes}
                onChange={(e) => setRefundAmountKes(Number(e.target.value))}
                className="w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="refund-reason" className="block text-xs font-semibold text-[#102B55] mb-1">
                Audit Reason *
              </label>
              <input
                id="refund-reason"
                type="text"
                required
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="e.g. Duplicate booking / attendee cancellation request"
                className="w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            {refundTarget.provider !== 'card' && (
              <div>
                <label htmlFor="refund-ext-ref" className="block text-xs font-semibold text-[#102B55] mb-1">
                  M-Pesa Reversal Reference (Optional)
                </label>
                <input
                  id="refund-ext-ref"
                  type="text"
                  value={externalRefundRef}
                  onChange={(e) => setExternalRefundRef(e.target.value)}
                  placeholder="Safaricom Reversal ID if reversed in portal"
                  className="w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="min-h-[40px] px-4 py-2 border border-slate-300 text-xs font-semibold text-[#102B55] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processingRefund}
                className="min-h-[40px] px-4 py-2 bg-rose-700 text-white text-xs font-semibold rounded-lg hover:bg-rose-800 disabled:opacity-50"
              >
                {processingRefund ? 'Refunding...' : 'Confirm Refund & Cancel Tickets'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Confirm Settlement Modal */}
      {confirmTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Payment Settlement"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1B36]/60"
        >
          <form
            onSubmit={handleConfirmSubmit}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-bold text-[#102B55]">
                Confirm Payment &amp; Issue Tickets
              </h3>
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                aria-label="Close settlement dialog"
                className="p-1 text-[#64748B] hover:text-[#102B55]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-[#F4F7FB] border border-slate-200 rounded-lg p-3 text-xs space-y-1">
              <p className="font-semibold text-[#102B55]">
                {confirmTarget.attendee_name} · {confirmTarget.provider_reference}
              </p>
              <p className="text-[#64748B] tabular-nums">
                Amount: KES {confirmTarget.amount_kes.toLocaleString()} ({confirmTarget.provider.toUpperCase()})
              </p>
              <p className="text-emerald-800">
                Confirming marks this registration as Paid and immediately unlocks scannable QR digital passes in the member&apos;s dashboard.
              </p>
            </div>

            <div>
              <label htmlFor="confirm-receipt-ref" className="block text-xs font-semibold text-[#102B55] mb-1">
                M-Pesa / Card Receipt Number (Optional)
              </label>
              <input
                id="confirm-receipt-ref"
                type="text"
                value={receiptRefInput}
                onChange={(e) => setReceiptRefInput(e.target.value)}
                placeholder="e.g. UCD4X89P1Q"
                className="w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg font-mono uppercase"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="min-h-[40px] px-4 py-2 border border-slate-300 text-xs font-semibold text-[#102B55] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processingConfirm}
                className="min-h-[40px] px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-50"
              >
                {processingConfirm ? 'Issuing Tickets...' : 'Confirm & Issue QR Tickets'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
