import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createServiceSupabaseClient } from '../_shared/supabase.ts';
import {
  getUnsubscribeSecretFromEnv,
  verifyUnsubscribeToken,
} from '../_shared/unsubscribe.ts';

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req.headers.get('origin'));
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors });
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, cors);
  }

  try {
    let token = '';
    if (req.method === 'GET') {
      token = new URL(req.url).searchParams.get('token')?.trim() ?? '';
    } else {
      const body = (await req.json().catch(() => ({}))) as { token?: string };
      token = body.token?.trim() ?? '';
    }

    if (!token) {
      return jsonResponse({ unsubscribed: false, error: 'Missing unsubscribe token.' }, 400, cors);
    }

    const verified = await verifyUnsubscribeToken(token, getUnsubscribeSecretFromEnv());
    if (!verified.valid || !verified.email) {
      return jsonResponse(
        { unsubscribed: false, error: verified.error || 'Invalid unsubscribe link.' },
        400,
        cors,
      );
    }

    const serviceClient = createServiceSupabaseClient();
    const { data, error } = await serviceClient.rpc('apply_verified_newsletter_unsubscribe', {
      p_email: verified.email,
    });

    if (error) {
      return jsonResponse({ unsubscribed: false, error: error.message }, 400, cors);
    }

    const result = (data ?? {}) as Record<string, unknown>;
    return jsonResponse(
      {
        unsubscribed: true,
        maskedEmail: maskEmail(verified.email),
        preferredLanguage: verified.lang ?? result.preferred_language ?? 'en',
        alreadyUnsubscribed: Boolean(result.already_unsubscribed),
      },
      200,
      cors,
    );
  } catch (err) {
    return jsonResponse(
      {
        unsubscribed: false,
        error: err instanceof Error ? err.message : 'Unable to process unsubscribe request.',
      },
      500,
      cors,
    );
  }
});
