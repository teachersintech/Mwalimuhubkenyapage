import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  dispatchEventRegistrationEmail,
  dispatchPaymentConfirmationEmail,
  dispatchTicketConfirmationEmail,
  isEmailIntegrationConfigured,
} from './email.ts';
import { buildSafeSiteBaseUrl } from './unsubscribe.ts';

export async function dispatchRegistrationEmailBestEffort(
  serviceClient: SupabaseClient,
  registrationId: string,
  siteBaseUrl?: string,
): Promise<{ delivered: boolean; emailConfigured: boolean }> {
  if (!isEmailIntegrationConfigured() || !registrationId) {
    return { delivered: false, emailConfigured: isEmailIntegrationConfigured() };
  }

  try {
    const { data: reg } = await serviceClient
      .from('registrations')
      .select(
        'id, quantity, total_amount_kes, status, registration_email_sent_at, events(title_en, title_sw, start_at, venue_en, venue_sw), ticket_types(name_en, name_sw), profiles:user_id(full_name, email, preferred_language)',
      )
      .eq('id', registrationId)
      .maybeSingle();

    if (!reg || reg.registration_email_sent_at) {
      return { delivered: Boolean(reg?.registration_email_sent_at), emailConfigured: true };
    }

    const evt = (Array.isArray(reg.events) ? reg.events[0] : reg.events) as Record<
      string,
      unknown
    > | null;
    const tier = (Array.isArray(reg.ticket_types)
      ? reg.ticket_types[0]
      : reg.ticket_types) as Record<string, unknown> | null;
    const prof = (Array.isArray(reg.profiles) ? reg.profiles[0] : reg.profiles) as Record<
      string,
      unknown
    > | null;

    const email = String(prof?.email ?? '').trim();
    if (!email) return { delivered: false, emailConfigured: true };

    const lang: 'en' | 'sw' = prof?.preferred_language === 'sw' ? 'sw' : 'en';
    const baseUrl = buildSafeSiteBaseUrl(siteBaseUrl);

    const res = await dispatchEventRegistrationEmail({
      language: lang,
      recipientEmail: email,
      recipientName: String(prof?.full_name ?? 'Member'),
      eventTitle:
        lang === 'sw'
          ? String(evt?.title_sw || evt?.title_en || 'Tukio la Mwalimu Hub Kenya')
          : String(evt?.title_en || evt?.title_sw || 'Mwalimu Hub Kenya Event'),
      eventDate: evt?.start_at
        ? new Date(String(evt.start_at)).toLocaleString(lang === 'sw' ? 'sw-KE' : 'en-KE', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })
        : 'TBA',
      eventVenue:
        lang === 'sw'
          ? String(evt?.venue_sw || evt?.venue_en || 'Itatangazwa')
          : String(evt?.venue_en || evt?.venue_sw || 'Venue TBA'),
      ticketCategory:
        lang === 'sw'
          ? String(tier?.name_sw || tier?.name_en || 'Tiketi')
          : String(tier?.name_en || tier?.name_sw || 'Pass'),
      quantity: Number(reg.quantity ?? 1),
      totalAmountKes: Number(reg.total_amount_kes ?? 0),
      registrationStatus: String(reg.status ?? 'pending'),
      portalUrl: `${baseUrl}/${lang}/dashboard`,
      privacyUrl: `${baseUrl}/${lang}/legal/privacy`,
    });

    if (res.delivered) {
      await serviceClient
        .from('registrations')
        .update({ registration_email_sent_at: new Date().toISOString() })
        .eq('id', registrationId);
    }

    return { delivered: res.delivered, emailConfigured: true };
  } catch {
    return { delivered: false, emailConfigured: true };
  }
}

export async function dispatchPaymentAndTicketEmailsBestEffort(
  serviceClient: SupabaseClient,
  input: {
    registrationId: string;
    provider: string;
    providerReference: string;
    amountKes: number;
    receiptNumber?: string | null;
    siteBaseUrl?: string;
  },
): Promise<{ paymentDelivered: boolean; ticketDelivered: boolean }> {
  if (!isEmailIntegrationConfigured() || !input.registrationId) {
    return { paymentDelivered: false, ticketDelivered: false };
  }

  let paymentDelivered = false;
  let ticketDelivered = false;

  try {
    const { data: reg } = await serviceClient
      .from('registrations')
      .select(
        'id, payment_email_sent_at, events(title_en, title_sw, start_at, venue_en, venue_sw), profiles:user_id(full_name, email, preferred_language)',
      )
      .eq('id', input.registrationId)
      .maybeSingle();

    if (!reg) return { paymentDelivered: false, ticketDelivered: false };

    const evt = (Array.isArray(reg.events) ? reg.events[0] : reg.events) as Record<
      string,
      unknown
    > | null;
    const prof = (Array.isArray(reg.profiles) ? reg.profiles[0] : reg.profiles) as Record<
      string,
      unknown
    > | null;
    const email = String(prof?.email ?? '').trim();
    if (!email) return { paymentDelivered: false, ticketDelivered: false };

    const lang: 'en' | 'sw' = prof?.preferred_language === 'sw' ? 'sw' : 'en';
    const recipientName = String(prof?.full_name ?? 'Member');
    const eventTitle =
      lang === 'sw'
        ? String(evt?.title_sw || evt?.title_en || 'Tukio la Mwalimu Hub Kenya')
        : String(evt?.title_en || evt?.title_sw || 'Mwalimu Hub Kenya Event');
    const eventVenue =
      lang === 'sw'
        ? String(evt?.venue_sw || evt?.venue_en || 'Itatangazwa')
        : String(evt?.venue_en || evt?.venue_sw || 'Venue TBA');
    const eventDate = evt?.start_at
      ? new Date(String(evt.start_at)).toLocaleString(lang === 'sw' ? 'sw-KE' : 'en-KE', {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      : 'TBA';

    const baseUrl = buildSafeSiteBaseUrl(input.siteBaseUrl);
    const portalUrl = `${baseUrl}/${lang}/dashboard/tickets`;
    const privacyUrl = `${baseUrl}/${lang}/legal/privacy`;

    const { data: tickets } = await serviceClient
      .from('tickets')
      .select('id, ticket_code, qr_token, attendee_name, ticket_category, email_delivered_at')
      .eq('registration_id', input.registrationId);

    const ticketList = (tickets ?? []) as Record<string, unknown>[];
    const ticketCodes = ticketList.map((t) => String(t.ticket_code));

    if (!reg.payment_email_sent_at) {
      const payRes = await dispatchPaymentConfirmationEmail({
        language: lang,
        recipientEmail: email,
        recipientName,
        eventTitle,
        provider: input.provider,
        providerReference: input.providerReference,
        receiptNumber: input.receiptNumber ?? null,
        amountKes: input.amountKes,
        ticketCodes,
        portalUrl,
        privacyUrl,
      });

      if (payRes.delivered) {
        paymentDelivered = true;
        await serviceClient
          .from('registrations')
          .update({ payment_email_sent_at: new Date().toISOString() })
          .eq('id', input.registrationId);
      }
    }

    const undeliveredTickets = ticketList.filter((t) => !t.email_delivered_at);
    if (undeliveredTickets.length > 0) {
      const tkRes = await dispatchTicketConfirmationEmail({
        recipientEmail: email,
        recipientName,
        eventTitle,
        eventDate,
        eventVenue,
        preferredLanguage: lang,
        portalUrl,
        privacyUrl,
        tickets: undeliveredTickets.map((t) => {
          const code = String(t.ticket_code);
          const token = t.qr_token ? String(t.qr_token) : '';
          return {
            ticketCode: code,
            ticketCategory: String(t.ticket_category),
            attendeeName: String(t.attendee_name),
            qrPayload: token ? `MHK1|${code}|${token}` : code,
          };
        }),
      });

      if (tkRes.delivered) {
        ticketDelivered = true;
        await serviceClient
          .from('tickets')
          .update({ email_delivered_at: new Date().toISOString() })
          .eq('registration_id', input.registrationId);
      }
    }
  } catch {
    // Non-blocking best-effort: confirmed settlements never fail due to email provider issues
  }

  return { paymentDelivered, ticketDelivered };
}
