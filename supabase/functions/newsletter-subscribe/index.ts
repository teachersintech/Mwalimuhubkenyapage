import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { dispatchNewsletterConfirmationEmail } from '../_shared/email.ts';
import {
  createServiceSupabaseClient,
  createUserSupabaseClient,
} from '../_shared/supabase.ts';
import {
  buildSafeSiteBaseUrl,
  buildUnsubscribeUrl,
  createUnsubscribeToken,
  getUnsubscribeSecretFromEnv,
} from '../_shared/unsubscribe.ts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req.headers.get('origin'));
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, cors);
  }

  try {
    const body = (await req.json()) as {
      email?: string;
      preferredLanguage?: string;
      consentGiven?: boolean;
      consentSource?: string;
      siteBaseUrl?: string;
    };

    const email = (body.email ?? '').trim().toLowerCase().slice(0, 254);
    const preferredLanguage: 'en' | 'sw' = body.preferredLanguage === 'sw' ? 'sw' : 'en';
    const consentGiven = body.consentGiven === true;
    const consentSource = (body.consentSource ?? 'website-form').trim().slice(0, 64) || 'website-form';

    if (!consentGiven || !EMAIL_RE.test(email)) {
      return jsonResponse(
        { error: 'A valid email address and explicit subscription consent are required.' },
        400,
        cors,
      );
    }

    const serviceClient = createServiceSupabaseClient();

    // Optionally link authenticated user_id only when verified email matches
    let verifiedUserId: string | null = null;
    const authHeader = req.headers.get('Authorization');
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const userClient = createUserSupabaseClient(authHeader);
        const { data } = await userClient.auth.getUser();
        if (data.user?.id && data.user.email?.toLowerCase() === email) {
          verifiedUserId = data.user.id;
        }
      } catch {
        verifiedUserId = null;
      }
    }

    const nowIso = new Date().toISOString();
    const { data: subscriber, error: upsertErr } = await serviceClient
      .from('newsletter_subscribers')
      .upsert(
        {
          email,
          preferred_language: preferredLanguage,
          consent_given: true,
          consent_timestamp: nowIso,
          consent_source: consentSource,
          status: 'active',
          unsubscribed_at: null,
          ...(verifiedUserId ? { user_id: verifiedUserId } : {}),
        },
        { onConflict: 'email' },
      )
      .select('id, email, preferred_language, status')
      .single();

    if (upsertErr || !subscriber) {
      return jsonResponse(
        { error: upsertErr?.message || 'Unable to save newsletter subscription.' },
        400,
        cors,
      );
    }

    if (verifiedUserId) {
      await serviceClient
        .from('profiles')
        .update({ newsletter_subscribed: true, preferred_language: preferredLanguage })
        .eq('id', verifiedUserId);
    }

    const baseUrl = buildSafeSiteBaseUrl(body.siteBaseUrl);
    const token = await createUnsubscribeToken(
      email,
      preferredLanguage,
      getUnsubscribeSecretFromEnv(),
    );
    const unsubscribeUrl = buildUnsubscribeUrl(baseUrl, preferredLanguage, token);
    const privacyUrl = `${baseUrl}/${preferredLanguage}/legal/privacy`;

    const emailResult = await dispatchNewsletterConfirmationEmail({
      language: preferredLanguage,
      recipientEmail: email,
      unsubscribeUrl,
      privacyUrl,
    });

    await serviceClient
      .from('newsletter_subscribers')
      .update(
        emailResult.delivered
          ? { confirmation_sent_at: new Date().toISOString(), last_email_error: null }
          : { last_email_error: emailResult.message },
      )
      .eq('id', subscriber.id);

    await serviceClient.from('activity_logs').insert({
      actor_id: verifiedUserId,
      action: 'newsletter_subscribed',
      entity_type: 'newsletter_subscribers',
      entity_id: String(subscriber.id),
      metadata: {
        preferred_language: preferredLanguage,
        consent_source: consentSource,
        confirmation_email_delivered: emailResult.delivered,
      },
    });

    return jsonResponse(
      {
        subscribed: true,
        preferredLanguage,
        emailDelivered: emailResult.delivered,
        emailConfigured: emailResult.emailConfigured,
        providerMessageId: emailResult.providerMessageId ?? null,
        message: emailResult.message,
      },
      200,
      cors,
    );
  } catch (err) {
    return jsonResponse(
      {
        subscribed: false,
        emailDelivered: false,
        error: err instanceof Error ? err.message : 'Unable to process newsletter subscription.',
      },
      500,
      cors,
    );
  }
});
