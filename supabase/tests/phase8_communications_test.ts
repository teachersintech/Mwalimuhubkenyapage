import assert from 'node:assert/strict';
import {
  renderAccountVerificationEmail,
  renderDigitalTicketDeliveryEmail,
  renderEventRegistrationEmail,
  renderEventUpdateEmail,
  renderNewsletterCampaignEmail,
  renderNewsletterConfirmationEmail,
  renderPasswordRecoveryEmail,
  renderPaymentConfirmationEmail,
  sanitizeHttpUrl,
} from '../functions/_shared/email_templates.ts';
import {
  buildUnsubscribeUrl,
  createUnsubscribeToken,
  verifyUnsubscribeToken,
} from '../functions/_shared/unsubscribe.ts';

async function runTests() {
  // 1. Cryptographic Unsubscribe Token Signing, Verification & Tamper Rejection
  const secret = 'test-signing-key-mwalimu-hub-2026';
  const token = await createUnsubscribeToken('Educator@School.ac.ke', 'sw', secret, 3600);
  const valid = await verifyUnsubscribeToken(token, secret);
  assert.equal(valid.valid, true, 'Signed unsubscribe token must verify');
  assert.equal(valid.email, 'educator@school.ac.ke', 'Email must normalize to lowercase');
  assert.equal(valid.lang, 'sw', 'Preferred language must preserve sw');

  // Tampered signature rejected
  const [payloadPart, sigPart] = token.split('.');
  const tampered = `${payloadPart}.${sigPart.slice(0, -2)}XX`;
  const invalidSig = await verifyUnsubscribeToken(tampered, secret);
  assert.equal(invalidSig.valid, false, 'Tampered signature must be rejected');

  // Wrong secret rejected
  const wrongSecret = await verifyUnsubscribeToken(token, 'wrong-secret');
  assert.equal(wrongSecret.valid, false, 'Token signed with different key must fail verification');

  // Expired token rejected
  const expired = await verifyUnsubscribeToken(token, secret, Math.floor(Date.now() / 1000) + 999999);
  assert.equal(expired.valid, false, 'Expired unsubscribe token must be rejected');

  // Safe unsubscribe URL builder
  const unsubUrl = buildUnsubscribeUrl('https://mwalimuhub.org/some/path', 'sw', token);
  assert.ok(unsubUrl.startsWith('https://mwalimuhub.org/sw/unsubscribe?token='));

  // 2. URL Sanitization Blocks javascript:/data: Schemes
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeHttpUrl('https://mwalimuhub.org/en/legal/privacy'), 'https://mwalimuhub.org/en/legal/privacy');

  // 3. All 7 Required Bilingual Templates Render Cleanly in English & Kiswahili with XSS Escaping + Privacy/Unsubscribe Controls
  const xssName = '<script>alert("xss")</script> Amina';
  const privacyEn = 'https://mwalimuhub.org/en/legal/privacy';
  const privacySw = 'https://mwalimuhub.org/sw/legal/privacy';

  for (const lang of ['en', 'sw'] as const) {
    const privacyUrl = lang === 'sw' ? privacySw : privacyEn;
    const unsubLink = buildUnsubscribeUrl('https://mwalimuhub.org', lang, token);

    const t1 = renderAccountVerificationEmail({
      language: lang,
      recipientName: xssName,
      verificationUrl: 'https://mwalimuhub.org/verify?code=123',
      privacyUrl,
    });
    assert.equal(t1.type, 'account_verification');
    assert.equal(t1.language, lang);
    assert.ok(!t1.html.includes('<script>'), 'XSS script tag must be escaped in account_verification');
    assert.ok(t1.html.includes(privacyUrl), 'Privacy link must appear in account_verification');

    const t2 = renderPasswordRecoveryEmail({
      language: lang,
      recipientName: xssName,
      resetUrl: 'https://mwalimuhub.org/reset?code=456',
      privacyUrl,
    });
    assert.equal(t2.type, 'password_recovery');
    assert.ok(!t2.html.includes('<script>'));
    assert.ok(t2.html.includes(privacyUrl));

    const t3 = renderEventRegistrationEmail({
      language: lang,
      recipientName: xssName,
      eventTitle: 'Nairobi EdTech Clinic <2026>',
      eventDate: '12 Aug 2026',
      eventVenue: 'KICC Nairobi',
      ticketCategory: 'Standard',
      quantity: 2,
      totalAmountKes: 3000,
      registrationStatus: 'pending',
      portalUrl: `https://mwalimuhub.org/${lang}/dashboard`,
      privacyUrl,
    });
    assert.equal(t3.type, 'event_registration');
    assert.ok(!t3.html.includes('<script>'));
    assert.ok(t3.html.includes('KES 3,000'));
    assert.ok(t3.html.includes(privacyUrl));

    const t4 = renderPaymentConfirmationEmail({
      language: lang,
      recipientName: xssName,
      eventTitle: 'Nairobi EdTech Clinic',
      provider: 'mpesa',
      providerReference: 'MHK-MPESA-99',
      receiptNumber: 'UAK12345',
      amountKes: 3000,
      ticketCodes: ['MHK-TK01'],
      portalUrl: `https://mwalimuhub.org/${lang}/dashboard/tickets`,
      privacyUrl,
    });
    assert.equal(t4.type, 'payment_confirmation');
    assert.ok(t4.html.includes('UAK12345'));
    assert.ok(t4.html.includes('MHK-TK01'));
    assert.ok(t4.html.includes(privacyUrl));

    const t5 = renderDigitalTicketDeliveryEmail({
      language: lang,
      recipientName: xssName,
      eventTitle: 'Nairobi EdTech Clinic',
      eventDate: '12 Aug 2026',
      eventVenue: 'KICC Nairobi',
      tickets: [
        {
          ticketCode: 'MHK-TK01',
          ticketCategory: 'Standard',
          attendeeName: xssName,
          qrPayload: 'MHK1|MHK-TK01|TOKEN123',
        },
      ],
      portalUrl: `https://mwalimuhub.org/${lang}/dashboard/tickets`,
      privacyUrl,
    });
    assert.equal(t5.type, 'digital_ticket_delivery');
    assert.ok(!t5.html.includes('<script>'));
    assert.ok(t5.html.includes('MHK-TK01'));
    assert.ok(t5.html.includes(privacyUrl));

    const t6 = renderEventUpdateEmail({
      language: lang,
      recipientName: xssName,
      eventTitle: 'Nairobi EdTech Clinic',
      eventDate: '12 Aug 2026',
      eventVenue: 'KICC Nairobi',
      updateHeadline: 'Venue Gate Update',
      updateBody: 'Registration opens at 8:00 AM.\n\nBring your digital QR pass.',
      eventUrl: `https://mwalimuhub.org/${lang}/events/nairobi-edtech-clinic`,
      unsubscribeUrl: unsubLink,
      privacyUrl,
    });
    assert.equal(t6.type, 'event_update');
    assert.ok(t6.html.includes('Venue Gate Update'));
    assert.ok(t6.html.includes('/unsubscribe?token='), 'Event update must include unsubscribe control');
    assert.ok(t6.html.includes(privacyUrl));

    const t7 = renderNewsletterConfirmationEmail({
      language: lang,
      recipientEmail: 'teacher@school.ke',
      unsubscribeUrl: unsubLink,
      privacyUrl,
    });
    assert.equal(t7.type, 'newsletter_confirmation');
    assert.ok(t7.html.includes('/unsubscribe?token='), 'Newsletter confirmation must include unsubscribe control');
    assert.ok(t7.html.includes(privacyUrl));

    const camp = renderNewsletterCampaignEmail({
      language: lang,
      subject: lang === 'sw' ? 'Taarifa ya Muhula' : 'Term Dispatch',
      body: 'Paragraph 1\n\nParagraph 2 <img src=x onerror=alert(1)>',
      unsubscribeUrl: unsubLink,
      privacyUrl,
    });
    assert.equal(camp.type, 'newsletter_campaign');
    assert.ok(!camp.html.includes('<img '), 'Campaign HTML tags must be escaped cleanly');
    assert.ok(camp.html.includes('/unsubscribe?token='));
  }

  console.log('PHASE 8 COMMUNICATIONS & BILINGUAL EMAIL TEMPLATE TESTS PASSED');
}

runTests().catch((err) => {
  console.error('PHASE 8 TEST FAILED:', err);
  process.exit(1);
});
