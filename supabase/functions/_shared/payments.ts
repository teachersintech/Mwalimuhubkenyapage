export interface DarajaConfig {
  env: 'sandbox' | 'production';
  baseUrl: string;
  consumerKey: string;
  consumerSecret: string;
  passkey: string;
  shortcode: string;
  transactionType: 'CustomerPayBillOnline' | 'CustomerBuyGoodsOnline';
  callbackBaseUrl: string;
}

export interface CardGatewayConfig {
  secretKey: string;
  webhookSecret?: string;
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function normalizeKenyanMpesaPhone(rawPhone: string): string | null {
  const digits = rawPhone.replace(/[\s\-()+]/g, '');
  if (/^254(7|1)\d{8}$/.test(digits)) return digits;
  if (/^0(7|1)\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^(7|1)\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

export function getDarajaConfig(): DarajaConfig | null {
  const consumerKey = Deno.env.get('MPESA_CONSUMER_KEY')?.trim();
  const consumerSecret = Deno.env.get('MPESA_CONSUMER_SECRET')?.trim();
  const passkey = Deno.env.get('MPESA_PASSKEY')?.trim();
  const shortcode = Deno.env.get('MPESA_SHORTCODE')?.trim();
  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();

  if (!consumerKey || !consumerSecret || !passkey || !shortcode) {
    return null;
  }

  const env = Deno.env.get('MPESA_ENV')?.trim().toLowerCase() === 'production' ? 'production' : 'sandbox';
  const baseUrl =
    env === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';
  const txRaw = Deno.env.get('MPESA_TRANSACTION_TYPE')?.trim();
  const transactionType =
    txRaw === 'CustomerBuyGoodsOnline' ? 'CustomerBuyGoodsOnline' : 'CustomerPayBillOnline';

  const explicitCallback = Deno.env.get('MPESA_CALLBACK_URL')?.trim();
  const callbackBaseUrl =
    explicitCallback ||
    (supabaseUrl ? `${supabaseUrl.replace(/\/$/, '')}/functions/v1/payment-webhook` : '');

  if (!callbackBaseUrl.startsWith('https://')) {
    return null;
  }

  return {
    env,
    baseUrl,
    consumerKey,
    consumerSecret,
    passkey,
    shortcode,
    transactionType,
    callbackBaseUrl,
  };
}

export function getCardGatewayConfig(): CardGatewayConfig | null {
  const secretKey = Deno.env.get('CARD_PAYMENT_SECRET_KEY')?.trim();
  if (!secretKey) return null;
  const webhookSecret = Deno.env.get('CARD_WEBHOOK_SECRET')?.trim() || undefined;
  return { secretKey, webhookSecret };
}

export function darajaTimestampNairobi(now = new Date()): string {
  // Africa/Nairobi is fixed UTC+3
  const eatMs = now.getTime() + 3 * 60 * 60 * 1000;
  const d = new Date(eatMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    String(d.getUTCFullYear()) +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds())
  );
}

export function buildDarajaPassword(shortcode: string, passkey: string, timestamp: string): string {
  return btoa(`${shortcode}${passkey}${timestamp}`);
}

export async function fetchDarajaAccessToken(cfg: DarajaConfig): Promise<string> {
  const credentials = btoa(`${cfg.consumerKey}:${cfg.consumerSecret}`);
  const resp = await fetch(`${cfg.baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    method: 'GET',
    headers: {
      Authorization: `Basic ${credentials}`,
      Accept: 'application/json',
    },
  });

  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok || typeof data.access_token !== 'string') {
    throw new Error(
      String(data.errorMessage ?? data.error_description ?? 'Failed to authenticate with M-Pesa Daraja API.'),
    );
  }
  return data.access_token;
}

export async function initiateDarajaStkPush(
  cfg: DarajaConfig,
  params: {
    amountKes: number;
    phone254: string;
    accountReference: string;
    callbackUrl: string;
    transactionDesc: string;
  },
): Promise<{
  merchantRequestId: string;
  checkoutRequestId: string;
  responseCode: string;
  responseDescription: string;
  customerMessage?: string;
  raw: Record<string, unknown>;
}> {
  const accessToken = await fetchDarajaAccessToken(cfg);
  const timestamp = darajaTimestampNairobi();
  const password = buildDarajaPassword(cfg.shortcode, cfg.passkey, timestamp);

  // Safaricom requires integer KES >= 1
  const roundedAmount = Math.max(1, Math.round(params.amountKes));

  const payload = {
    BusinessShortCode: cfg.shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: cfg.transactionType,
    Amount: roundedAmount,
    PartyA: params.phone254,
    PartyB: cfg.shortcode,
    PhoneNumber: params.phone254,
    CallBackURL: params.callbackUrl,
    AccountReference: params.accountReference.slice(0, 24),
    TransactionDesc: params.transactionDesc.slice(0, 30),
  };

  const resp = await fetch(`${cfg.baseUrl}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok || String(data.ResponseCode ?? '') !== '0' || !data.CheckoutRequestID) {
    throw new Error(
      String(data.errorMessage ?? data.ResponseDescription ?? 'M-Pesa STK Push initiation failed.'),
    );
  }

  return {
    merchantRequestId: String(data.MerchantRequestID ?? ''),
    checkoutRequestId: String(data.CheckoutRequestID),
    responseCode: String(data.ResponseCode),
    responseDescription: String(data.ResponseDescription ?? ''),
    customerMessage: data.CustomerMessage ? String(data.CustomerMessage) : undefined,
    raw: data,
  };
}

export async function queryDarajaStkStatus(
  cfg: DarajaConfig,
  checkoutRequestId: string,
): Promise<{
  settled: boolean;
  failed: boolean;
  pending: boolean;
  resultCode: string;
  resultDesc: string;
  raw: Record<string, unknown>;
}> {
  const accessToken = await fetchDarajaAccessToken(cfg);
  const timestamp = darajaTimestampNairobi();
  const password = buildDarajaPassword(cfg.shortcode, cfg.passkey, timestamp);

  const resp = await fetch(`${cfg.baseUrl}/mpesa/stkpushquery/v1/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      BusinessShortCode: cfg.shortcode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
  });

  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  // Daraja returns errorCode '500.001.1001' while STK transaction is still being processed
  if (!resp.ok && String(data.errorCode ?? '') === '500.001.1001') {
    return {
      settled: false,
      failed: false,
      pending: true,
      resultCode: 'PENDING',
      resultDesc: String(data.errorMessage ?? 'The transaction is being processed'),
      raw: data,
    };
  }

  if (!resp.ok) {
    throw new Error(String(data.errorMessage ?? data.ResponseDescription ?? 'M-Pesa status query failed.'));
  }

  const resultCode = String(data.ResultCode ?? '');
  const resultDesc = String(data.ResultDesc ?? data.ResponseDescription ?? '');

  if (resultCode === '0') {
    return { settled: true, failed: false, pending: false, resultCode, resultDesc, raw: data };
  }
  if (resultCode === '') {
    return { settled: false, failed: false, pending: true, resultCode: 'PENDING', resultDesc, raw: data };
  }
  return { settled: false, failed: true, pending: false, resultCode, resultDesc, raw: data };
}

export function extractDarajaCallbackItems(
  stkCallback: Record<string, unknown>,
): { amountKes?: number; mpesaReceiptNumber?: string; phoneNumber?: string } {
  const metadata = stkCallback.CallbackMetadata as { Item?: { Name?: string; Value?: unknown }[] } | undefined;
  const items = Array.isArray(metadata?.Item) ? metadata.Item : [];
  let amountKes: number | undefined;
  let mpesaReceiptNumber: string | undefined;
  let phoneNumber: string | undefined;

  for (const item of items) {
    if (item?.Name === 'Amount' && item.Value !== undefined) {
      amountKes = Number(item.Value);
    } else if (item?.Name === 'MpesaReceiptNumber' && item.Value !== undefined) {
      mpesaReceiptNumber = String(item.Value);
    } else if (item?.Name === 'PhoneNumber' && item.Value !== undefined) {
      phoneNumber = String(item.Value);
    }
  }
  return { amountKes, mpesaReceiptNumber, phoneNumber };
}

export async function createStripeCheckoutSession(
  secretKey: string,
  params: {
    amountKes: number;
    registrationId: string;
    providerReference: string;
    eventTitle: string;
    customerEmail?: string;
    successUrl: string;
    cancelUrl: string;
  },
): Promise<{ sessionId: string; checkoutUrl: string; raw: Record<string, unknown> }> {
  const form = new URLSearchParams();
  form.set('mode', 'payment');
  form.set('payment_method_types[0]', 'card');
  form.set('currency', 'kes');
  form.set('line_items[0][quantity]', '1');
  form.set('line_items[0][price_data][currency]', 'kes');
  form.set('line_items[0][price_data][unit_amount]', String(Math.round(params.amountKes * 100)));
  form.set('line_items[0][price_data][product_data][name]', params.eventTitle.slice(0, 120));
  form.set('client_reference_id', params.registrationId);
  form.set('metadata[registration_id]', params.registrationId);
  form.set('metadata[provider_reference]', params.providerReference);
  form.set('success_url', params.successUrl);
  form.set('cancel_url', params.cancelUrl);
  if (params.customerEmail) {
    form.set('customer_email', params.customerEmail);
  }

  const resp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok || !data.id || !data.url) {
    const errObj = data.error as { message?: string } | undefined;
    throw new Error(errObj?.message || 'Unable to create card checkout session.');
  }

  return {
    sessionId: String(data.id),
    checkoutUrl: String(data.url),
    raw: data,
  };
}

export async function retrieveStripeCheckoutSession(
  secretKey: string,
  sessionId: string,
): Promise<{
  settled: boolean;
  failed: boolean;
  paymentStatus: string;
  status: string;
  amountKes: number;
  paymentIntentId?: string;
  raw: Record<string, unknown>;
}> {
  const resp = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=payment_intent`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
    },
  );
  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok) {
    const errObj = data.error as { message?: string } | undefined;
    throw new Error(errObj?.message || 'Failed to verify Stripe checkout session.');
  }

  const paymentStatus = String(data.payment_status ?? '');
  const status = String(data.status ?? '');
  const amountTotal = Number(data.amount_total ?? 0) / 100;
  const piRaw = data.payment_intent;
  const paymentIntentId =
    typeof piRaw === 'string'
      ? piRaw
      : piRaw && typeof piRaw === 'object' && 'id' in piRaw
        ? String((piRaw as Record<string, unknown>).id)
        : undefined;

  return {
    settled: paymentStatus === 'paid' && status === 'complete',
    failed: status === 'expired',
    paymentStatus,
    status,
    amountKes: amountTotal,
    paymentIntentId,
    raw: data,
  };
}

export async function createStripeRefund(
  secretKey: string,
  params: { paymentIntentId: string; amountKes?: number; reason?: string },
): Promise<{ refundId: string; status: string; raw: Record<string, unknown> }> {
  const form = new URLSearchParams();
  form.set('payment_intent', params.paymentIntentId);
  if (params.amountKes && params.amountKes > 0) {
    form.set('amount', String(Math.round(params.amountKes * 100)));
  }
  form.set('reason', 'requested_by_customer');
  if (params.reason) {
    form.set('metadata[admin_reason]', params.reason.slice(0, 200));
  }

  const resp = await fetch('https://api.stripe.com/v1/refunds', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });
  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok || !data.id) {
    const errObj = data.error as { message?: string } | undefined;
    throw new Error(errObj?.message || 'Stripe refund API request failed.');
  }
  return {
    refundId: String(data.id),
    status: String(data.status ?? 'succeeded'),
    raw: data,
  };
}

export async function verifyStripeWebhookSignature(
  webhookSecret: string,
  sigHeader: string,
  rawBody: string,
  toleranceSeconds = 300,
): Promise<boolean> {
  if (!sigHeader || !webhookSecret) return false;
  const parts = sigHeader.split(',').map((p) => p.trim());
  const timestamp = parts.find((p) => p.startsWith('t='))?.slice(2);
  const signatures = parts.filter((p) => p.startsWith('v1=')).map((p) => p.slice(3));

  if (!timestamp || signatures.length === 0) return false;
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;

  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > toleranceSeconds) return false;

  const expected = await hmacSha256Hex(webhookSecret, `${timestamp}.${rawBody}`);
  return signatures.some((sig) => timingSafeEqual(sig.toLowerCase(), expected.toLowerCase()));
}
