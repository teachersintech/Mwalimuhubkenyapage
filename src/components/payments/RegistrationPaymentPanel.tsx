import { useState, type FormEvent } from 'react';
import { CreditCard, RefreshCw, ShieldAlert, Smartphone } from 'lucide-react';
import { isValidKenyanOrIntlPhone } from '../../lib/supabase/auth.ts';
import {
  initiateEventPayment,
  reconcileMemberPayment,
} from '../../lib/supabase/database.ts';
import type { Locale } from '../../types/database.ts';

export interface PaymentPanelNotice {
  type: 'ok' | 'info' | 'err';
  text: string;
  reference?: string;
}

interface RegistrationPaymentPanelProps {
  registrationId: string;
  amountKes: number;
  defaultPhone?: string;
  initialProvider?: 'mpesa' | 'card';
  initialNotice?: PaymentPanelNotice | null;
  eventSlug?: string;
  locale: Locale;
  onStatusChanged: () => void | Promise<void>;
}

export function RegistrationPaymentPanel({
  registrationId,
  amountKes,
  defaultPhone = '',
  initialProvider = 'mpesa',
  initialNotice = null,
  eventSlug,
  locale,
  onStatusChanged,
}: RegistrationPaymentPanelProps) {
  const isSw = locale === 'sw';
  const [provider, setProvider] = useState<'mpesa' | 'card'>(initialProvider);
  const [phone, setPhone] = useState(defaultPhone);
  const [submitting, setSubmitting] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [statusNotice, setStatusNotice] = useState<PaymentPanelNotice | null>(initialNotice);

  const handleInitiate = async (e: FormEvent) => {
    e.preventDefault();
    if (provider === 'mpesa' && !isValidKenyanOrIntlPhone(phone)) {
      setStatusNotice({
        type: 'err',
        text: isSw
          ? 'Tafadhali weka nambari sahihi ya simu ya M-Pesa (mfano 0712 345 678 au +254712345678).'
          : 'Please enter a valid Safaricom M-Pesa phone number (e.g. 0712 345 678 or +254712345678).',
      });
      return;
    }

    setSubmitting(true);
    setStatusNotice(null);
    try {
      const res = await initiateEventPayment({
        registrationId,
        provider,
        phoneNumber: provider === 'mpesa' ? phone : undefined,
        returnSlug: eventSlug,
      });

      if (!res.initiated) {
        setStatusNotice({
          type: 'err',
          text:
            res.error ||
            (isSw
              ? 'Huduma ya malipo bado haijaunganishwa na funguo halisi za seva.'
              : 'Live payment gateway credentials are not yet active on the backend.'),
        });
        return;
      }

      if (res.provider === 'card' && res.checkoutUrl) {
        window.location.assign(res.checkoutUrl);
        return;
      }

      setStatusNotice({
        type: 'info',
        reference: res.providerReference,
        text:
          res.customerMessage ||
          (isSw
            ? `Ombi la M-Pesa limeanza kutumwa kwa simu yako. Ingiza PIN yako ya M-Pesa kuidhinisha KES ${amountKes.toLocaleString()}, kisha ubofye "Kagua Hali".`
            : `M-Pesa STK Push sent to your phone. Enter your M-Pesa PIN when prompted to approve KES ${amountKes.toLocaleString()}, then click Check Status below.`),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyStatus = async () => {
    setReconciling(true);
    try {
      const res = await reconcileMemberPayment({ registrationId });
      if (!res.reconciled) {
        setStatusNotice({
          type: 'err',
          text:
            res.error ||
            (isSw
              ? 'Imeshindikana kuthibitisha hali ya malipo kutoka kwa mtoa huduma.'
              : 'Unable to verify payment status with gateway.'),
        });
        return;
      }

      if (res.status === 'confirmed') {
        setStatusNotice({
          type: 'ok',
          text: isSw
            ? 'Malipo yamethibitishwa! Tiketi zako za QR sasa ziko tayari.'
            : 'Payment verified and settled! Your QR tickets have been issued.',
        });
        await onStatusChanged();
      } else if (res.status === 'failed') {
        setStatusNotice({
          type: 'err',
          text:
            res.detail ||
            (isSw
              ? 'Malipo yalikataliwa au muda uliisha. Unaweza kujaribu tena.'
              : 'Payment was declined or expired. You may retry checkout.'),
        });
        await onStatusChanged();
      } else {
        setStatusNotice({
          type: 'info',
          text:
            res.detail ||
            (isSw
              ? 'Malipo bado yanasubiri uthibitisho kutoka kwa mtoa huduma.'
              : 'Payment is still awaiting confirmation from the provider.'),
        });
      }
    } finally {
      setReconciling(false);
    }
  };

  return (
    <div className="border border-slate-200 rounded-xl p-3.5 bg-[#F4F7FB] space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold text-[#102B55]">
          {isSw ? 'Kamilisha Malipo' : 'Complete Checkout'}
        </p>
        <span className="font-bold text-[#2563EB] tabular-nums">
          KES {amountKes.toLocaleString()}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label={isSw ? 'Njia ya malipo' : 'Payment provider'}>
        <button
          type="button"
          role="tab"
          aria-selected={provider === 'mpesa'}
          onClick={() => {
            setProvider('mpesa');
            setStatusNotice(null);
          }}
          className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-semibold transition-colors ${
            provider === 'mpesa'
              ? 'bg-[#102B55] text-white border-[#102B55]'
              : 'bg-white text-[#102B55] border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
          <span>M-Pesa</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={provider === 'card'}
          onClick={() => {
            setProvider('card');
            setStatusNotice(null);
          }}
          className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-semibold transition-colors ${
            provider === 'card'
              ? 'bg-[#102B55] text-white border-[#102B55]'
              : 'bg-white text-[#102B55] border-slate-300 hover:bg-slate-50'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isSw ? 'Kadi (Card)' : 'Card'}</span>
        </button>
      </div>

      <form onSubmit={handleInitiate} className="space-y-2.5">
        {provider === 'mpesa' ? (
          <div>
            <label htmlFor={`mpesa-phone-${registrationId}`} className="block text-[11px] font-semibold text-[#102B55] mb-1">
              {isSw ? 'Nambari ya M-Pesa (Safaricom) *' : 'M-Pesa Phone Number *'}
            </label>
            <input
              id={`mpesa-phone-${registrationId}`}
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0712 345 678 or +254712345678"
              className="w-full min-h-[40px] px-3 text-xs border border-slate-300 rounded-lg bg-white"
            />
          </div>
        ) : (
          <p className="text-[11px] text-[#64748B]">
            {isSw
              ? 'Utaelekezwa kwenye ukurasa salama wa malipo ya kadi wa mtoa huduma.'
              : 'You will be directed to our verified card checkout session in KES.'}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 min-h-[40px] px-3 py-2 bg-[#2563EB] text-white font-semibold rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {submitting
              ? isSw
                ? 'Inaanzisha...'
                : 'Initiating...'
              : provider === 'mpesa'
                ? isSw
                  ? 'Tuma Ombi la M-Pesa'
                  : 'Pay via M-Pesa'
                : isSw
                  ? 'Lipa kwa Kadi'
                  : 'Pay via Card'}
          </button>

          <button
            type="button"
            disabled={reconciling}
            onClick={() => void handleVerifyStatus()}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-300 text-[#102B55] font-semibold rounded-lg hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${reconciling ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isSw ? 'Kagua Hali' : 'Check Status'}</span>
          </button>
        </div>
      </form>

      {statusNotice && (
        <div
          role={statusNotice.type === 'err' ? 'alert' : 'status'}
          className={`rounded-lg p-2.5 border text-[11px] space-y-1 ${
            statusNotice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : statusNotice.type === 'err'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-white border-slate-200 text-[#102B55]'
          }`}
        >
          <div className="flex items-start gap-1.5">
            {statusNotice.type === 'err' && (
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <p>{statusNotice.text}</p>
          </div>
          {statusNotice.reference && (
            <p className="font-mono text-[10px] text-[#64748B]">
              Ref: {statusNotice.reference}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
