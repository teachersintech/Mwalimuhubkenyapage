import assert from 'node:assert/strict';
import {
  buildTicketPdfBytes,
  buildTicketQrPayload,
  generateTicketQrDataUrl,
} from '../../src/lib/tickets/pdfTicket.ts';
import {
  buildAttendeesCsvContent,
  neutralizeCsvCell,
  type AdminRegistrationRow,
} from '../../src/lib/supabase/admin-cms.ts';
import type { MemberTicketRow } from '../../src/lib/supabase/database.ts';

async function runPhase6TicketingTests() {
  // 1. QR payload encoding & real PNG QR generation
  const payload = buildTicketQrPayload('MHK-AB12CD34EF', 'tok99887766554433221100aabbccdd');
  assert.equal(payload, 'MHK1|MHK-AB12CD34EF|tok99887766554433221100aabbccdd');
  assert.equal(buildTicketQrPayload('MHK-ONLYCODE'), 'MHK-ONLYCODE');

  const qrDataUrl = await generateTicketQrDataUrl('MHK-AB12CD34EF', 'tok99887766554433221100aabbccdd');
  assert.ok(
    qrDataUrl.startsWith('data:image/png;base64,'),
    'QR generator must output a real PNG data URL',
  );

  // 2. Real binary PDF ticket generation with embedded QR pass (English & Kiswahili)
  const sampleTicket: MemberTicketRow = {
    id: 'ticket-1',
    registrationId: 'reg-1',
    eventId: 'evt-1',
    eventSlug: 'nairobi-educators-symposium',
    eventTitleEn: 'Nairobi Educators & EdTech Symposium 2026',
    eventTitleSw: 'Kongamano la Walimu na Teknolojia Nairobi 2026',
    eventStartAt: '2026-08-15T09:00:00Z',
    eventVenueEn: 'KICC Nairobi & Online',
    eventVenueSw: 'KICC Nairobi na Mtandaoni',
    ticketCode: 'MHK-AB12CD34EF',
    qrToken: 'tok99887766554433221100aabbccdd',
    attendeeName: 'Amina Wanjiku',
    ticketCategory: 'Educator Free Pass',
    paymentStatus: 'free',
    checkInStatus: 'unused',
    createdAt: '2026-07-01T10:00:00Z',
  };

  const pdfBytesEn = await buildTicketPdfBytes(sampleTicket, 'en');
  assert.ok(pdfBytesEn.byteLength > 2000, 'Generated English PDF ticket must contain full binary document data');
  const headerEn = new TextDecoder().decode(pdfBytesEn.slice(0, 5));
  assert.equal(headerEn, '%PDF-', 'Generated ticket file must start with valid %PDF- signature');

  const pdfBytesSw = await buildTicketPdfBytes(sampleTicket, 'sw');
  assert.ok(pdfBytesSw.byteLength > 2000, 'Generated Kiswahili PDF ticket must contain full binary document data');
  assert.equal(new TextDecoder().decode(pdfBytesSw.slice(0, 5)), '%PDF-');

  // 3. CSV formula neutralization & attendee export formatting
  assert.equal(neutralizeCsvCell('=CMD|calc'), `"'=CMD|calc"`);
  assert.equal(neutralizeCsvCell('+123456'), `"'+123456"`);
  assert.equal(neutralizeCsvCell('-123456'), `"'-123456"`);
  assert.equal(neutralizeCsvCell('@SUM(A1)'), `"'@SUM(A1)"`);
  assert.equal(neutralizeCsvCell('Normal Name'), `"Normal Name"`);

  const sampleRegistrations: AdminRegistrationRow[] = [
    {
      id: 'reg-1',
      event_id: 'evt-1',
      user_id: 'user-1',
      ticket_type_id: 'tier-1',
      tier_name_en: 'VIP Pass',
      tier_kind: 'vip',
      attendee_name: '=EVIL_FORMULA',
      attendee_email: 'vip@school.ac.ke',
      attendee_phone: '+254712345678',
      quantity: 1,
      total_amount_kes: 3500,
      payment_status: 'paid',
      status: 'confirmed',
      created_at: '2026-07-01T10:00:00Z',
      tickets: [
        {
          id: 't-1',
          ticket_code: 'MHK-VIP9988',
          attendee_name: 'Wanjiru Kamau',
          check_in_status: 'checked-in',
          checked_in_at: '2026-08-15T08:45:00Z',
        },
      ],
    },
  ];

  const csv = buildAttendeesCsvContent(sampleRegistrations);
  assert.ok(csv.includes('Issued Ticket Codes'), 'CSV must include expected column headers');
  assert.ok(csv.includes("'=EVIL_FORMULA"), 'CSV export must sanitize formula prefixes');
  assert.ok(csv.includes('MHK-VIP9988'), 'CSV export must include issued ticket codes');

  console.log('ALL PHASE 6 PDF, QR & CSV ATTENDEE EXPORT TESTS PASSED');
}

runPhase6TicketingTests().catch((err) => {
  console.error('PHASE 6 TICKETING TEST FAILED:', err);
  process.exit(1);
});
