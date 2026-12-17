import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  dispatchEventUpdateEmail,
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
    const roles = (roleRows ?? []).map((r) => String(r.role));
    if (!roles.includes('admin') && !roles.includes('organiser')) {
      return jsonResponse(
        { error: 'Only authorised administrators or event organisers may send event updates.' },
        403,
        cors,
      );
    }

    const body = (await req.json()) as {
      eventId?: string;
      headlineEn?: string;
      headlineSw?: string;
      bodyEn?: string;
      bodySw?: string;
      siteBaseUrl?: string;
    };

    const eventId = body.eventId?.trim();
    const headlineEn = (body.headlineEn ?? '').trim();
    const headlineSw = (body.headlineSw ?? '').trim() || headlineEn;
    const bodyEn = (body.bodyEn ?? '').trim();
    const bodySw = (body.bodySw ?? '').trim() || bodyEn;

    if (!eventId || !headlineEn || !bodyEn) {
      return jsonResponse(
        { error: 'eventId, headlineEn, and bodyEn are required.' },
        400,
        cors,
      );
    }

    if (!isEmailIntegrationConfigured()) {
      return jsonResponse(
        {
          delivered: false,
          emailConfigured: false,
          sentCount: 0,
          failedCount: 0,
          recipientCount: 0,
          message:
            'Email delivery requires EMAIL_SERVICE_API_KEY in Supabase Edge Function Secrets; no event update emails were dispatched.',
        },
        200,
        cors,
      );
    }

    const { data: eventRow, error: evtErr } = await serviceClient
      .from('events')
      .select('id, slug, title_en, title_sw, start_at, venue_en, venue_sw')
      .eq('id', eventId)
      .single();

    if (evtErr || !eventRow) {
      return jsonResponse({ error: 'Event not found.' }, 404, cors);
    }

    const { data: regs, error: regErr } = await serviceClient
      .from('registrations')
      .select('user_id, profiles:user_id(full_name, email, preferred_language)')
      .eq('event_id', eventId)
      .eq('status', 'confirmed');

    if (regErr) {
      return jsonResponse({ error: regErr.message }, 400, cors);
    }

    const deduped = new Map<
      string,
      { email: string; name: string; lang: 'en' | 'sw' }
    >();
    for (const r of regs ?? []) {
      const prof = (Array.isArray(r.profiles) ? r.profiles[0] : r.profiles) as Record<
        string,
        unknown
      > | null;
      const email = String(prof?.email ?? '').trim().toLowerCase();
      if (!email || !email.includes('@')) continue;
      if (!deduped.has(email)) {
        deduped.set(email, {
          email,
          name: String(prof?.full_name ?? 'Member'),
          lang: prof?.preferred_language === 'sw' ? 'sw' : 'en',
        });
      }
    }

    const recipients = Array.from(deduped.values());
    if (recipients.length === 0) {
      return jsonResponse(
        {
          delivered: false,
          emailConfigured: true,
          sentCount: 0,
          failedCount: 0,
          recipientCount: 0,
          message: 'No confirmed attendee registrations found for this event.',
        },
        200,
        cors,
      );
    }

    const baseUrl = buildSafeSiteBaseUrl(body.siteBaseUrl);
    const secret = getUnsubscribeSecretFromEnv();

    let sentCount = 0;
    let failedCount = 0;

    for (const rec of recipients) {
      const isSw = rec.lang === 'sw';
      const eventTitle = isSw
        ? String(eventRow.title_sw || eventRow.title_en)
        : String(eventRow.title_en || eventRow.title_sw);
      const eventVenue = isSw
        ? String(eventRow.venue_sw || eventRow.venue_en || 'Itatangazwa')
        : String(eventRow.venue_en || eventRow.venue_sw || 'Venue TBA');
      const eventDate = new Date(String(eventRow.start_at)).toLocaleString(
        isSw ? 'sw-KE' : 'en-KE',
        { dateStyle: 'medium', timeStyle: 'short' },
      );

      const token = await createUnsubscribeToken(rec.email, rec.lang, secret);
      const res = await dispatchEventUpdateEmail({
        language: rec.lang,
        recipientEmail: rec.email,
        recipientName: rec.name,
        eventTitle,
        eventDate,
        eventVenue,
        updateHeadline: isSw ? headlineSw : headlineEn,
        updateBody: isSw ? bodySw : bodyEn,
        eventUrl: `${baseUrl}/${rec.lang}/events/${eventRow.slug}`,
        unsubscribeUrl: buildUnsubscribeUrl(baseUrl, rec.lang, token),
        privacyUrl: `${baseUrl}/${rec.lang}/legal/privacy`,
      });

      if (res.delivered) {
        sentCount += 1;
      } else {
        failedCount += 1;
      }
    }

    await serviceClient.from('activity_logs').insert({
      actor_id: user.id,
      action: sentCount > 0 ? 'event_update_dispatched' : 'event_update_failed',
      entity_type: 'events',
      entity_id: eventId,
      metadata: {
        headline_en: headlineEn.slice(0, 120),
        recipient_count: recipients.length,
        sent_count: sentCount,
        failed_count: failedCount,
      },
    });

    return jsonResponse(
      {
        delivered: sentCount > 0,
        emailConfigured: true,
        recipientCount: recipients.length,
        sentCount,
        failedCount,
        message:
          sentCount > 0
            ? `Provider confirmed event update delivery to ${sentCount} of ${recipients.length} confirmed attendees.`
            : 'Email provider failed to confirm event update delivery.',
      },
      200,
      cors,
    );
  } catch (err) {
    return jsonResponse(
      {
        delivered: false,
        error: err instanceof Error ? err.message : 'Unable to send event update.',
      },
      500,
      cors,
    );
  }
});
