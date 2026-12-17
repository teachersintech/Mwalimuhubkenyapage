import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { dispatchRegistrationEmailBestEffort } from '../_shared/settlement_email.ts';
import {
  createServiceSupabaseClient,
  createUserSupabaseClient,
} from '../_shared/supabase.ts';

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
    const supabase = createUserSupabaseClient(authHeader);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Invalid or expired session' }, 401, cors);
    }

    const payload = (await req.json()) as {
      eventId?: string;
      ticketTypeId?: string;
      quantity?: number;
      attendeeName?: string;
      couponCode?: string;
      siteBaseUrl?: string;
    };

    const eventId = payload.eventId?.trim();
    const ticketTypeId = payload.ticketTypeId?.trim();
    const quantity = Number(payload.quantity ?? 1);
    const attendeeName = payload.attendeeName?.trim() ?? '';
    const couponCode = payload.couponCode?.trim() || null;

    if (!eventId || !ticketTypeId || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return jsonResponse({ error: 'Invalid registration payload' }, 400, cors);
    }

    let data: unknown = null;
    let error: { message: string } | null = null;

    if (couponCode) {
      const couponRpc = await supabase.rpc('register_for_event_with_coupon', {
        p_event_id: eventId,
        p_ticket_type_id: ticketTypeId,
        p_quantity: quantity,
        p_attendee_name: attendeeName,
        p_coupon_code: couponCode,
      });
      data = couponRpc.data;
      error = couponRpc.error;
    } else {
      const baseRpc = await supabase.rpc('create_event_registration', {
        p_event_id: eventId,
        p_ticket_type_id: ticketTypeId,
        p_quantity: quantity,
        p_attendee_name: attendeeName,
      });
      data = baseRpc.data;
      error = baseRpc.error;
    }

    if (error) {
      return jsonResponse({ error: error.message }, 400, cors);
    }

    const regId = (data as Record<string, unknown> | null)?.registration_id;
    let emailStatus = { delivered: false, emailConfigured: false };
    if (typeof regId === 'string' && regId) {
      const serviceClient = createServiceSupabaseClient();
      emailStatus = await dispatchRegistrationEmailBestEffort(
        serviceClient,
        regId,
        payload.siteBaseUrl,
      );
    }

    return jsonResponse({ registration: data, emailStatus }, 201, cors);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to create registration' },
      500,
      cors,
    );
  }
});
