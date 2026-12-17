export type EmailLanguage = 'en' | 'sw';

export type EmailTemplateType =
  | 'account_verification'
  | 'password_recovery'
  | 'event_registration'
  | 'payment_confirmation'
  | 'digital_ticket_delivery'
  | 'event_update'
  | 'newsletter_confirmation'
  | 'newsletter_campaign';

export interface RenderedEmailTemplate {
  type: EmailTemplateType;
  language: EmailLanguage;
  subject: string;
  html: string;
  text: string;
}

export function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function sanitizeHttpUrl(raw?: string | null): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

interface LayoutShellInput {
  language: EmailLanguage;
  headerTitle: string;
  headerSubtitle?: string;
  bodyHtml: string;
  bodyText: string;
  privacyUrl?: string | null;
  unsubscribeUrl?: string | null;
  preferencesUrl?: string | null;
  isMarketingOrUpdate?: boolean;
}

function renderEmailShell(input: LayoutShellInput): { html: string; text: string } {
  const isSw = input.language === 'sw';
  const safePrivacy = sanitizeHttpUrl(input.privacyUrl) ?? 'https://mwalimuhub.org/en/legal/privacy';
  const safeUnsubscribe = sanitizeHttpUrl(input.unsubscribeUrl);
  const safePrefs = sanitizeHttpUrl(input.preferencesUrl);

  const footerNoticeHtml = input.isMarketingOrUpdate
    ? isSw
      ? 'Umepokea barua pepe hii kwa sababu ulikubali kupokea taarifa au ulisajiliwa katika Mwalimu Hub Kenya.'
      : 'You received this communication because you opted in to updates or registered with Mwalimu Hub Kenya.'
    : isSw
      ? 'Hii ni arifa muhimu ya huduma kuhusu akaunti au usajili wako wa Mwalimu Hub Kenya.'
      : 'This is a service notification regarding your Mwalimu Hub Kenya account or event booking.';

  const linksHtml: string[] = [
    `<a href="${escapeHtml(safePrivacy)}" style="color:#2563EB;text-decoration:underline;">${
      isSw ? 'Sera ya Faragha' : 'Privacy Policy'
    }</a>`,
  ];

  if (safePrefs) {
    linksHtml.push(
      `<a href="${escapeHtml(safePrefs)}" style="color:#2563EB;text-decoration:underline;">${
        isSw ? 'Dhibiti Mapendeleo' : 'Manage Preferences'
      }</a>`,
    );
  }
  if (safeUnsubscribe) {
    linksHtml.push(
      `<a href="${escapeHtml(safeUnsubscribe)}" style="color:#B91C1C;text-decoration:underline;font-weight:600;">${
        isSw ? 'Jiondoe kwenye Jarida' : 'Unsubscribe'
      }</a>`,
    );
  }

  const html = `<!doctype html>
<html lang="${isSw ? 'sw' : 'en'}">
  <body style="margin:0;padding:24px 12px;background:#F4F7FB;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#172033;line-height:1.55;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;">
      <div style="background:#102B55;color:#ffffff;padding:22px 24px;">
        <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#93C5FD;">Mwalimu Hub Kenya</p>
        <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;font-weight:700;">${escapeHtml(input.headerTitle)}</h1>
        ${
          input.headerSubtitle
            ? `<p style="margin:6px 0 0;font-size:13px;color:#CBD5E1;">${escapeHtml(input.headerSubtitle)}</p>`
            : ''
        }
      </div>
      <div style="padding:24px;font-size:14px;color:#172033;">
        ${input.bodyHtml}
      </div>
      <div style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:16px 24px;font-size:12px;color:#475569;">
        <p style="margin:0 0 8px;">${escapeHtml(footerNoticeHtml)}</p>
        <p style="margin:0;display:flex;gap:14px;flex-wrap:wrap;">${linksHtml.join(' &nbsp;·&nbsp; ')}</p>
        <p style="margin:10px 0 0;font-size:11px;color:#64748B;">Mwalimu Hub Kenya · Nairobi, Kenya</p>
      </div>
    </div>
  </body>
</html>`;

  const textLinks = [
    `${isSw ? 'Sera ya Faragha' : 'Privacy Policy'}: ${safePrivacy}`,
    ...(safePrefs ? [`${isSw ? 'Dhibiti Mapendeleo' : 'Manage Preferences'}: ${safePrefs}`] : []),
    ...(safeUnsubscribe ? [`${isSw ? 'Jiondoe' : 'Unsubscribe'}: ${safeUnsubscribe}`] : []),
  ];

  const text = `${input.headerTitle}\n\n${input.bodyText}\n\n---\n${
    isSw ? 'Imetumwa na Mwalimu Hub Kenya' : 'Sent by Mwalimu Hub Kenya'
  }\n${textLinks.join('\n')}`;

  return { html, text };
}

export interface AccountVerificationTemplateInput {
  language: EmailLanguage;
  recipientName: string;
  verificationUrl: string;
  privacyUrl?: string;
}

export function renderAccountVerificationEmail(
  input: AccountVerificationTemplateInput,
): RenderedEmailTemplate {
  const isSw = input.language === 'sw';
  const safeUrl = sanitizeHttpUrl(input.verificationUrl) ?? '#';
  const subject = isSw
    ? 'Thibitisha Akaunti Yako ya Mwalimu Hub Kenya'
    : 'Verify Your Mwalimu Hub Kenya Account';

  const bodyHtml = `
    <p style="margin:0 0 12px;">${isSw ? 'Habari' : 'Hello'} ${escapeHtml(input.recipientName)},</p>
    <p style="margin:0 0 16px;">${
      isSw
        ? 'Asante kwa kujiunga na Mwalimu Hub Kenya. Tafadhali thibitisha anwani yako ya barua pepe ili kulinda akaunti yako na kufikia dashibodi ya mwanachama.'
        : 'Thank you for joining Mwalimu Hub Kenya. Please verify your email address to secure your account and unlock member dashboard access.'
    }</p>
    <p style="margin:20px 0;">
      <a href="${escapeHtml(safeUrl)}" style="display:inline-block;background:#2563EB;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">
        ${isSw ? 'Thibitisha Barua Pepe Yangu' : 'Verify Email Address'}
      </a>
    </p>
    <p style="margin:0;font-size:12px;color:#64748B;">${
      isSw
        ? 'Ikiwa hukuomba usajili huu, unaweza kupuuza ujumbe huu kwa usalama.'
        : 'If you did not create this account, you may safely ignore this email.'
    }</p>`;

  const bodyText = `${isSw ? 'Habari' : 'Hello'} ${input.recipientName},\n\n${
    isSw
      ? 'Tafadhali thibitisha barua pepe yako kupitia kiungo hiki:'
      : 'Please verify your email address using this link:'
  }\n${safeUrl}`;

  const shell = renderEmailShell({
    language: input.language,
    headerTitle: isSw ? 'Uthibitisho wa Akaunti' : 'Account Verification',
    bodyHtml,
    bodyText,
    privacyUrl: input.privacyUrl,
  });

  return { type: 'account_verification', language: input.language, subject, ...shell };
}

export interface PasswordRecoveryTemplateInput {
  language: EmailLanguage;
  recipientName: string;
  resetUrl: string;
  privacyUrl?: string;
}

export function renderPasswordRecoveryEmail(
  input: PasswordRecoveryTemplateInput,
): RenderedEmailTemplate {
  const isSw = input.language === 'sw';
  const safeUrl = sanitizeHttpUrl(input.resetUrl) ?? '#';
  const subject = isSw
    ? 'Weka Upya Nenosiri Lako la Mwalimu Hub Kenya'
    : 'Reset Your Mwalimu Hub Kenya Password';

  const bodyHtml = `
    <p style="margin:0 0 12px;">${isSw ? 'Habari' : 'Hello'} ${escapeHtml(input.recipientName)},</p>
    <p style="margin:0 0 16px;">${
      isSw
        ? 'Tumepokea ombi la kubadilisha nenosiri la akaunti yako ya Mwalimu Hub Kenya. Tumia kitufe kilicho hapa chini kuchagua nenosiri jipya.'
        : 'We received a request to reset the password for your Mwalimu Hub Kenya account. Use the button below to choose a new password.'
    }</p>
    <p style="margin:20px 0;">
      <a href="${escapeHtml(safeUrl)}" style="display:inline-block;background:#102B55;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">
        ${isSw ? 'Weka Nenosiri Jipya' : 'Reset Password'}
      </a>
    </p>
    <p style="margin:0;font-size:12px;color:#64748B;">${
      isSw
        ? 'Kiungo hiki kitaisha muda wake kiotomatiki kwa usalama wako. Ikiwa hukuomba mabadiliko haya, puuza barua pepe hii.'
        : 'This recovery link expires automatically for your security. If you did not request a password reset, no action is needed.'
    }</p>`;

  const bodyText = `${isSw ? 'Habari' : 'Hello'} ${input.recipientName},\n\n${
    isSw ? 'Tumia kiungo hiki kuweka nenosiri jipya:' : 'Use this link to set a new password:'
  }\n${safeUrl}`;

  const shell = renderEmailShell({
    language: input.language,
    headerTitle: isSw ? 'Urejeshaji wa Nenosiri' : 'Password Recovery',
    bodyHtml,
    bodyText,
    privacyUrl: input.privacyUrl,
  });

  return { type: 'password_recovery', language: input.language, subject, ...shell };
}

export interface EventRegistrationTemplateInput {
  language: EmailLanguage;
  recipientName: string;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  ticketCategory: string;
  quantity: number;
  totalAmountKes: number;
  registrationStatus: 'confirmed' | 'pending' | string;
  portalUrl?: string;
  privacyUrl?: string;
}

export function renderEventRegistrationEmail(
  input: EventRegistrationTemplateInput,
): RenderedEmailTemplate {
  const isSw = input.language === 'sw';
  const isConfirmed = input.registrationStatus === 'confirmed';
  const safePortal = sanitizeHttpUrl(input.portalUrl);

  const subject = isSw
    ? `Usajili wa Tukio: ${input.eventTitle}`
    : `Event Registration: ${input.eventTitle}`;

  const statusNoteHtml = isConfirmed
    ? isSw
      ? 'Usajili wako umethibitishwa kikamilifu.'
      : 'Your event registration is confirmed.'
    : isSw
      ? `Nafasi yako imehifadhiwa ikisubiri uthibitisho wa malipo ya KES ${input.totalAmountKes.toLocaleString()}. Tiketi za QR zitatolewa mara tu malipo yatakapokamilika.`
      : `Your seat reservation is held pending payment verification of KES ${input.totalAmountKes.toLocaleString()}. Digital QR tickets are issued as soon as payment settles.`;

  const bodyHtml = `
    <p style="margin:0 0 12px;">${isSw ? 'Habari' : 'Hello'} ${escapeHtml(input.recipientName)},</p>
    <p style="margin:0 0 14px;">${escapeHtml(statusNoteHtml)}</p>
    <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:14px 16px;font-size:13px;">
      <p style="margin:0 0 6px;"><strong>${isSw ? 'Tukio:' : 'Event:'}</strong> ${escapeHtml(input.eventTitle)}</p>
      <p style="margin:0 0 6px;"><strong>${isSw ? 'Tarehe:' : 'Date:'}</strong> ${escapeHtml(input.eventDate)}</p>
      <p style="margin:0 0 6px;"><strong>${isSw ? 'Mahali:' : 'Venue:'}</strong> ${escapeHtml(input.eventVenue)}</p>
      <p style="margin:0 0 6px;"><strong>${isSw ? 'Aina ya Tiketi:' : 'Ticket Category:'}</strong> ${escapeHtml(input.ticketCategory)} × ${input.quantity}</p>
      <p style="margin:0;"><strong>${isSw ? 'Jumla:' : 'Total:'}</strong> ${
        input.totalAmountKes <= 0
          ? isSw
            ? 'Bure (KES 0)'
            : 'Free (KES 0)'
          : `KES ${input.totalAmountKes.toLocaleString()}`
      }</p>
    </div>
    ${
      safePortal
        ? `<p style="margin:18px 0 0;"><a href="${escapeHtml(safePortal)}" style="display:inline-block;background:#2563EB;color:#ffffff;padding:11px 18px;border-radius:8px;text-decoration:none;font-weight:700;">${
            isSw ? 'Fungua Dashibodi Yako' : 'Open Member Dashboard'
          }</a></p>`
        : ''
    }`;

  const bodyText = `${isSw ? 'Habari' : 'Hello'} ${input.recipientName},\n\n${statusNoteHtml}\n\n${input.eventTitle}\n${input.eventDate} | ${input.eventVenue}\n${input.ticketCategory} x ${input.quantity}${
    safePortal ? `\n${safePortal}` : ''
  }`;

  const shell = renderEmailShell({
    language: input.language,
    headerTitle: input.eventTitle,
    headerSubtitle: isSw ? 'Uthibitisho wa Usajili wa Tukio' : 'Event Registration Summary',
    bodyHtml,
    bodyText,
    privacyUrl: input.privacyUrl,
    preferencesUrl: safePortal,
  });

  return { type: 'event_registration', language: input.language, subject, ...shell };
}

export interface PaymentConfirmationTemplateInput {
  language: EmailLanguage;
  recipientName: string;
  eventTitle: string;
  provider: 'mpesa' | 'card' | string;
  providerReference: string;
  receiptNumber?: string | null;
  amountKes: number;
  ticketCodes?: string[];
  portalUrl?: string;
  privacyUrl?: string;
}

export function renderPaymentConfirmationEmail(
  input: PaymentConfirmationTemplateInput,
): RenderedEmailTemplate {
  const isSw = input.language === 'sw';
  const safePortal = sanitizeHttpUrl(input.portalUrl);
  const providerLabel = input.provider === 'mpesa' ? 'M-Pesa' : 'Card';

  const subject = isSw
    ? `Risiti ya Malipo (${input.providerReference}): ${input.eventTitle}`
    : `Payment Confirmed (${input.providerReference}): ${input.eventTitle}`;

  const bodyHtml = `
    <p style="margin:0 0 12px;">${isSw ? 'Habari' : 'Hello'} ${escapeHtml(input.recipientName)},</p>
    <p style="margin:0 0 14px;">${
      isSw
        ? 'Malipo yako yamethibitishwa na kukamilika kwa usalama. Tiketi zako za kidijitali sasa zinapatikana kwenye dashibodi yako.'
        : 'Your payment has been verified and settled securely. Your digital tickets are now unlocked in your Member Dashboard.'
    }</p>
    <div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:8px;padding:14px 16px;font-size:13px;color:#065F46;">
      <p style="margin:0 0 6px;"><strong>${isSw ? 'Tukio:' : 'Event:'}</strong> ${escapeHtml(input.eventTitle)}</p>
      <p style="margin:0 0 6px;"><strong>${isSw ? 'Kiasi Kilicholipwa:' : 'Amount Paid:'}</strong> KES ${input.amountKes.toLocaleString()}</p>
      <p style="margin:0 0 6px;"><strong>${isSw ? 'Njia ya Malipo:' : 'Method:'}</strong> ${escapeHtml(providerLabel)}</p>
      <p style="margin:0 0 6px;"><strong>${isSw ? 'Nambari ya Kumbukumbu:' : 'Reference:'}</strong> ${escapeHtml(input.providerReference)}</p>
      ${
        input.receiptNumber
          ? `<p style="margin:0 0 6px;"><strong>${isSw ? 'Risiti:' : 'Gateway Receipt:'}</strong> ${escapeHtml(input.receiptNumber)}</p>`
          : ''
      }
      ${
        input.ticketCodes && input.ticketCodes.length > 0
          ? `<p style="margin:0;"><strong>${isSw ? 'Tiketi:' : 'Tickets Issued:'}</strong> ${escapeHtml(input.ticketCodes.join(', '))}</p>`
          : ''
      }
    </div>
    ${
      safePortal
        ? `<p style="margin:18px 0 0;"><a href="${escapeHtml(safePortal)}" style="display:inline-block;background:#102B55;color:#ffffff;padding:11px 18px;border-radius:8px;text-decoration:none;font-weight:700;">${
            isSw ? 'Pakua Tiketi Zako' : 'View & Download Tickets'
          }</a></p>`
        : ''
    }`;

  const bodyText = `${isSw ? 'Habari' : 'Hello'} ${input.recipientName},\n\n${
    isSw ? 'Malipo yamethibitishwa' : 'Payment confirmed'
  }: KES ${input.amountKes.toLocaleString()} (${providerLabel})\nRef: ${input.providerReference}${
    input.receiptNumber ? `\nReceipt: ${input.receiptNumber}` : ''
  }${safePortal ? `\n${safePortal}` : ''}`;

  const shell = renderEmailShell({
    language: input.language,
    headerTitle: isSw ? 'Uthibitisho wa Malipo' : 'Payment Receipt & Confirmation',
    headerSubtitle: input.eventTitle,
    bodyHtml,
    bodyText,
    privacyUrl: input.privacyUrl,
    preferencesUrl: safePortal,
  });

  return { type: 'payment_confirmation', language: input.language, subject, ...shell };
}

export interface DigitalTicketDeliveryTemplateInput {
  language: EmailLanguage;
  recipientName: string;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  tickets: {
    ticketCode: string;
    ticketCategory: string;
    attendeeName: string;
    qrPayload: string;
  }[];
  portalUrl?: string;
  privacyUrl?: string;
}

export function renderDigitalTicketDeliveryEmail(
  input: DigitalTicketDeliveryTemplateInput,
): RenderedEmailTemplate {
  const isSw = input.language === 'sw';
  const safePortal = sanitizeHttpUrl(input.portalUrl);

  const subject = isSw
    ? `Tiketi Zako za Tukio: ${input.eventTitle}`
    : `Your Mwalimu Hub Kenya Tickets: ${input.eventTitle}`;

  const ticketRowsHtml = input.tickets
    .map(
      (tk) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-weight:700;color:#102B55;">${escapeHtml(tk.ticketCode)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#172033;">${escapeHtml(tk.ticketCategory)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#172033;">${escapeHtml(tk.attendeeName)}</td>
      </tr>`,
    )
    .join('');

  const bodyHtml = `
    <p style="margin:0 0 12px;">${isSw ? 'Habari' : 'Hello'} ${escapeHtml(input.recipientName)},</p>
    <p style="margin:0 0 14px;">${
      isSw
        ? 'Usajili wako umethibitishwa. Hapa chini kuna nambari za tiketi zako za kidijitali:'
        : 'Your event registration is confirmed. Here are your verified digital ticket details:'
    }</p>
    <p style="font-size:13px;color:#475569;margin:0 0 14px;">
      <strong>${isSw ? 'Tarehe:' : 'Date:'}</strong> ${escapeHtml(input.eventDate)}<br/>
      <strong>${isSw ? 'Mahali:' : 'Venue:'}</strong> ${escapeHtml(input.eventVenue)}
    </p>
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <thead>
        <tr style="background:#f8fafc;text-align:left;">
          <th style="padding:8px 12px;border-bottom:2px solid #cbd5e1;">${isSw ? 'Nambari' : 'Ticket ID'}</th>
          <th style="padding:8px 12px;border-bottom:2px solid #cbd5e1;">${isSw ? 'Aina' : 'Category'}</th>
          <th style="padding:8px 12px;border-bottom:2px solid #cbd5e1;">${isSw ? 'Mshiriki' : 'Attendee'}</th>
        </tr>
      </thead>
      <tbody>${ticketRowsHtml}</tbody>
    </table>
    ${
      safePortal
        ? `<p style="margin:20px 0 0;"><a href="${escapeHtml(safePortal)}" style="display:inline-block;background:#2563EB;color:#ffffff;padding:11px 18px;border-radius:8px;text-decoration:none;font-weight:700;">${
            isSw ? 'Pakua Tiketi ya PDF Kwenye Dashibodi' : 'Download PDF Ticket in Member Dashboard'
          }</a></p>`
        : ''
    }`;

  const ticketLinesText = input.tickets
    .map((tk) => `- ${tk.ticketCode} (${tk.ticketCategory}) — ${tk.attendeeName}`)
    .join('\n');
  const bodyText = `${isSw ? 'Habari' : 'Hello'} ${input.recipientName},\n\n${input.eventTitle}\n${input.eventDate} | ${input.eventVenue}\n\n${ticketLinesText}${
    safePortal ? `\n\n${safePortal}` : ''
  }`;

  const shell = renderEmailShell({
    language: input.language,
    headerTitle: input.eventTitle,
    headerSubtitle: isSw ? 'Tiketi ya Kidijitali ya QR' : 'Digital QR Event Pass',
    bodyHtml,
    bodyText,
    privacyUrl: input.privacyUrl,
    preferencesUrl: safePortal,
  });

  return { type: 'digital_ticket_delivery', language: input.language, subject, ...shell };
}

export interface EventUpdateTemplateInput {
  language: EmailLanguage;
  recipientName: string;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  updateHeadline: string;
  updateBody: string;
  eventUrl?: string;
  unsubscribeUrl?: string;
  privacyUrl?: string;
}

export function renderEventUpdateEmail(
  input: EventUpdateTemplateInput,
): RenderedEmailTemplate {
  const isSw = input.language === 'sw';
  const safeEventUrl = sanitizeHttpUrl(input.eventUrl);
  const paragraphsHtml = input.updateBody
    .split(/\n{2,}/)
    .map((para) => `<p style="margin:0 0 12px;">${escapeHtml(para).replaceAll('\n', '<br/>')}</p>`)
    .join('');

  const subject = isSw
    ? `Taarifa ya Tukio (${input.eventTitle}): ${input.updateHeadline}`
    : `Event Update (${input.eventTitle}): ${input.updateHeadline}`;

  const bodyHtml = `
    <p style="margin:0 0 12px;">${isSw ? 'Habari' : 'Hello'} ${escapeHtml(input.recipientName)},</p>
    <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:8px;padding:12px 16px;margin:0 0 16px;">
      <p style="margin:0;font-weight:700;color:#102B55;">${escapeHtml(input.updateHeadline)}</p>
      <p style="margin:4px 0 0;font-size:12px;color:#475569;">${escapeHtml(input.eventDate)} · ${escapeHtml(input.eventVenue)}</p>
    </div>
    ${paragraphsHtml}
    ${
      safeEventUrl
        ? `<p style="margin:18px 0 0;"><a href="${escapeHtml(safeEventUrl)}" style="display:inline-block;background:#2563EB;color:#ffffff;padding:11px 18px;border-radius:8px;text-decoration:none;font-weight:700;">${
            isSw ? 'Tazama Maelezo ya Tukio' : 'View Event Details'
          }</a></p>`
        : ''
    }`;

  const bodyText = `${isSw ? 'Habari' : 'Hello'} ${input.recipientName},\n\n${input.updateHeadline}\n${input.eventTitle} (${input.eventDate} · ${input.eventVenue})\n\n${input.updateBody}${
    safeEventUrl ? `\n\n${safeEventUrl}` : ''
  }`;

  const shell = renderEmailShell({
    language: input.language,
    headerTitle: input.eventTitle,
    headerSubtitle: isSw ? 'Taarifa Rasmi kwa Washiriki' : 'Registered Attendee Update',
    bodyHtml,
    bodyText,
    privacyUrl: input.privacyUrl,
    unsubscribeUrl: input.unsubscribeUrl,
    isMarketingOrUpdate: true,
  });

  return { type: 'event_update', language: input.language, subject, ...shell };
}

export interface NewsletterConfirmationTemplateInput {
  language: EmailLanguage;
  recipientEmail: string;
  unsubscribeUrl: string;
  privacyUrl?: string;
}

export function renderNewsletterConfirmationEmail(
  input: NewsletterConfirmationTemplateInput,
): RenderedEmailTemplate {
  const isSw = input.language === 'sw';
  const safeUnsub = sanitizeHttpUrl(input.unsubscribeUrl) ?? '#';

  const subject = isSw
    ? 'Karibu kwenye Jarida la Mwalimu Hub Kenya'
    : 'Welcome to the Mwalimu Hub Kenya Newsletter';

  const bodyHtml = `
    <p style="margin:0 0 12px;">${isSw ? 'Habari Mwelimishaji,' : 'Hello Educator,'}</p>
    <p style="margin:0 0 14px;">${
      isSw
        ? `Asante kwa kujiandikisha kupokea taarifa za Mwalimu Hub Kenya kwa anwani ya ${escapeHtml(input.recipientEmail)}. Utapokea habari kuhusu mafunzo ya walimu, makongamano yajayo, fursa za maombi, na rasilimali za kielimu kwa lugha uliyochagua.`
        : `Thank you for subscribing to Mwalimu Hub Kenya updates using ${escapeHtml(input.recipientEmail)}. You will receive curated updates on educator development programmes, upcoming events, calls for applications, and classroom resources.`
    }</p>
    <p style="margin:0 0 14px;font-size:13px;color:#475569;">${
      isSw
        ? 'Unaweza kubadilisha lugha yako au kujiondoa wakati wowote kwa kubofya kiungo cha kujiondoa kilicho hapa chini.'
        : 'You remain in full control of your subscription and may unsubscribe at any time using the link below.'
    }</p>
    <p style="margin:18px 0 0;">
      <a href="${escapeHtml(safeUnsub)}" style="display:inline-block;background:#F8FAFC;color:#102B55;border:1px solid #CBD5E1;padding:9px 16px;border-radius:8px;text-decoration:none;font-weight:600;font-size:13px;">
        ${isSw ? 'Jiondoe Wakati Wowote' : 'Unsubscribe Instantly'}
      </a>
    </p>`;

  const bodyText = `${isSw ? 'Habari Mwelimishaji,' : 'Hello Educator,'}\n\n${
    isSw
      ? 'Umethibitisha usajili wako wa jarida la Mwalimu Hub Kenya.'
      : 'Your Mwalimu Hub Kenya newsletter subscription is confirmed.'
  }\n${isSw ? 'Jiondoe:' : 'Unsubscribe:'} ${safeUnsub}`;

  const shell = renderEmailShell({
    language: input.language,
    headerTitle: isSw ? 'Uthibitisho wa Usajili wa Jarida' : 'Newsletter Subscription Confirmed',
    bodyHtml,
    bodyText,
    privacyUrl: input.privacyUrl,
    unsubscribeUrl: safeUnsub,
    isMarketingOrUpdate: true,
  });

  return { type: 'newsletter_confirmation', language: input.language, subject, ...shell };
}

export interface NewsletterCampaignTemplateInput {
  language: EmailLanguage;
  subject: string;
  body: string;
  unsubscribeUrl: string;
  privacyUrl?: string;
}

export function renderNewsletterCampaignEmail(
  input: NewsletterCampaignTemplateInput,
): RenderedEmailTemplate {
  const isSw = input.language === 'sw';
  const paragraphsHtml = input.body
    .split(/\n{2,}/)
    .map((para) => `<p style="margin:0 0 14px;">${escapeHtml(para).replaceAll('\n', '<br/>')}</p>`)
    .join('');

  const shell = renderEmailShell({
    language: input.language,
    headerTitle: input.subject,
    headerSubtitle: isSw ? 'Jarida la Mwalimu Hub Kenya' : 'Mwalimu Hub Kenya Dispatch',
    bodyHtml: paragraphsHtml,
    bodyText: input.body,
    privacyUrl: input.privacyUrl,
    unsubscribeUrl: input.unsubscribeUrl,
    isMarketingOrUpdate: true,
  });

  return {
    type: 'newsletter_campaign',
    language: input.language,
    subject: input.subject,
    ...shell,
  };
}
