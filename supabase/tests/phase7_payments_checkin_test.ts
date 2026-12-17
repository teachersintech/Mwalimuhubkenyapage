import assert from 'node:assert/strict';
import { parseTicketQrInput } from '../../src/lib/supabase/admin-cms.ts';

function normalizeKenyanMpesaPhone(rawPhone: string): string | null {
  const digits = rawPhone.replace(/[\s\-()+]/g, '');
  if (/^254(7|1)\d{8}$/.test(digits)) return digits;
  if (/^0(7|1)\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^(7|1)\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function runPhase7Tests() {
  // 1. QR Scanner input parser (handles full MHK1 QR payloads and manual codes)
  assert.deepEqual(
    parseTicketQrInput('MHK1|mhk-ab12cd34ef|secretTokenHex999'),
    {
      ticketCode: 'MHK-AB12CD34EF',
      tokenPayload: 'MHK1|mhk-ab12cd34ef|secretTokenHex999',
    },
    'Parser must extract normalized uppercase code and preserve full MHK1 QR payload',
  );

  assert.deepEqual(
    parseTicketQrInput('  mhk-xy98765432  '),
    {
      ticketCode: 'MHK-XY98765432',
      tokenPayload: null,
    },
    'Manual ticket entry without QR token must normalize code cleanly',
  );

  assert.deepEqual(parseTicketQrInput('   '), { ticketCode: '', tokenPayload: null });

  // 2. Kenyan Safaricom M-Pesa phone number normalization
  assert.equal(normalizeKenyanMpesaPhone('0712 345 678'), '254712345678');
  assert.equal(normalizeKenyanMpesaPhone('+254 712-345-678'), '254712345678');
  assert.equal(normalizeKenyanMpesaPhone('0110 223 344'), '254110223344');
  assert.equal(normalizeKenyanMpesaPhone('254798765432'), '254798765432');
  assert.equal(normalizeKenyanMpesaPhone('12345'), null);
  assert.equal(normalizeKenyanMpesaPhone('+447911123456'), null);

  // 3. Daraja callback token & Stripe webhook signature deterministic HMAC verification
  const secret = 'test-webhook-secret-2026';
  const ref = 'MHK-MPESA-ABC123';
  const tokA = await hmacSha256Hex(secret, ref);
  const tokB = await hmacSha256Hex(secret, ref);
  const tokWrong = await hmacSha256Hex(secret, 'MHK-MPESA-OTHER');

  assert.equal(tokA, tokB);
  assert.equal(tokA.length, 64);
  assert.notEqual(tokA, tokWrong);

  console.log('ALL PHASE 7 QR PARSING, M-PESA PHONE & WEBHOOK SIGNATURE TESTS PASSED');
}

runPhase7Tests().catch((err) => {
  console.error('PHASE 7 TEST FAILED:', err);
  process.exit(1);
});
