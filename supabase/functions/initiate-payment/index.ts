import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  createStripeCheckoutSession,
  getCardGatewayConfig,
  getDarajaConfig,
  hmacSha256Hex,
  initiateDarajaStkPush,
  normalizeKenyanMpesaPhone,
} from '../_shared/payments.ts';
import { createServiceSupabaseClient, createUserSupabaseClient } from '../_shared/supabase.ts';

function resolveSafeAppOrigin(requestOrigin: string | null): string | null {
  const configuredOrigin = Deno.env.get('APP_URL')?.trim();
  const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
    return requestOrigin.replace(/\/$/, '');
  }
  if (configuredOrigin && /^https?:\/\//i.test(configuredOrigin)) {
    return configuredOrigin.replace(/\/$/, '');
  }
  if (requestOrigin && /^https?:\/\//i.test(requestOrigin) && allowedOrigins.length === 0) {
    return requestOrigin.replace(/\/$/, '');
  }
  return null;
}

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req.headers.get('origin'));
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, cors);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Missing bearer authorization token' }, 401, cors);
  }

  try {
    const userClient = createUserSupabaseClient(authHeader);
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Unauthorized' }, 401, cors);
    }

    const body = (await req.json()) as {
      registrationId?: string;
      provider?: 'mpesa' | 'card';
      phoneNumber?: string;
      returnSlug?: string;
    };

    if (!body.registrationId || (body.provider !== 'mpesa' && body.provider !== 'card')) {
      return jsonResponse({ error: 'Valid registrationId and payment provider are required' }, 400, cors);
    }

    // Fetch authoritative registration + event title owned by authenticated caller
    const { data: reg, error: regErr } = await userClient
      .from('registrations')
      .select('id, user_id, event_id, total_amount_kes, payment_status, status, events(slug, title_en)')
      .eq('id', body.registrationId)
      .eq('user_id', user.id)
      .single();

    if (regErr || !reg) {
      return jsonResponse({ error: 'Registration not found' }, 404, cors);
    }

    if (reg.status === 'cancelled') {
      return jsonResponse({ error: 'Cancelled registrations cannot be paid' }, 409, cors);
    }

    if (reg.payment_status === 'free' || reg.payment_status === 'paid' || reg.payment_status === 'refunded') {
      return jsonResponse({ error: 'Registration does not require further payment' }, 409, cors);
    }

    const amountKes = Number(reg.total_amount_kes);
    if (!Number.isFinite(amountKes) || amountKes <= 0) {
      return jsonResponse({ error: 'Registration total must be greater than KES 0 for online payment' }, 400, cors);
    }

    const serviceClient = createServiceSupabaseClient();
    const reference = `MHK-${body.provider.toUpperCase()}-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;

    if (body.provider === 'mpesa') {
      const darajaCfg = getDarajaConfig();
      const webhookSecret = Deno.env.get('PAYMENT_WEBHOOK_SECRET')?.trim();
      if (!darajaCfg || !webhookSecret) {
        return jsonResponse(
          {
            error:
              'M-Pesa Daraja credentials or PAYMENT_WEBHOOK_SECRET are not yet configured on the server. Add MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_PASSKEY, MPESA_SHORTCODE, and PAYMENT_WEBHOOK_SECRET in Supabase Edge Function Secrets.',
            gatewayConfigured: false,
            provider: 'mpesa',
          },
          503,
          cors,
        );
      }

      const phone254 = normalizeKenyanMpesaPhone(body.phoneNumber ?? '');
      if (!phone254) {
        return jsonResponse(
          { error: 'Enter a valid Kenyan Safaricom phone number (e.g. 0712345678 or +254712345678).' },
          400,
          cors,
        );
      }

      const { data: paymentRow, error: payInsertErr } = await serviceClient
        .from('payments')
        .insert({
          registration_id: reg.id,
          user_id: user.id,
          provider: 'mpesa',
          provider_reference: reference,
          payer_phone: phone254,
          amount_kes: amountKes,
          currency: 'KES',
          status: 'initiated',
        })
        .select('id, provider, provider_reference, amount_kes, currency, status')
        .single();

      if (payInsertErr || !paymentRow) {
        return jsonResponse({ error: payInsertErr?.message || 'Unable to record payment attempt' }, 400, cors);
      }

      try {
        const callbackToken = await hmacSha256Hex(webhookSecret, reference);
        const separator = darajaCfg.callbackBaseUrl.includes('?') ? '&' : '?';
        const callbackUrl = `${darajaCfg.callbackBaseUrl}${separator}provider=mpesa&ref=${encodeURIComponent(reference)}&token=${callbackToken}`;
        const eventRow = Array.isArray(reg.events) ? reg.events[0] : reg.events;
        const eventTitle = String((eventRow as { title_en?: string } | null)?.title_en ?? 'Mwalimu Hub Event');

        const stk = await initiateDarajaStkPush(darajaCfg, {
          amountKes,
          phone254,
          accountReference: reference,
          callbackUrl,
          transactionDesc: `MHK ${eventTitle}`.slice(0, 30),
        });

        await serviceClient
          .from('payments')
          .update({
            gateway_checkout_id: stk.checkoutRequestId,
            merchant_request_id: stk.merchantRequestId,
            raw_callback: stk.raw,
          })
          .eq('id', paymentRow.id);

        return jsonResponse(
          {
            payment: {
              ...paymentRow,
              gateway_checkout_id: stk.checkoutRequestId,
              merchant_request_id: stk.merchantRequestId,
            },
            gatewayConfigured: true,
            provider: 'mpesa',
            customerMessage:
              stk.customerMessage ||
              `M-Pesa payment prompt sent to ${phone254}. Enter your M-Pesa PIN to authorise KES ${amountKes.toLocaleString()}.`,
          },
          201,
          cors,
        );
      } catch (stkErr) {
        const errMsg = stkErr instanceof Error ? stkErr.message : 'M-Pesa STK Push initiation failed';
        await serviceClient.rpc('record_payment_failure', {
          p_provider_reference: reference,
          p_failure_reason: errMsg,
          p_raw_callback: { initiationError: errMsg },
        });
        return jsonResponse({ error: errMsg, gatewayConfigured: true }, 502, cors);
      }
    }

    // Official Card Payment Provider (Stripe Checkout Session in KES)
    const cardCfg = getCardGatewayConfig();
    if (!cardCfg) {
      return jsonResponse(
        {
          error:
            'Card gateway credentials are not yet configured on the server. Add CARD_PAYMENT_SECRET_KEY and CARD_WEBHOOK_SECRET in Supabase Edge Function Secrets.',
          gatewayConfigured: false,
          provider: 'card',
        },
        503,
        cors,
      );
    }

    const appOrigin = resolveSafeAppOrigin(req.headers.get('origin'));
    if (!appOrigin) {
      return jsonResponse(
        { error: 'APP_URL or ALLOWED_ORIGINS must be configured on the server for card checkout redirects.' },
        503,
        cors,
      );
    }

    const { data: paymentRow, error: payInsertErr } = await serviceClient
      .from('payments')
      .insert({
        registration_id: reg.id,
        user_id: user.id,
        provider: 'card',
        provider_reference: reference,
        amount_kes: amountKes,
        currency: 'KES',
        status: 'initiated',
      })
      .select('id, provider, provider_reference, amount_kes, currency, status')
      .single();

    if (payInsertErr || !paymentRow) {
      return jsonResponse({ error: payInsertErr?.message || 'Unable to record card payment attempt' }, 400, cors);
    }

    try {
      const eventRow = Array.isArray(reg.events) ? reg.events[0] : reg.events;
      const eventTitle = String((eventRow as { title_en?: string } | null)?.title_en ?? 'Mwalimu Hub Event');
      const slug = body.returnSlug || (eventRow as { slug?: string } | null)?.slug;
      const baseReturn = slug ? `${appOrigin}/events/${encodeURIComponent(slug)}` : `${appOrigin}/dashboard/registrations`;
      const successUrl = `${baseReturn}?payment_status=returned&ref=${encodeURIComponent(reference)}`;
      const cancelUrl = `${baseReturn}?payment_status=cancelled&ref=${encodeURIComponent(reference)}`;

      const session = await createStripeCheckoutSession(cardCfg.secretKey, {
        amountKes,
        registrationId: reg.id,
        providerReference: reference,
        eventTitle,
        customerEmail: user.email ?? undefined,
        successUrl,
        cancelUrl,
      });

      await serviceClient
        .from('payments')
        .update({
          gateway_checkout_id: session.sessionId,
          raw_callback: session.raw,
        })
        .eq('id', paymentRow.id);

      return jsonResponse(
        {
          payment: {
            ...paymentRow,
            gateway_checkout_id: session.sessionId,
          },
          checkoutUrl: session.checkoutUrl,
          gatewayConfigured: true,
          provider: 'card',
        },
        201,
        cors,
      );
    } catch (cardErr) {
      const errMsg = cardErr instanceof Error ? cardErr.message : 'Card checkout initiation failed';
      await serviceClient.rpc('record_payment_failure', {
        p_provider_reference: reference,
        p_failure_reason: errMsg,
        p_raw_callback: { initiationError: errMsg },
      });
      return jsonResponse({ error: errMsg, gatewayConfigured: true }, 502, cors);
    }
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Payment initiation failed' },
      500,
      cors,
    );
  }
});
