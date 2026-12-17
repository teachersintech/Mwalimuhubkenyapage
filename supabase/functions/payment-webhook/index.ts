import {
  extractDarajaCallbackItems,
  hmacSha256Hex,
  timingSafeEqual,
  verifyStripeWebhookSignature,
} from '../_shared/payments.ts';
import { dispatchPaymentAndTicketEmailsBestEffort } from '../_shared/settlement_email.ts';
import { createServiceSupabaseClient } from '../_shared/supabase.ts';

function jsonWebhookResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return jsonWebhookResponse({ error: 'Method not allowed' }, 405);
  }

  const rawBody = await req.text();
  const stripeSig = req.headers.get('stripe-signature');
  const genericSig = req.headers.get('x-webhook-signature') ?? '';
  const reqUrl = new URL(req.url);
  const queryProvider = reqUrl.searchParams.get('provider');
  const queryRef = reqUrl.searchParams.get('ref') ?? '';
  const queryToken = reqUrl.searchParams.get('token') ?? '';

  const serviceClient = createServiceSupabaseClient();

  try {
    // 1. Official Stripe Card Webhook Path
    if (stripeSig) {
      const cardWebhookSecret =
        Deno.env.get('CARD_WEBHOOK_SECRET')?.trim() ||
        Deno.env.get('PAYMENT_WEBHOOK_SECRET')?.trim();
      if (!cardWebhookSecret) {
        return jsonWebhookResponse({ error: 'CARD_WEBHOOK_SECRET is not configured on the server.' }, 503);
      }

      const validStripe = await verifyStripeWebhookSignature(cardWebhookSecret, stripeSig, rawBody);
      if (!validStripe) {
        return jsonWebhookResponse({ error: 'Invalid Stripe webhook signature' }, 401);
      }

      const event = JSON.parse(rawBody) as {
        id?: string;
        type?: string;
        data?: { object?: Record<string, unknown> };
      };
      const obj = event.data?.object ?? {};
      const metadata = (obj.metadata as Record<string, string> | undefined) ?? {};

      if (
        event.type === 'checkout.session.completed' ||
        event.type === 'checkout.session.async_payment_succeeded'
      ) {
        const sessionId = String(obj.id ?? '');
        const paymentStatus = String(obj.payment_status ?? '');
        if (paymentStatus !== 'paid') {
          return jsonWebhookResponse({ acknowledged: true, status: 'pending' }, 200);
        }

        const registrationId = metadata.registration_id || String(obj.client_reference_id ?? '');
        let providerReference = metadata.provider_reference || '';
        if (!providerReference && sessionId) {
          const { data: existingPay } = await serviceClient
            .from('payments')
            .select('provider_reference')
            .eq('gateway_checkout_id', sessionId)
            .maybeSingle();
          providerReference = existingPay?.provider_reference ?? sessionId;
        }

        const amountKes = Number(obj.amount_total ?? 0) / 100;
        const { data, error } = await serviceClient.rpc('confirm_payment_and_issue_tickets', {
          p_registration_id: registrationId,
          p_provider: 'card',
          p_provider_reference: providerReference,
          p_amount_kes: amountKes,
          p_raw_callback: event,
          p_gateway_checkout_id: sessionId || null,
        });

        if (error) {
          return jsonWebhookResponse({ error: error.message }, 400);
        }
        await dispatchPaymentAndTicketEmailsBestEffort(serviceClient, {
          registrationId,
          provider: 'card',
          providerReference,
          amountKes,
        });
        return jsonWebhookResponse({ acknowledged: true, result: data }, 200);
      }

      if (
        event.type === 'checkout.session.expired' ||
        event.type === 'checkout.session.async_payment_failed' ||
        event.type === 'payment_intent.payment_failed'
      ) {
        const sessionId = String(obj.id ?? '');
        const providerReference = metadata.provider_reference || null;
        const errMsg =
          String(
            (obj.last_payment_error as { message?: string } | undefined)?.message ??
              'Card payment session expired or declined',
          );

        await serviceClient.rpc('record_payment_failure', {
          p_provider_reference: providerReference,
          p_gateway_checkout_id: sessionId || null,
          p_failure_reason: errMsg,
          p_raw_callback: event,
        });
        return jsonWebhookResponse({ acknowledged: true, status: 'failed' }, 200);
      }

      if (event.type === 'charge.refunded') {
        const paymentIntentId = String(obj.payment_intent ?? '');
        if (paymentIntentId) {
          const { data: payRow } = await serviceClient
            .from('payments')
            .select('id, amount_kes')
            .contains('raw_callback', { payment_intent: paymentIntentId })
            .maybeSingle();
          if (payRow) {
            await serviceClient.rpc('record_payment_refund', {
              p_payment_id: payRow.id,
              p_refund_reference: String(obj.id ?? `STRIPE-${paymentIntentId}`),
              p_refund_reason: 'Stripe charge refunded webhook',
              p_refund_amount_kes: Number(obj.amount_refunded ?? payRow.amount_kes * 100) / 100,
              p_raw_callback: event,
            });
          }
        }
        return jsonWebhookResponse({ acknowledged: true, eventType: event.type }, 200);
      }

      return jsonWebhookResponse({ acknowledged: true, ignoredEventType: event.type }, 200);
    }

    // Require PAYMENT_WEBHOOK_SECRET for Daraja callbacks and generic HMAC webhooks
    const webhookSecret = Deno.env.get('PAYMENT_WEBHOOK_SECRET')?.trim();
    if (!webhookSecret) {
      return jsonWebhookResponse(
        { error: 'PAYMENT_WEBHOOK_SECRET is not configured on the server.' },
        503,
      );
    }

    const parsedBody = JSON.parse(rawBody) as Record<string, unknown>;

    // 2. Official Safaricom M-Pesa Daraja STK Callback Path
    const darajaBody = parsedBody.Body as { stkCallback?: Record<string, unknown> } | undefined;
    if (darajaBody?.stkCallback) {
      // Authenticate callback via HMAC query token bound to accountReference OR x-webhook-signature header
      let verified = false;
      if (genericSig) {
        const expectedHmac = await hmacSha256Hex(webhookSecret, rawBody);
        verified = timingSafeEqual(genericSig.toLowerCase(), expectedHmac.toLowerCase());
      } else if (queryProvider === 'mpesa' && queryRef && queryToken) {
        const expectedRefToken = await hmacSha256Hex(webhookSecret, queryRef);
        verified = timingSafeEqual(queryToken.toLowerCase(), expectedRefToken.toLowerCase());
      }

      if (!verified) {
        return jsonWebhookResponse({ error: 'Invalid M-Pesa callback verification token' }, 401);
      }

      const stk = darajaBody.stkCallback;
      const checkoutRequestId = String(stk.CheckoutRequestID ?? '').trim();
      const resultCode = Number(stk.ResultCode ?? -1);
      const resultDesc = String(stk.ResultDesc ?? 'M-Pesa transaction not completed');

      if (!checkoutRequestId) {
        return jsonWebhookResponse({ error: 'Missing CheckoutRequestID in Daraja callback' }, 400);
      }

      const { data: paymentRow, error: payLookupErr } = await serviceClient
        .from('payments')
        .select('id, registration_id, provider_reference, amount_kes, status')
        .eq('gateway_checkout_id', checkoutRequestId)
        .maybeSingle();

      if (payLookupErr || !paymentRow) {
        return jsonWebhookResponse({ error: 'Matching initiated M-Pesa payment not found' }, 404);
      }

      if (queryRef && paymentRow.provider_reference !== queryRef) {
        return jsonWebhookResponse({ error: 'Callback reference mismatch' }, 401);
      }

      if (resultCode !== 0) {
        await serviceClient.rpc('record_payment_failure', {
          p_provider_reference: paymentRow.provider_reference,
          p_gateway_checkout_id: checkoutRequestId,
          p_failure_reason: resultDesc,
          p_raw_callback: parsedBody,
        });
        return jsonWebhookResponse({ ResultCode: 0, ResultDesc: 'Failure recorded' }, 200);
      }

      const items = extractDarajaCallbackItems(stk);
      const paidAmount = items.amountKes ?? Number(paymentRow.amount_kes);

      const { error: settleErr } = await serviceClient.rpc('confirm_payment_and_issue_tickets', {
        p_registration_id: paymentRow.registration_id,
        p_provider: 'mpesa',
        p_provider_reference: paymentRow.provider_reference,
        p_amount_kes: paidAmount,
        p_raw_callback: parsedBody,
        p_gateway_checkout_id: checkoutRequestId,
        p_mpesa_receipt_number: items.mpesaReceiptNumber ?? null,
        p_payer_phone: items.phoneNumber ?? null,
      });

      if (settleErr) {
        return jsonWebhookResponse({ error: settleErr.message }, 400);
      }

      await dispatchPaymentAndTicketEmailsBestEffort(serviceClient, {
        registrationId: paymentRow.registration_id,
        provider: 'mpesa',
        providerReference: paymentRow.provider_reference,
        amountKes: paidAmount,
        receiptNumber: items.mpesaReceiptNumber ?? null,
      });

      return jsonWebhookResponse({ ResultCode: 0, ResultDesc: 'Accepted' }, 200);
    }

    // 3. Generic HMAC-SHA256 Verified Gateway Webhook
    const expectedSig = await hmacSha256Hex(webhookSecret, rawBody);
    if (!timingSafeEqual(genericSig.toLowerCase(), expectedSig.toLowerCase())) {
      return jsonWebhookResponse({ error: 'Invalid webhook signature' }, 401);
    }

    const payload = parsedBody as {
      registrationId?: string;
      provider?: 'mpesa' | 'card';
      providerReference?: string;
      gatewayCheckoutId?: string;
      mpesaReceiptNumber?: string;
      payerPhone?: string;
      amountKes?: number;
      status?: 'confirmed' | 'failed';
      failureReason?: string;
    };

    if (!payload.registrationId || !payload.provider || !payload.providerReference) {
      return jsonWebhookResponse({ error: 'Missing required settlement fields' }, 400);
    }

    if (payload.status === 'failed') {
      const { data: failData, error: failErr } = await serviceClient.rpc('record_payment_failure', {
        p_provider_reference: payload.providerReference,
        p_gateway_checkout_id: payload.gatewayCheckoutId ?? null,
        p_failure_reason: payload.failureReason ?? 'Payment declined by gateway',
        p_raw_callback: payload,
      });
      if (failErr) {
        return jsonWebhookResponse({ error: failErr.message }, 400);
      }
      return jsonWebhookResponse({ acknowledged: true, result: failData }, 200);
    }

    const { data, error } = await serviceClient.rpc('confirm_payment_and_issue_tickets', {
      p_registration_id: payload.registrationId,
      p_provider: payload.provider,
      p_provider_reference: payload.providerReference,
      p_amount_kes: Number(payload.amountKes ?? 0),
      p_raw_callback: payload,
      p_gateway_checkout_id: payload.gatewayCheckoutId ?? null,
      p_mpesa_receipt_number: payload.mpesaReceiptNumber ?? null,
      p_payer_phone: payload.payerPhone ?? null,
    });

    if (error) {
      return jsonWebhookResponse({ error: error.message }, 400);
    }

    await dispatchPaymentAndTicketEmailsBestEffort(serviceClient, {
      registrationId: payload.registrationId,
      provider: payload.provider,
      providerReference: payload.providerReference,
      amountKes: Number(payload.amountKes ?? 0),
      receiptNumber: payload.mpesaReceiptNumber ?? null,
    });

    return jsonWebhookResponse({ acknowledged: true, result: data }, 200);
  } catch (err) {
    return jsonWebhookResponse(
      { error: err instanceof Error ? err.message : 'Webhook processing failed' },
      500,
    );
  }
});
