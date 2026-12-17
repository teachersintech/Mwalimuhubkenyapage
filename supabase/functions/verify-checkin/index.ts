import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createUserSupabaseClient } from '../_shared/supabase.ts';

function parseQrOrCodeInput(rawInput: string): { ticketCode: string; tokenPayload: string | null } {
  const trimmed = rawInput.trim();
  if (trimmed.startsWith('MHK1|')) {
    const parts = trimmed.split('|');
    if (parts.length >= 3 && parts[1]) {
      return {
        ticketCode: parts[1].trim().toUpperCase(),
        tokenPayload: trimmed,
      };
    }
  }
  return {
    ticketCode: trimmed.toUpperCase(),
    tokenPayload: null,
  };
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
    const supabase = createUserSupabaseClient(authHeader);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Unauthorized' }, 401, cors);
    }

    const body = (await req.json()) as {
      eventId?: string;
      ticketCode?: string;
      tokenHash?: string;
      qrPayload?: string;
    };

    const parsed = body.qrPayload
      ? parseQrOrCodeInput(body.qrPayload)
      : {
          ticketCode: (body.ticketCode ?? '').trim().toUpperCase(),
          tokenPayload: body.tokenHash?.trim() || null,
        };

    if (!body.eventId || !parsed.ticketCode) {
      return jsonResponse({ error: 'eventId and ticketCode or qrPayload are required' }, 400, cors);
    }

    const { data, error } = await supabase.rpc('verify_and_checkin_ticket', {
      p_event_id: body.eventId.trim(),
      p_ticket_code: parsed.ticketCode,
      p_token_hash: parsed.tokenPayload,
    });

    if (error) {
      return jsonResponse({ error: error.message }, 403, cors);
    }

    return jsonResponse({ checkin: data }, 200, cors);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Check-in verification failed' },
      500,
      cors,
    );
  }
});
