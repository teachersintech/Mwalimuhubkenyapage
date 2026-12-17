import {
  renderAccountVerificationEmail,
  renderDigitalTicketDeliveryEmail,
  renderEventRegistrationEmail,
  renderEventUpdateEmail,
  renderNewsletterCampaignEmail,
  renderNewsletterConfirmationEmail,
  renderPasswordRecoveryEmail,
  renderPaymentConfirmationEmail,
  type AccountVerificationTemplateInput,
  type DigitalTicketDeliveryTemplateInput,
  type EventRegistrationTemplateInput,
  type EventUpdateTemplateInput,
  type NewsletterCampaignTemplateInput,
  type NewsletterConfirmationTemplateInput,
  type PasswordRecoveryTemplateInput,
  type PaymentConfirmationTemplateInput,
} from './email_templates.ts';

export interface EmailDeliveryResult {
  delivered: boolean;
  emailConfigured: boolean;
  providerMessageId?: string;
  message: string;
}

export interface TicketEmailPayload {
  recipientEmail: string;
  recipientName: string;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  preferredLanguage: 'en' | 'sw';
  tickets: {
    ticketCode: string;
    ticketCategory: string;
    attendeeName: string;
    qrPayload: string;
  }[];
  portalUrl?: string;
  privacyUrl?: string;
}

export function isEmailIntegrationConfigured(): boolean {
  return Boolean(Deno.env.get('EMAIL_SERVICE_API_KEY')?.trim());
}

export async function sendEmailViaProvider(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  unsubscribeUrl?: string;
}): Promise<EmailDeliveryResult> {
  const apiKey = Deno.env.get('EMAIL_SERVICE_API_KEY')?.trim();
  if (!apiKey) {
    return {
      delivered: false,
      emailConfigured: false,
      message:
        'Email delivery requires EMAIL_SERVICE_API_KEY in Supabase Edge Function Secrets; no email was dispatched.',
    };
  }

  const fromAddress =
    Deno.env.get('EMAIL_FROM_ADDRESS')?.trim() || 'Mwalimu Hub Kenya <info@mwalimuhub.org>';
  const endpoint =
    Deno.env.get('EMAIL_PROVIDER_URL')?.trim() || 'https://api.resend.com/emails';

  const headers: Record<string, string> = {};
  if (input.unsubscribeUrl) {
    headers['List-Unsubscribe'] = `<${input.unsubscribeUrl}>`;
    headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
        ...(Object.keys(headers).length > 0 ? { headers } : {}),
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText);
      return {
        delivered: false,
        emailConfigured: true,
        message: `Email provider returned ${response.status}: ${errText.slice(0, 180)}`,
      };
    }

    const resData = (await response.json().catch(() => ({}))) as { id?: string };
    return {
      delivered: true,
      emailConfigured: true,
      providerMessageId: resData.id,
      message: `Email confirmed by provider for ${input.to}.`,
    };
  } catch (err) {
    return {
      delivered: false,
      emailConfigured: true,
      message:
        err instanceof Error ? err.message : 'Unable to reach transactional email provider.',
    };
  }
}

export async function dispatchAccountVerificationEmail(
  payload: AccountVerificationTemplateInput & { recipientEmail: string },
): Promise<EmailDeliveryResult> {
  const rendered = renderAccountVerificationEmail(payload);
  return sendEmailViaProvider({
    to: payload.recipientEmail,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  });
}

export async function dispatchPasswordRecoveryEmail(
  payload: PasswordRecoveryTemplateInput & { recipientEmail: string },
): Promise<EmailDeliveryResult> {
  const rendered = renderPasswordRecoveryEmail(payload);
  return sendEmailViaProvider({
    to: payload.recipientEmail,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  });
}

export async function dispatchEventRegistrationEmail(
  payload: EventRegistrationTemplateInput & { recipientEmail: string },
): Promise<EmailDeliveryResult> {
  const rendered = renderEventRegistrationEmail(payload);
  return sendEmailViaProvider({
    to: payload.recipientEmail,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  });
}

export async function dispatchPaymentConfirmationEmail(
  payload: PaymentConfirmationTemplateInput & { recipientEmail: string },
): Promise<EmailDeliveryResult> {
  const rendered = renderPaymentConfirmationEmail(payload);
  return sendEmailViaProvider({
    to: payload.recipientEmail,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  });
}

export async function dispatchTicketConfirmationEmail(
  payload: TicketEmailPayload,
): Promise<EmailDeliveryResult> {
  const rendered = renderDigitalTicketDeliveryEmail({
    language: payload.preferredLanguage,
    recipientName: payload.recipientName,
    eventTitle: payload.eventTitle,
    eventDate: payload.eventDate,
    eventVenue: payload.eventVenue,
    tickets: payload.tickets,
    portalUrl: payload.portalUrl,
    privacyUrl: payload.privacyUrl,
  });
  return sendEmailViaProvider({
    to: payload.recipientEmail,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  });
}

export async function dispatchEventUpdateEmail(
  payload: EventUpdateTemplateInput & { recipientEmail: string },
): Promise<EmailDeliveryResult> {
  const rendered = renderEventUpdateEmail(payload);
  return sendEmailViaProvider({
    to: payload.recipientEmail,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    unsubscribeUrl: payload.unsubscribeUrl,
  });
}

export async function dispatchNewsletterConfirmationEmail(
  payload: NewsletterConfirmationTemplateInput,
): Promise<EmailDeliveryResult> {
  const rendered = renderNewsletterConfirmationEmail(payload);
  return sendEmailViaProvider({
    to: payload.recipientEmail,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    unsubscribeUrl: payload.unsubscribeUrl,
  });
}

export async function dispatchNewsletterCampaignEmail(
  payload: NewsletterCampaignTemplateInput & { recipientEmail: string },
): Promise<EmailDeliveryResult> {
  const rendered = renderNewsletterCampaignEmail(payload);
  return sendEmailViaProvider({
    to: payload.recipientEmail,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    unsubscribeUrl: payload.unsubscribeUrl,
  });
}
