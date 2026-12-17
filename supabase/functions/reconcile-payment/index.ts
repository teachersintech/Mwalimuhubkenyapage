import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  getCardGatewayConfig,
  getDarajaConfig,
  queryDarajaStkStatus,
  retrieveStripeCheckoutSession,
} from '../_shared/payments.ts';
import { dispatchPaymentAndTicketEmailsBestEffort } from '../_shared/settlement_email.ts';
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

    const body = (await req.json()) as {
      paymentId?: string;
      registrationId?: string;
    };

    if (!body.paymentId && !body.registrationId) {
      return jsonResponse({ error: 'paymentId or registrationId is required' }, 400, cors);
    }

    const serviceClient = createServiceSupabaseClient();

    const { data: rolesData } = await serviceClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);
    const roles = (rolesData ?? []).map((r) => String(r.role));
    const isOperator = roles.includes('admin') || roles.includes('organiser');

    let query = serviceClient
      .from('payments')
      .select(
        'id, registration_id, user_id, provider, provider_reference, gateway_checkout_id, amount_kes, status, payer_phone, mpesa_receipt_number',
      )
      .order('created_at', { ascending: false })
      .limit(1);

    if (body.paymentId) {
      query = query.eq('id', body.paymentId);
    } else if (body.registrationId) {
      query = query.eq('registration_id', body.registrationId);
    }

    const { data: paymentRow, error: payErr } = await query.maybeSingle();
    if (payErr || !paymentRow) {
      return jsonResponse({ error: 'No payment transaction found to reconcile.' }, 404, cors);
    }

    if (!isOperator && paymentRow.user_id !== user.id) {
      return jsonResponse({ error: 'Forbidden' }, 403, cors);
    }

    if (paymentRow.status === 'confirmed' || paymentRow.status === 'refunded') {
      await serviceClient
        .from('payments')
        .update({ reconciled_at: new Date().toISOString(), reconciled_by: user.id })
        .eq('id', paymentRow.id);

      return jsonResponse(
        {
          reconciled: true,
          status: paymentRow.status,
          paymentId: paymentRow.id,
          idempotent: true,
        },
        200,
        cors,
      );
    }

    if (!paymentRow.gateway_checkout_id) {
      return jsonResponse(
        {
          reconciled: false,
          status: paymentRow.status,
          error: 'No gateway checkout reference was stored for this transaction.',
        },
        400,
        cors,
      );
    }

    if (paymentRow.provider === 'mpesa') {
      const darajaCfg = getDarajaConfig();
      if (!darajaCfg) {
        return jsonResponse(
          { error: 'M-Pesa Daraja credentials are not configured on the server.', gatewayConfigured: false },
          503,
          cors,
        );
      }

      const stkStatus = await queryDarajaStkStatus(darajaCfg, paymentRow.gateway_checkout_id);
      if (stkStatus.settled) {
        const { data: settleData, error: settleErr } = await serviceClient.rpc(
          'confirm_payment_and_issue_tickets',
          {
            p_registration_id: paymentRow.registration_id,
            p_provider: 'mpesa',
            p_provider_reference: paymentRow.provider_reference,
            p_amount_kes: Number(paymentRow.amount_kes),
            p_raw_callback: stkStatus.raw,
            p_gateway_checkout_id: paymentRow.gateway_checkout_id,
            p_mpesa_receipt_number: paymentRow.mpesa_receipt_number ?? null,
            p_payer_phone: paymentRow.payer_phone ?? null,
            p_reconciled_by: user.id,
          },
        );
        if (settleErr) {
          return jsonResponse({ error: settleErr.message }, 400, cors);
        }
        await dispatchPaymentAndTicketEmailsBestEffort(serviceClient, {
          registrationId: paymentRow.registration_id,
          provider: 'mpesa',
          providerReference: paymentRow.provider_reference,
          amountKes: Number(paymentRow.amount_kes),
          receiptNumber: paymentRow.mpesa_receipt_number ?? null,
        });
        return jsonResponse(
          { reconciled: true, status: 'confirmed', result: settleData, detail: stkStatus.resultDesc },
          200,
          cors,
        );
      }

      if (stkStatus.failed) {
        await serviceClient.rpc('record_payment_failure', {
          p_provider_reference: paymentRow.provider_reference,
          p_gateway_checkout_id: paymentRow.gateway_checkout_id,
          p_failure_reason: stkStatus.resultDesc || 'M-Pesa STK prompt declined or timed out',
          p_raw_callback: stkStatus.raw,
          p_reconciled_by: user.id,
        });
        return jsonResponse(
          { reconciled: true, status: 'failed', detail: stkStatus.resultDesc },
          200,
          cors,
        );
      }

      await serviceClient
        .from('payments')
        .update({ reconciled_at: new Date().toISOString(), reconciled_by: user.id })
        .eq('id', paymentRow.id);

      return jsonResponse(
        {
          reconciled: true,
          status: paymentRow.status,
          pending: true,
          detail: stkStatus.resultDesc || 'Transaction is still awaiting M-Pesa PIN confirmation.',
        },
        200,
        cors,
      );
    }

    if (paymentRow.provider === 'card') {
      const cardCfg = getCardGatewayConfig();
      if (!cardCfg) {
        return jsonResponse(
          { error: 'Card gateway credentials are not configured on the server.', gatewayConfigured: false },
          503,
          cors,
        );
      }

      const sessionStatus = await retrieveStripeCheckoutSession(
        cardCfg.secretKey,
        paymentRow.gateway_checkout_id,
      );

      if (sessionStatus.settled) {
        const { data: settleData, error: settleErr } = await serviceClient.rpc(
          'confirm_payment_and_issue_tickets',
          {
            p_registration_id: paymentRow.registration_id,
            p_provider: 'card',
            p_provider_reference: paymentRow.provider_reference,
            p_amount_kes: sessionStatus.amountKes || Number(paymentRow.amount_kes),
            p_raw_callback: {
              ...sessionStatus.raw,
              payment_intent: sessionStatus.paymentIntentId ?? null,
            },
            p_gateway_checkout_id: paymentRow.gateway_checkout_id,
            p_reconciled_by: user.id,
          },
        );
        if (settleErr) {
          return jsonResponse({ error: settleErr.message }, 400, cors);
        }
        await dispatchPaymentAndTicketEmailsBestEffort(serviceClient, {
          registrationId: paymentRow.registration_id,
          provider: 'card',
          providerReference: paymentRow.provider_reference,
          amountKes: sessionStatus.amountKes || Number(paymentRow.amount_kes),
        });
        return jsonResponse({ reconciled: true, status: 'confirmed', result: settleData }, 200, cors);
      }

      if (sessionStatus.failed) {
        await serviceClient.rpc('record_payment_failure', {
          p_provider_reference: paymentRow.provider_reference,
          p_gateway_checkout_id: paymentRow.gateway_checkout_id,
          p_failure_reason: 'Stripe card checkout session expired without payment',
          p_raw_callback: sessionStatus.raw,
          p_reconciled_by: user.id,
        });
        return jsonResponse(
          { reconciled: true, status: 'failed', detail: 'Card checkout session expired.' },
          200,
          cors,
        );
      }

      await serviceClient
        .from('payments')
        .update({ reconciled_at: new Date().toISOString(), reconciled_by: user.id })
        .eq('id', paymentRow.id);

      return jsonResponse(
        {
          reconciled: true,
          status: paymentRow.status,
          pending: true,
          detail: `Card checkout status: ${sessionStatus.status} (${sessionStatus.paymentStatus}).`,
        },
        200,
        cors,
      );
    }

    return jsonResponse({ reconciled: true, status: paymentRow.status }, 200, cors);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Payment reconciliation failed' },
      500,
      cors,
    );
  }
});
