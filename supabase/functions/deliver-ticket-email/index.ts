import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  dispatchTicketConfirmationEmail,
  isEmailIntegrationConfigured,
} from '../_shared/email.ts';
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
    const userClient = createUserSupabaseClient(authHeader);
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Invalid or expired session' }, 401, cors);
    }

    if (!isEmailIntegrationConfigured()) {
      return jsonResponse(
        {
          delivered: false,
          emailConfigured: false,
          message:
            'Email delivery service key (EMAIL_SERVICE_API_KEY) is not configured yet. Tickets remain available for immediate PDF download in your Member Dashboard.',
        },
        200,
        cors,
      );
    }

    const body = (await req.json()) as { registrationId?: string; portalBaseUrl?: string };
    const registrationId = body.registrationId?.trim();
    if (!registrationId) {
      return jsonResponse({ error: 'registrationId is required' }, 400, cors);
    }

    // Fetch tickets visible under caller RLS (owner or event operator)
    const { data: tickets, error: tkErr } = await userClient
      .from('tickets')
      .select(
        'id, registration_id, event_id, user_id, ticket_code, qr_token, attendee_name, ticket_category, payment_status, events(title_en, title_sw, start_at, venue_en, venue_sw), profiles:user_id(full_name, email, preferred_language)',
      )
      .eq('registration_id', registrationId);

    if (tkErr || !tickets || tickets.length === 0) {
      return jsonResponse(
        {
          delivered: false,
          emailConfigured: true,
          message:
            'No issued tickets found for this registration (paid bookings require confirmed settlement first).',
        },
        404,
        cors,
      );
    }

    const first = tickets[0] as Record<string, unknown>;
    const evt = (Array.isArray(first.events) ? first.events[0] : first.events) as Record<
      string,
      unknown
    > | null;
    const prof = (Array.isArray(first.profiles) ? first.profiles[0] : first.profiles) as Record<
      string,
      unknown
    > | null;

    const recipientEmail = String(prof?.email ?? user.email ?? '');
    const preferredLanguage = prof?.preferred_language === 'sw' ? 'sw' : 'en';
    const recipientName = String(prof?.full_name ?? 'Member');
    const eventTitle =
      preferredLanguage === 'sw'
        ? String(evt?.title_sw || evt?.title_en || 'Tukio la Mwalimu Hub Kenya')
        : String(evt?.title_en || evt?.title_sw || 'Mwalimu Hub Kenya Event');
    const eventVenue =
      preferredLanguage === 'sw'
        ? String(evt?.venue_sw || evt?.venue_en || 'Itatangazwa')
        : String(evt?.venue_en || evt?.venue_sw || 'Venue TBA');
    const eventDate = evt?.start_at
      ? new Date(String(evt.start_at)).toLocaleString(
          preferredLanguage === 'sw' ? 'sw-KE' : 'en-KE',
          { dateStyle: 'medium', timeStyle: 'short' },
        )
      : 'TBA';

    let portalUrl: string | undefined;
    let privacyUrl: string | undefined;
    if (body.portalBaseUrl) {
      try {
        const parsed = new URL(body.portalBaseUrl);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          portalUrl = `${parsed.origin}/${preferredLanguage}/dashboard/tickets`;
          privacyUrl = `${parsed.origin}/${preferredLanguage}/legal/privacy`;
        }
      } catch {
        portalUrl = undefined;
        privacyUrl = undefined;
      }
    }

    const result = await dispatchTicketConfirmationEmail({
      recipientEmail,
      recipientName,
      eventTitle,
      eventDate,
      eventVenue,
      preferredLanguage,
      portalUrl,
      privacyUrl,
      tickets: tickets.map((t) => {
        const row = t as Record<string, unknown>;
        const code = String(row.ticket_code);
        const token = row.qr_token ? String(row.qr_token) : '';
        return {
          ticketCode: code,
          ticketCategory: String(row.ticket_category),
          attendeeName: String(row.attendee_name),
          qrPayload: token ? `MHK1|${code}|${token}` : code,
        };
      }),
    });

    if (result.delivered) {
      const serviceClient = createServiceSupabaseClient();
      await serviceClient
        .from('tickets')
        .update({ email_delivered_at: new Date().toISOString() })
        .eq('registration_id', registrationId);
    }

    return jsonResponse(result, 200, cors);
  } catch (err) {
    return jsonResponse(
      {
        delivered: false,
        emailConfigured: isEmailIntegrationConfigured(),
        message: err instanceof Error ? err.message : 'Unable to dispatch ticket email.',
      },
      500,
      cors,
    );
  }
});
