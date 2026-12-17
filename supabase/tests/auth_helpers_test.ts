import assert from 'node:assert/strict';
import {
  detectEmailConfirmationResult,
  formatAuthErrorMessage,
  isAdminRole,
  isCmsOwnerEmail,
  isEventOperatorRole,
  isExclusiveCmsOwner,
  isStaffRole,
  isValidEmailAddress,
  isValidKenyanOrIntlPhone,
  OWNER_CMS_EMAIL,
  resolvePostLoginDestination,
  sanitizeInternalRedirect,
} from '../../src/lib/supabase/auth.ts';
import { parseTicketQrInput } from '../../src/lib/supabase/admin-cms.ts';
import { parseVideoEmbedUrl } from '../../src/components/EventMedia.tsx';
import { normalizeSupabaseUrl } from '../../src/lib/supabase/config.ts';

// 0. Bare Supabase project ref normalizes cleanly to HTTPS project URL
assert.equal(
  normalizeSupabaseUrl('twzvgycrqsydrifzvhtu'),
  'https://twzvgycrqsydrifzvhtu.supabase.co',
);
assert.equal(
  normalizeSupabaseUrl('https://twzvgycrqsydrifzvhtu.supabase.co/'),
  'https://twzvgycrqsydrifzvhtu.supabase.co',
);

// 1. Redirect sanitizer protects against open redirects while preserving safe event return URLs
assert.equal(
  sanitizeInternalRedirect('/en/events/nairobi-symposium?register=1', '/en/dashboard'),
  '/en/events/nairobi-symposium?register=1',
);
assert.equal(
  sanitizeInternalRedirect('/sw/dashboard/tickets', '/sw/dashboard'),
  '/sw/dashboard/tickets',
);
assert.equal(
  sanitizeInternalRedirect('https://evil.example/phish', '/en/dashboard'),
  '/en/dashboard',
);
assert.equal(
  sanitizeInternalRedirect('//evil.example/phish', '/en/dashboard'),
  '/en/dashboard',
);
assert.equal(
  sanitizeInternalRedirect('/\\evil.example', '/en/dashboard'),
  '/en/dashboard',
);
assert.equal(
  sanitizeInternalRedirect('javascript:alert(1)', '/en/dashboard'),
  '/en/dashboard',
);

// 2. Exclusive Owner CMS & Strict Two-State Role helpers enforce owner-only /admin access
assert.equal(isStaffRole(['member']), false);
assert.equal(isStaffRole(['admin']), true);
assert.equal(isEventOperatorRole(['member']), false);
assert.equal(isEventOperatorRole(['admin']), true);
assert.equal(isAdminRole(['member']), false);
assert.equal(isAdminRole(['admin']), true);

assert.equal(isCmsOwnerEmail(OWNER_CMS_EMAIL), true);
assert.equal(isCmsOwnerEmail('HartGlobalFoundation@gmail.com'), true);
assert.equal(isCmsOwnerEmail('hartglobalfountation@gmail.com'), true);
assert.equal(isCmsOwnerEmail('other@mwalimuhub.or.ke'), false);
assert.equal(isExclusiveCmsOwner(OWNER_CMS_EMAIL, ['admin']), true);
assert.equal(isExclusiveCmsOwner(OWNER_CMS_EMAIL, ['member']), false);
assert.equal(isExclusiveCmsOwner('otheradmin@mwalimuhub.or.ke', ['admin']), false);

// Exclusive owner defaults to /admin, while non-owner accounts route to member dashboard
assert.equal(
  resolvePostLoginDestination({ email: OWNER_CMS_EMAIL, roles: ['admin'], rawRedirect: null, locale: 'en' }),
  '/admin',
);
assert.equal(
  resolvePostLoginDestination({ email: OWNER_CMS_EMAIL, roles: ['admin'], rawRedirect: '/en/account', locale: 'en' }),
  '/admin',
);
assert.equal(
  resolvePostLoginDestination({ email: OWNER_CMS_EMAIL, roles: ['admin'], rawRedirect: '/verify-tickets/ev-1', locale: 'en' }),
  '/verify-tickets/ev-1',
);
assert.equal(
  resolvePostLoginDestination({ email: 'other@mwalimuhub.or.ke', roles: ['admin'], rawRedirect: '/admin', locale: 'en' }),
  '/en/dashboard',
);
assert.equal(
  resolvePostLoginDestination({ email: 'teacher@mwalimuhub.or.ke', roles: ['member'], rawRedirect: '/en/dashboard', locale: 'en' }),
  '/en/dashboard',
);
assert.equal(
  resolvePostLoginDestination({ email: 'principal@mwalimuhub.or.ke', roles: ['member'], rawRedirect: '/en/events/symposium?register=1', locale: 'en' }),
  '/en/events/symposium?register=1',
);

// Ordinary members default to /:locale/dashboard and are blocked from /admin even via ?redirect=/admin
assert.equal(
  resolvePostLoginDestination({ email: 'member@school.ke', roles: ['member'], rawRedirect: '/admin', locale: 'en' }),
  '/en/dashboard',
);
assert.equal(
  resolvePostLoginDestination({ email: 'member@school.ke', roles: ['member'], rawRedirect: '/admin/events', locale: 'sw' }),
  '/sw/dashboard',
);
assert.equal(
  resolvePostLoginDestination({ email: 'member@school.ke', roles: ['member'], rawRedirect: '/sw/events/abc?register=1', locale: 'sw' }),
  '/sw/events/abc?register=1',
);
assert.equal(
  resolvePostLoginDestination({ email: 'member@school.ke', roles: ['member'], rawRedirect: 'https://evil.com', locale: 'en' }),
  '/en/dashboard',
);
assert.equal(
  resolvePostLoginDestination({ email: OWNER_CMS_EMAIL, roles: ['admin'], rawRedirect: '//evil.com', locale: 'en' }),
  '/admin',
);

// 2b. Email verification link detection handles Supabase query/hash confirmation parameters
assert.deepEqual(detectEmailConfirmationResult('?verified=1', ''), {
  confirmed: true,
  errorMessage: null,
});
assert.deepEqual(detectEmailConfirmationResult('?code=abc-pkce-code', ''), {
  confirmed: true,
  errorMessage: null,
});
assert.deepEqual(detectEmailConfirmationResult('', '#access_token=tok&type=signup'), {
  confirmed: true,
  errorMessage: null,
});
assert.deepEqual(detectEmailConfirmationResult('?mode=reset-password&code=reset-1', ''), {
  confirmed: false,
  errorMessage: null,
});
assert.deepEqual(detectEmailConfirmationResult('', '#error_description=Link+expired'), {
  confirmed: false,
  errorMessage: 'Link expired',
});

// 2c. Ticket QR parser handles structured MHK1 payloads, bare codes, and verification URLs
assert.deepEqual(parseTicketQrInput('MHK1|MHK-2026-001|sig-xyz'), {
  ticketCode: 'MHK-2026-001',
  tokenPayload: 'MHK1|MHK-2026-001|sig-xyz',
});
assert.deepEqual(parseTicketQrInput('https://mwalimuhub.or.ke/verify-tickets/123?ticket=mhk-2026-009'), {
  ticketCode: 'MHK-2026-009',
  tokenPayload: null,
});

// 2d. Event video URL parser allowlists safe HTTP(S) / relative videos and YouTube/Vimeo embeds
assert.deepEqual(parseVideoEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), {
  kind: 'youtube',
  src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
});
assert.deepEqual(parseVideoEmbedUrl('https://vimeo.com/123456789'), {
  kind: 'vimeo',
  src: 'https://player.vimeo.com/video/123456789',
});
assert.equal(parseVideoEmbedUrl('javascript:alert(1)'), null);
assert.equal(parseVideoEmbedUrl('data:text/html,<script>alert(1)</script>'), null);

// 3. Phone number validation accepts Kenyan & international numbers and rejects malformed text
assert.equal(isValidKenyanOrIntlPhone('+254 712 345 678'), true);
assert.equal(isValidKenyanOrIntlPhone('0712345678'), true);
assert.equal(isValidKenyanOrIntlPhone('+254700112233'), true);
assert.equal(isValidKenyanOrIntlPhone('abc'), false);
assert.equal(isValidKenyanOrIntlPhone('12345'), false);

// 4. Email validation accepts valid educator emails and rejects invalid syntax
assert.equal(isValidEmailAddress('educator@mwalimuhub.or.ke'), true);
assert.equal(isValidEmailAddress('Teacher+2026@gmail.com'), true);
assert.equal(isValidEmailAddress('not-an-email'), false);
assert.equal(isValidEmailAddress('missing@domain'), false);
assert.equal(isValidEmailAddress('spaces in@email.com'), false);

// 5. Localized auth error formatting produces clear English and Kiswahili guidance
assert.match(formatAuthErrorMessage('Email not confirmed', 'en'), /not verified yet/i);
assert.match(formatAuthErrorMessage('Email not confirmed', 'sw'), /haijathibitishwa/i);
assert.match(formatAuthErrorMessage('Invalid login credentials', 'en'), /Invalid email or password/i);
assert.match(formatAuthErrorMessage('User already registered', 'en'), /already exists/i);
assert.match(formatAuthErrorMessage('over_email_send_rate_limit', 'en'), /rate limit/i);

console.log('AUTH HELPER & REDIRECT SANITIZATION TESTS PASSED');
