import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createStripeRefund, getCardGatewayConfig, retrieveStripeCheckoutSession } from '../_shared/payments.ts';
import { createServiceSupabaseClient, createUserSupabaseClient } from '../_shared/supabase.ts';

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

    const serviceClient = createServiceSupabaseClient();
    const { data: roleRows } = await serviceClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    const isAdmin = (roleRows ?? []).some((r) => String(r.role) === 'admin');
    if (!isAdmin) {
      return jsonResponse({ error: 'Forbidden: administrator role required' }, 403, cors);
    }

    const body = (await req.json()) as {
      paymentId?: string;
      refundReason?: string;
      refundAmountKes?: number;
      externalRefundReference?: string;
    };

    if (!body.paymentId || !body.refundReason?.trim()) {
      return jsonResponse({ error: 'paymentId and refundReason are required' }, 400, cors);
    }

    const { data: paymentRow, error: payErr } = await serviceClient
      .from('payments')
      .select('id, provider, gateway_checkout_id, amount_kes, status, raw_callback')
      .eq('id', body.paymentId)
      .single();

    if (payErr || !paymentRow) {
      return jsonResponse({ error: 'Payment record not found' }, 404, cors);
    }

    if (paymentRow.status !== 'confirmed') {
      return jsonResponse(
        { error: `Only confirmed payments can be refunded (status: ${paymentRow.status})` },
        409,
        cors,
      );
    }

    const refundAmount = body.refundAmountKes ?? Number(paymentRow.amount_kes);
    let refundReference = body.externalRefundReference?.trim() || '';
    let gatewayPayload: Record<string, unknown> = {};

    // For Stripe card payments, execute an official API refund when secret key is configured
    if (paymentRow.provider === 'card') {
      const cardCfg = getCardGatewayConfig();
      if (cardCfg && paymentRow.gateway_checkout_id) {
        const rawObj = (paymentRow.raw_callback as Record<string, unknown> | null) ?? {};
        let paymentIntentId = typeof rawObj.payment_intent === 'string' ? rawObj.payment_intent : undefined;
        if (!paymentIntentId) {
          const sessionInfo = await retrieveStripeCheckoutSession(
            cardCfg.secretKey,
            paymentRow.gateway_checkout_id,
          );
          paymentIntentId = sessionInfo.paymentIntentId;
        }
        if (paymentIntentId) {
          const stripeRefund = await createStripeRefund(cardCfg.secretKey, {
            paymentIntentId,
            amountKes: refundAmount,
            reason: body.refundReason.trim(),
          });
          refundReference = stripeRefund.refundId;
          gatewayPayload = stripeRefund.raw;
        }
      }
    }

    const { data: rpcResult, error: rpcErr } = await serviceClient.rpc('record_payment_refund', {
      p_payment_id: paymentRow.id,
      p_refund_reference: refundReference || `REF-${crypto.randomUUID().slice(0, 10).toUpperCase()}`,
      p_refund_reason: body.refundReason.trim(),
      p_refund_amount_kes: refundAmount,
      p_raw_callback: gatewayPayload,
      p_actor_id: user.id,
    });

    if (rpcErr) {
      return jsonResponse({ error: rpcErr.message }, 400, cors);
    }

    return jsonResponse({ refunded: true, result: rpcResult }, 200, cors);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Refund processing failed' },
      500,
      cors,
    );
  }
});
