import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  dispatchNewsletterCampaignEmail,
  isEmailIntegrationConfigured,
} from '../_shared/email.ts';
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

    const serviceClient = createServiceSupabaseClient();
    const { data: roleRows } = await serviceClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);
    const isAdmin = (roleRows ?? []).some((r) => String(r.role) === 'admin');
    if (!isAdmin) {
      return jsonResponse(
        { error: 'Only verified administrators may send newsletter campaigns.' },
        403,
        cors,
      );
    }

    const body = (await req.json()) as {
      campaignId?: string;
      siteBaseUrl?: string;
      testEmail?: string;
    };
    const campaignId = body.campaignId?.trim();
    if (!campaignId) {
      return jsonResponse({ error: 'campaignId is required.' }, 400, cors);
    }

    const { data: campaign, error: campErr } = await serviceClient
      .from('newsletter_campaigns')
      .select('*')
      .eq('id', campaignId)
      .single();

    if (campErr || !campaign) {
      return jsonResponse({ error: 'Newsletter campaign not found.' }, 404, cors);
    }

    if (!isEmailIntegrationConfigured()) {
      const msg =
        'Email delivery requires EMAIL_SERVICE_API_KEY in Supabase Edge Function Secrets. Campaign remains saved as draft and was NOT marked as sent.';
      await serviceClient
        .from('newsletter_campaigns')
        .update({ last_error: msg })
        .eq('id', campaignId);
      return jsonResponse(
        {
          delivered: false,
          emailConfigured: false,
          sentCount: 0,
          failedCount: 0,
          eligibleCount: 0,
          message: msg,
        },
        200,
        cors,
      );
    }

    const baseUrl = buildSafeSiteBaseUrl(body.siteBaseUrl);
    const secret = getUnsubscribeSecretFromEnv();
    const targetLang =
      campaign.target_language === 'en' || campaign.target_language === 'sw'
        ? (campaign.target_language as 'en' | 'sw')
        : 'all';

    // Optional single-address test dispatch (does not mark campaign as sent)
    if (body.testEmail?.trim()) {
      const testAddress = body.testEmail.trim().toLowerCase();
      const previewLang: 'en' | 'sw' = targetLang === 'sw' ? 'sw' : 'en';
      const token = await createUnsubscribeToken(testAddress, previewLang, secret);
      const res = await dispatchNewsletterCampaignEmail({
        language: previewLang,
        recipientEmail: testAddress,
        subject:
          previewLang === 'sw'
            ? String(campaign.subject_sw || campaign.subject_en)
            : String(campaign.subject_en || campaign.subject_sw),
        body:
          previewLang === 'sw'
            ? String(campaign.body_sw || campaign.body_en)
            : String(campaign.body_en || campaign.body_sw),
        unsubscribeUrl: buildUnsubscribeUrl(baseUrl, previewLang, token),
        privacyUrl: `${baseUrl}/${previewLang}/legal/privacy`,
      });
      return jsonResponse(
        {
          delivered: res.delivered,
          emailConfigured: res.emailConfigured,
          testSend: true,
          sentCount: res.delivered ? 1 : 0,
          failedCount: res.delivered ? 0 : 1,
          message: res.message,
        },
        200,
        cors,
      );
    }

    let subQuery = serviceClient
      .from('newsletter_subscribers')
      .select('id, email, preferred_language')
      .eq('status', 'active')
      .eq('consent_given', true);

    if (targetLang !== 'all') {
      subQuery = subQuery.eq('preferred_language', targetLang);
    }

    const { data: subscribers, error: subErr } = await subQuery;
    if (subErr) {
      return jsonResponse({ error: subErr.message }, 400, cors);
    }

    const list = subscribers ?? [];
    if (list.length === 0) {
      const msg = 'No active consented subscribers match this campaign audience segment.';
      await serviceClient
        .from('newsletter_campaigns')
        .update({ recipient_count: 0, last_error: msg })
        .eq('id', campaignId);
      return jsonResponse(
        {
          delivered: false,
          emailConfigured: true,
          sentCount: 0,
          failedCount: 0,
          eligibleCount: 0,
          message: msg,
        },
        200,
        cors,
      );
    }

    let sentCount = 0;
    let failedCount = 0;
    const providerMessageIds: string[] = [];
    const failureMessages: string[] = [];

    for (const sub of list) {
      const lang: 'en' | 'sw' = sub.preferred_language === 'sw' ? 'sw' : 'en';
      const subject =
        lang === 'sw'
          ? String(campaign.subject_sw || campaign.subject_en)
          : String(campaign.subject_en || campaign.subject_sw);
      const textBody =
        lang === 'sw'
          ? String(campaign.body_sw || campaign.body_en)
          : String(campaign.body_en || campaign.body_sw);

      const token = await createUnsubscribeToken(String(sub.email), lang, secret);
      const res = await dispatchNewsletterCampaignEmail({
        language: lang,
        recipientEmail: String(sub.email),
        subject,
        body: textBody,
        unsubscribeUrl: buildUnsubscribeUrl(baseUrl, lang, token),
        privacyUrl: `${baseUrl}/${lang}/legal/privacy`,
      });

      if (res.delivered) {
        sentCount += 1;
        if (res.providerMessageId) {
          providerMessageIds.push(res.providerMessageId);
        }
      } else {
        failedCount += 1;
        failureMessages.push(res.message);
      }
    }

    const anyConfirmed = sentCount > 0;
    const nextStatus = anyConfirmed ? 'sent' : 'failed';
    const lastError =
      failureMessages.length > 0 ? failureMessages.slice(0, 3).join(' | ').slice(0, 400) : null;

    await serviceClient
      .from('newsletter_campaigns')
      .update({
        status: nextStatus,
        sent_at: anyConfirmed ? new Date().toISOString() : null,
        sent_by: user.id,
        recipient_count: list.length,
        sent_count: sentCount,
        failed_count: failedCount,
        provider_message_ids: providerMessageIds,
        last_error: lastError,
      })
      .eq('id', campaignId);

    await serviceClient.from('activity_logs').insert({
      actor_id: user.id,
      action: anyConfirmed ? 'newsletter_campaign_sent' : 'newsletter_campaign_failed',
      entity_type: 'newsletter_campaigns',
      entity_id: campaignId,
      metadata: {
        eligible_count: list.length,
        sent_count: sentCount,
        failed_count: failedCount,
      },
    });

    return jsonResponse(
      {
        delivered: anyConfirmed,
        emailConfigured: true,
        eligibleCount: list.length,
        sentCount,
        failedCount,
        status: nextStatus,
        message: anyConfirmed
          ? `Provider confirmed delivery to ${sentCount} of ${list.length} active subscribers.`
          : lastError || 'Email provider failed to confirm any campaign deliveries.',
      },
      200,
      cors,
    );
  } catch (err) {
    return jsonResponse(
      {
        delivered: false,
        error: err instanceof Error ? err.message : 'Unable to dispatch campaign.',
      },
      500,
      cors,
    );
  }
});
