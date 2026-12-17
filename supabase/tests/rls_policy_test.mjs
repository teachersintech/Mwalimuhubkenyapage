import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const ROOT = process.cwd();

function readMigration(filename) {
  return fs.readFileSync(path.join(ROOT, 'supabase', 'migrations', filename), 'utf8');
}

async function expectFails(promise, label) {
  let failed = false;
  try {
    await promise;
  } catch {
    failed = true;
  }
  assert.equal(failed, true, `Expected query/mutation to fail under RLS/guard: ${label}`);
}

async function asRole(db, role, userId, fn) {
  await db.exec('BEGIN');
  try {
    await db.exec(`SET LOCAL ROLE ${role};`);
    if (userId) {
      await db.exec(`SELECT set_config('request.jwt.claim.sub', '${userId}', true);`);
      await db.exec(`SELECT set_config('request.jwt.claim.role', '${role}', true);`);
    } else {
      await db.exec(`SELECT set_config('request.jwt.claim.sub', '', true);`);
      await db.exec(`SELECT set_config('request.jwt.claim.role', '${role}', true);`);
    }
    const result = await fn();
    await db.exec('COMMIT');
    return result;
  } catch (err) {
    await db.exec('ROLLBACK');
    throw err;
  }
}

async function runTests() {
  const db = new PGlite();

  // 1. Bootstrap Supabase-compatible auth, storage, and roles inside real PostgreSQL (PGlite)
  await db.exec(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
    END $$;

    CREATE SCHEMA IF NOT EXISTS auth;
    CREATE SCHEMA IF NOT EXISTS storage;

    CREATE TABLE IF NOT EXISTS auth.users (
      id uuid PRIMARY KEY,
      email text UNIQUE NOT NULL,
      raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE OR REPLACE FUNCTION auth.uid()
    RETURNS uuid
    LANGUAGE sql
    STABLE
    AS $$
      SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$;

    CREATE OR REPLACE FUNCTION auth.role()
    RETURNS text
    LANGUAGE sql
    STABLE
    AS $$
      SELECT COALESCE(NULLIF(current_setting('request.jwt.claim.role', true), ''), 'anon');
    $$;

    CREATE TABLE IF NOT EXISTS storage.buckets (
      id text PRIMARY KEY,
      name text NOT NULL,
      public boolean NOT NULL DEFAULT false,
      file_size_limit bigint,
      allowed_mime_types text[]
    );

    CREATE TABLE IF NOT EXISTS storage.objects (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      bucket_id text NOT NULL REFERENCES storage.buckets(id),
      name text NOT NULL,
      owner uuid,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

    GRANT USAGE ON SCHEMA public, auth, storage TO anon, authenticated, service_role;
  `);

  // 2. Apply all 5 migrations sequentially and verify zero errors
  const migrations = [
    '001_initial_schema.sql',
    '002_schema_refinements_and_indexes.sql',
    '003_auth_roles_and_rls.sql',
    '004_storage_buckets_and_policies.sql',
    '005_ticketing_and_payment_functions.sql',
    '006_cms_admin_bootstrap_and_schedules.sql',
    '007_member_phone_on_signup.sql',
    '008_phase6_ticketing_hardening.sql',
    '009_phase7_payments_reconciliation_and_checkin.sql',
    '010_phase8_communications_and_campaigns.sql',
    '011_schema_repair_and_user_management.sql',
    '012_event_video_owner_cms_and_reset.sql',
  ];

  for (const file of migrations) {
    await db.exec(readMigration(file));
  }

  // Grant table DML permissions mirroring Supabase default schema privileges (enforced by RLS)
  await db.exec(`
    GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;
    GRANT INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
    GRANT INSERT ON public.contact_messages, public.newsletter_subscribers TO anon;
    GRANT SELECT ON storage.buckets, storage.objects TO anon, authenticated;
    GRANT INSERT, UPDATE, DELETE ON storage.objects TO authenticated;
    GRANT ALL ON ALL TABLES IN SCHEMA public, storage TO service_role;
  `);

  // 3. Verify all 22 tables exist with RLS enabled
  const tableRes = await db.query(`
    SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
    ORDER BY c.relname;
  `);

  assert.equal(tableRes.rows.length, 22, 'Expected exactly 22 tables in public schema');
  for (const row of tableRes.rows) {
    assert.equal(row.rls_enabled, true, `RLS must be enabled on public.${row.table_name}`);
  }

  // Verify storage buckets
  const bucketsRes = await db.query(`SELECT id, public FROM storage.buckets ORDER BY id;`);
  assert.deepEqual(
    bucketsRes.rows,
    [
      { id: 'private-documents', public: false },
      { id: 'private-tickets', public: false },
      { id: 'public-media', public: true },
    ],
    'Storage buckets must separate public-media from private-documents and private-tickets',
  );

  // 4. Seed test identities through auth.users (triggers handle_new_user -> profiles + 'member' role)
  const adminId = '11111111-1111-4111-8111-111111111111';
  const editorId = '22222222-2222-4222-8222-222222222222';
  const organiserId = '33333333-3333-4333-8333-333333333333';
  const memberAId = '44444444-4444-4444-8444-444444444444';
  const memberBId = '55555555-5555-4555-8555-555555555555';

  await db.exec(`
    INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
      ('${adminId}', 'hartglobalfoundation@gmail.com', '{"full_name":"Owner Admin","role":"admin"}'),
      ('${editorId}', 'editor@mwalimuhub.org', '{"full_name":"Editor User","role":"admin"}'),
      ('${organiserId}', 'organiser@mwalimuhub.org', '{"full_name":"Organiser User"}'),
      ('${memberAId}', 'membera@school.ac.ke', '{"full_name":"Member A","phone":"+254712345678","preferred_language":"sw","role":"admin"}'),
      ('${memberBId}', 'memberb@school.ac.ke', '{"full_name":"Member B"}');
  `);

  // Verify handle_new_user ignored spoofed 'role':'admin' metadata and assigned ONLY 'member'
  const spoofCheck = await db.query(
    `SELECT role FROM public.user_roles WHERE user_id = '${memberAId}';`,
  );
  assert.deepEqual(
    spoofCheck.rows,
    [{ role: 'member' }],
    'Signup metadata must never grant privileged roles automatically',
  );

  // Non-owner cannot bootstrap as initial admin
  const nonOwnerBootstrap = await asRole(db, 'authenticated', memberAId, () =>
    db.query('SELECT public.bootstrap_initial_owner_admin() AS ok;'),
  );
  assert.equal(nonOwnerBootstrap.rows[0].ok, false, 'Non-owner must be denied initial admin bootstrap');

  // Verified sole owner CAN bootstrap as initial admin before any admin exists
  const ownerBootstrap = await asRole(db, 'authenticated', adminId, () =>
    db.query('SELECT public.bootstrap_initial_owner_admin() AS ok;'),
  );
  assert.equal(ownerBootstrap.rows[0].ok, true, 'Verified sole owner must bootstrap as initial admin');

  // Grant operational roles as bootstrap postgres superuser / admin
  await db.exec(`
    INSERT INTO public.user_roles (user_id, role) VALUES
      ('${editorId}', 'editor'),
      ('${organiserId}', 'organiser');
  `);

  // Non-staff member cannot record CMS activity
  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(`SELECT public.record_cms_activity('hack', 'pages', '1', '{}'::jsonb);`),
    ),
    'Ordinary member calling record_cms_activity',
  );

  // Staff editor can record CMS activity
  await asRole(db, 'authenticated', editorId, () =>
    db.query(`SELECT public.record_cms_activity('article_updated', 'articles', 'draft-news', '{}'::jsonb);`),
  );

  // Seed published vs draft/unverified data and storage objects
  const pubEventId = 'aaaa1111-1111-4111-8111-111111111111';
  const draftEventId = 'aaaa2222-2222-4222-8222-222222222222';
  const freeTierId = 'bbbb1111-1111-4111-8111-111111111111';
  const paidTierId = 'bbbb2222-2222-4222-8222-222222222222';

  // Verify 011 seeded the default 'public' site_settings row automatically
  const seededSettings = await asRole(db, 'anon', null, () =>
    db.query(`SELECT id, organisation_name FROM public.site_settings WHERE id = 'public';`),
  );
  assert.equal(seededSettings.rows.length, 1, 'Migration 011 must seed default public site_settings');
  assert.equal(seededSettings.rows[0].organisation_name, 'Mwalimu Hub Kenya');

  await db.exec(`

    INSERT INTO public.articles (slug, category, title_en, title_sw, excerpt_en, excerpt_sw, body_en, body_sw, status)
    VALUES
      ('published-news', 'news', 'Published News', 'Habari Iliyochapishwa', 'Excerpt', 'Muhtasari', 'Body', 'Mwili', 'published'),
      ('draft-news', 'news', 'Draft News', 'Rasimu ya Habari', 'Excerpt', 'Muhtasari', 'Secret Draft', 'Siri', 'draft');

    INSERT INTO public.partners (name, verified, status)
    VALUES
      ('Verified Partner Org', true, 'published'),
      ('Unverified Draft Partner', false, 'published');

    INSERT INTO public.testimonials (author_name, author_role_en, author_role_sw, quote_en, quote_sw, approved, status)
    VALUES
      ('Teacher One', 'Educator', 'Mwalimu', 'Approved quote', 'Kauli iliyoidhinishwa', true, 'published'),
      ('Teacher Two', 'Educator', 'Mwalimu', 'Unapproved quote', 'Haijaidhinishwa', false, 'published');

    INSERT INTO public.events (id, slug, title_en, title_sw, description_en, description_sw, category, format, start_at, capacity, status)
    VALUES
      ('${pubEventId}', 'nairobi-symposium', 'Nairobi Symposium', 'Kongamano la Nairobi', 'Desc', 'Maelezo', 'Symposium', 'hybrid', now() + interval '10 days', 100, 'published'),
      ('${draftEventId}', 'internal-draft', 'Draft Event', 'Tukio la Rasimu', 'Desc', 'Maelezo', 'Internal', 'virtual', now() + interval '20 days', 50, 'draft');

    INSERT INTO public.ticket_types (id, event_id, name_en, name_sw, tier, price_kes, quantity_total)
    VALUES
      ('${freeTierId}', '${pubEventId}', 'Educator Free Pass', 'Tiketi ya Bure', 'free', 0, 50),
      ('${paidTierId}', '${pubEventId}', 'Standard Pass', 'Tiketi ya Kawaida', 'standard', 1500, 50);

    INSERT INTO storage.objects (bucket_id, name, owner) VALUES
      ('public-media', 'banners/hero.jpg', '${editorId}'),
      ('private-documents', 'board/minutes.pdf', '${adminId}'),
      ('private-tickets', '${memberAId}/ticket-a.pdf', NULL),
      ('private-tickets', '${memberBId}/ticket-b.pdf', NULL);
  `);

  // 5. Role-by-Role RLS Assertions

  // A. Anonymous user ('anon')
  const anonArticles = await asRole(db, 'anon', null, () =>
    db.query('SELECT slug FROM public.articles;'),
  );
  assert.deepEqual(anonArticles.rows, [{ slug: 'published-news' }], 'Anon sees only published articles');

  const anonPartners = await asRole(db, 'anon', null, () =>
    db.query('SELECT name FROM public.partners;'),
  );
  assert.deepEqual(anonPartners.rows, [{ name: 'Verified Partner Org' }], 'Anon sees only verified published partners');

  const anonTestimonials = await asRole(db, 'anon', null, () =>
    db.query('SELECT author_name FROM public.testimonials;'),
  );
  assert.deepEqual(anonTestimonials.rows, [{ author_name: 'Teacher One' }], 'Anon sees only approved testimonials');

  const anonEvents = await asRole(db, 'anon', null, () =>
    db.query('SELECT slug FROM public.events;'),
  );
  assert.deepEqual(anonEvents.rows, [{ slug: 'nairobi-symposium' }], 'Anon sees only published events');

  // Anon can submit valid contact message & newsletter subscription, but cannot read them back
  await asRole(db, 'anon', null, () =>
    db.query(
      `INSERT INTO public.contact_messages (name, email, subject, message) VALUES ('Jane Doe', 'jane@school.ke', 'Partnership Enquiry', 'We would like to collaborate with Mwalimu Hub Kenya.');`,
    ),
  );
  const anonContactRead = await asRole(db, 'anon', null, () =>
    db.query('SELECT id FROM public.contact_messages;'),
  );
  assert.equal(anonContactRead.rows.length, 0, 'Anon must never read contact_messages');

  await asRole(db, 'anon', null, () =>
    db.query(
      `INSERT INTO public.newsletter_subscribers (email, preferred_language, consent_given) VALUES ('sub@school.ke', 'sw', true);`,
    ),
  );
  const anonSubRead = await asRole(db, 'anon', null, () =>
    db.query('SELECT id FROM public.newsletter_subscribers;'),
  );
  assert.equal(anonSubRead.rows.length, 0, 'Anon must never read subscriber emails');

  const anonStorage = await asRole(db, 'anon', null, () =>
    db.query('SELECT bucket_id, name FROM storage.objects ORDER BY name;'),
  );
  assert.deepEqual(
    anonStorage.rows,
    [{ bucket_id: 'public-media', name: 'banners/hero.jpg' }],
    'Anon can read only public-media storage objects',
  );

  // B. Member A ('authenticated')
  // Cannot assign self admin role
  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(`INSERT INTO public.user_roles (user_id, role) VALUES ('${memberAId}', 'admin');`),
    ),
    'Member inserting admin role',
  );
  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(`SELECT public.assign_user_role('${memberAId}', 'admin');`),
    ),
    'Member calling assign_user_role RPC',
  );

  // Can register for free event via secure RPC & gets issued ticket
  const regRes = await asRole(db, 'authenticated', memberAId, () =>
    db.query(
      `SELECT public.create_event_registration('${pubEventId}', '${freeTierId}', 1, 'Member A') AS res;`,
    ),
  );
  const freeReg = regRes.rows[0].res;
  assert.equal(freeReg.status, 'confirmed');
  assert.equal(freeReg.payment_status, 'free');
  assert.equal(freeReg.ticket_codes.length, 1);
  const issuedCode = freeReg.ticket_codes[0];

  // Member A can read own ticket & private ticket file; Member B sees ZERO of Member A's tickets/files
  const memberATickets = await asRole(db, 'authenticated', memberAId, () =>
    db.query('SELECT ticket_code FROM public.tickets;'),
  );
  assert.equal(memberATickets.rows.length, 1, 'Member A sees own issued ticket');

  const memberBTickets = await asRole(db, 'authenticated', memberBId, () =>
    db.query('SELECT ticket_code FROM public.tickets;'),
  );
  assert.equal(memberBTickets.rows.length, 0, 'Member B must NOT see Member A tickets');

  const memberAStorage = await asRole(db, 'authenticated', memberAId, () =>
    db.query(`SELECT name FROM storage.objects WHERE bucket_id = 'private-tickets';`),
  );
  assert.deepEqual(
    memberAStorage.rows,
    [{ name: `${memberAId}/ticket-a.pdf` }],
    'Member A can read only their own private-tickets folder',
  );

  // Member A cannot forge a payment or paid ticket directly
  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(
        `INSERT INTO public.payments (registration_id, user_id, provider, provider_reference, amount_kes, status) VALUES ('${freeReg.registration_id}', '${memberAId}', 'mpesa', 'FAKE-REF', 0, 'confirmed');`,
      ),
    ),
    'Member inserting payment directly',
  );

  // C. Editor ('authenticated' with 'editor' role)
  // Can read & update draft articles, cannot delete articles, cannot read contact messages or assign roles
  const editorArticles = await asRole(db, 'authenticated', editorId, () =>
    db.query('SELECT slug FROM public.articles ORDER BY slug;'),
  );
  assert.equal(editorArticles.rows.length, 2, 'Editor sees both draft and published articles');

  const editorContacts = await asRole(db, 'authenticated', editorId, () =>
    db.query('SELECT id FROM public.contact_messages;'),
  );
  assert.equal(editorContacts.rows.length, 0, 'Editor must NOT read private contact_messages');

  await expectFails(
    asRole(db, 'authenticated', editorId, () =>
      db.query(`INSERT INTO public.user_roles (user_id, role) VALUES ('${editorId}', 'admin');`),
    ),
    'Editor escalating to admin',
  );

  // D. Organiser ('authenticated' with 'organiser' role)
  // Can read draft events & check in tickets cleanly (first scan -> valid, second scan -> already-used)
  const scan1 = await asRole(db, 'authenticated', organiserId, () =>
    db.query(`SELECT public.verify_and_checkin_ticket('${pubEventId}', '${issuedCode}', NULL) AS res;`),
  );
  assert.equal(scan1.rows[0].res.result, 'valid', 'First check-in scan must succeed as valid');

  const scan2 = await asRole(db, 'authenticated', organiserId, () =>
    db.query(`SELECT public.verify_and_checkin_ticket('${pubEventId}', '${issuedCode}', NULL) AS res;`),
  );
  assert.equal(scan2.rows[0].res.result, 'already-used', 'Duplicate check-in scan must report already-used');

  // Member cannot run check-in verification
  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(`SELECT public.verify_and_checkin_ticket('${pubEventId}', '${issuedCode}', NULL) AS res;`),
    ),
    'Member attempting QR check-in',
  );

  // E. Paid Registration + Backend Service Role Settlement
  const paidRegRes = await asRole(db, 'authenticated', memberBId, () =>
    db.query(
      `SELECT public.create_event_registration('${pubEventId}', '${paidTierId}', 2, 'Member B') AS res;`,
    ),
  );
  const paidReg = paidRegRes.rows[0].res;
  assert.equal(paidReg.total_amount_kes, 3000, 'Server computed 2 x 1500 KES = 3000');
  assert.equal(paidReg.status, 'pending');

  // Ordinary member CANNOT call confirm_payment_and_issue_tickets
  await expectFails(
    asRole(db, 'authenticated', memberBId, () =>
      db.query(
        `SELECT public.confirm_payment_and_issue_tickets('${paidReg.registration_id}', 'mpesa', 'MPESA-OK-1', 3000, '{}'::jsonb);`,
      ),
    ),
    'Member attempting payment confirmation RPC',
  );

  // Trusted backend service role confirms payment & issues 2 paid tickets
  const settleRes = await asRole(db, 'service_role', null, () =>
    db.query(
      `SELECT public.confirm_payment_and_issue_tickets('${paidReg.registration_id}', 'mpesa', 'MPESA-OK-1', 3000, '{"receipt":"QWE123"}'::jsonb) AS res;`,
    ),
  );
  assert.equal(settleRes.rows[0].res.ticket_codes.length, 2, 'Service role issued 2 paid tickets');

  const memberBPaidTickets = await asRole(db, 'authenticated', memberBId, () =>
    db.query('SELECT ticket_code, payment_status FROM public.tickets;'),
  );
  assert.equal(memberBPaidTickets.rows.length, 2, 'Member B now sees their 2 confirmed paid tickets');

  // F. Admin ('authenticated' with 'admin' role)
  const adminContacts = await asRole(db, 'authenticated', adminId, () =>
    db.query('SELECT subject FROM public.contact_messages;'),
  );
  assert.equal(adminContacts.rows.length, 1, 'Admin reads contact inbox');

  const adminLogs = await asRole(db, 'authenticated', adminId, () =>
    db.query('SELECT action FROM public.activity_logs;'),
  );
  assert.ok(adminLogs.rows.length >= 4, 'Admin sees immutable audit trail in activity_logs');

  // Admin can assign role to Member B
  await asRole(db, 'authenticated', adminId, () =>
    db.query(`SELECT public.assign_user_role('${memberBId}', 'editor');`),
  );

  // Phase 4 CMS Governance & Scheduled Publication Verification
  // 1) Editor cannot mutate admin-only tables (site_settings, team_members, partners, contact_messages) or delete articles
  const editorSettingsAttempt = await asRole(db, 'authenticated', editorId, () =>
    db.query(`UPDATE public.site_settings SET mission_en = 'Hijacked' WHERE id = 'public' RETURNING id;`),
  );
  assert.equal(editorSettingsAttempt.rows.length, 0, 'Editor UPDATE on admin-only site_settings affects 0 rows');

  await expectFails(
    asRole(db, 'authenticated', editorId, () =>
      db.query(
        `INSERT INTO public.team_members (full_name, role_en, role_sw, status) VALUES ('Fake Leader', 'Director', 'Mkurugenzi', 'published');`,
      ),
    ),
    'Editor inserting into admin-only team_members',
  );

  const editorDeleteAttempt = await asRole(db, 'authenticated', editorId, () =>
    db.query(`DELETE FROM public.articles WHERE slug = 'published-news' RETURNING id;`),
  );
  assert.equal(editorDeleteAttempt.rows.length, 0, 'Editor DELETE on articles affects 0 rows under RLS');

  // 2) Admin creates About Us page, schedules a future & elapsed programme, updates Mission & Vision, and deletes a draft
  await asRole(db, 'authenticated', adminId, () =>
    db.query(`
      INSERT INTO public.pages (slug, title_en, title_sw, body_en, body_sw, status, is_placeholder)
      VALUES ('about-us', 'About Mwalimu Hub', 'Kuhusu Mwalimu Hub', 'Verified institutional overview.', 'Muhtasari rasmi.', 'published', false)
      ON CONFLICT (slug) DO UPDATE SET body_en = excluded.body_en, status = excluded.status;
    `),
  );
  await asRole(db, 'authenticated', adminId, () =>
    db.query(`
      UPDATE public.site_settings
      SET mission_en = 'Empower Kenyan educators.', mission_sw = 'Kuwawezesha walimu.',
          vision_en = 'Transformed classrooms.', vision_sw = 'Madarasa yaliyoboreshwa.'
      WHERE id = 'public';
    `),
  );
  await asRole(db, 'authenticated', adminId, () =>
    db.query(`
      INSERT INTO public.programmes (slug, category, title_en, title_sw, summary_en, summary_sw, status, scheduled_publish_at)
      VALUES
        ('elapsed-prog', 'teacher-development', 'Elapsed Prog', 'Mpango Uliopita', 'Ready now', 'Tayari sasa', 'scheduled', now() - interval '1 hour'),
        ('future-prog', 'innovation', 'Future Prog', 'Mpango Ujao', 'Not ready yet', 'Bado', 'scheduled', now() + interval '7 days');
    `),
  );

  const anonProgs = await asRole(db, 'anon', null, () =>
    db.query(`SELECT slug FROM public.programmes ORDER BY slug;`),
  );
  assert.deepEqual(
    anonProgs.rows,
    [{ slug: 'elapsed-prog' }],
    'Scheduled CMS entries become public ONLY once scheduled_publish_at <= now()',
  );

  const anonAbout = await asRole(db, 'anon', null, () =>
    db.query(`SELECT body_en FROM public.pages WHERE slug = 'about-us';`),
  );
  assert.equal(anonAbout.rows[0].body_en, 'Verified institutional overview.');

  await asRole(db, 'authenticated', adminId, () =>
    db.query(`DELETE FROM public.programmes WHERE slug = 'future-prog';`),
  );
  const remainingProgs = await asRole(db, 'authenticated', adminId, () =>
    db.query(`SELECT slug FROM public.programmes;`),
  );
  assert.deepEqual(remainingProgs.rows, [{ slug: 'elapsed-prog' }], 'Admin deleted scheduled programme cleanly');

  // Nobody (not even admin) can update or delete activity_logs (no RLS update/delete policies)
  const logCountBefore = (await db.query('SELECT count(*) FROM public.activity_logs;')).rows[0].count;
  await asRole(db, 'authenticated', adminId, () =>
    db.query('DELETE FROM public.activity_logs;'),
  );
  const logCountAfter = (await db.query('SELECT count(*) FROM public.activity_logs;')).rows[0].count;
  assert.equal(logCountAfter, logCountBefore, 'Activity logs remain immutable against deletion');

  // Phase 5: Member Registration Phone Capture, Newsletter Sync, and Cross-Member Isolation
  const memberAProfile = await asRole(db, 'authenticated', memberAId, () =>
    db.query('SELECT id, full_name, phone, preferred_language FROM public.profiles;'),
  );
  assert.equal(memberAProfile.rows.length, 1, 'Member A reads only their own profile');
  assert.equal(memberAProfile.rows[0].phone, '+254712345678', 'Signup phone captured automatically in profile');

  // Member A syncs newsletter opt-in and later opts out; Member B cannot see or alter Member A records
  await asRole(db, 'authenticated', memberAId, () =>
    db.query(`SELECT public.sync_member_newsletter_preference(true, 'sw');`),
  );
  const memberAProfileAfterOptIn = await asRole(db, 'authenticated', memberAId, () =>
    db.query('SELECT newsletter_subscribed, preferred_language FROM public.profiles;'),
  );
  assert.equal(memberAProfileAfterOptIn.rows[0].newsletter_subscribed, true);
  assert.equal(memberAProfileAfterOptIn.rows[0].preferred_language, 'sw');

  // Cross-member isolation: Member B sees zero registrations, payments, tickets, or profile rows of Member A
  const memberBReadingAProfile = await asRole(db, 'authenticated', memberBId, () =>
    db.query(`SELECT id FROM public.profiles WHERE id = '${memberAId}';`),
  );
  assert.equal(memberBReadingAProfile.rows.length, 0, 'Member B cannot read Member A profile');

  const memberBReadingARegs = await asRole(db, 'authenticated', memberBId, () =>
    db.query(`SELECT id FROM public.registrations WHERE user_id = '${memberAId}';`),
  );
  assert.equal(memberBReadingARegs.rows.length, 0, 'Member B cannot read Member A registrations');

  const memberBReadingAPayments = await asRole(db, 'authenticated', memberBId, () =>
    db.query(`SELECT id FROM public.payments WHERE user_id = '${memberAId}';`),
  );
  assert.equal(memberBReadingAPayments.rows.length, 0, 'Member B cannot read Member A payments');

  // Member A can read their own registrations and Member B sees only their own confirmed payment
  const memberBOwnPayments = await asRole(db, 'authenticated', memberBId, () =>
    db.query('SELECT provider_reference, amount_kes FROM public.payments;'),
  );
  assert.equal(memberBOwnPayments.rows.length, 1, 'Member B sees their own confirmed payment');
  assert.equal(memberBOwnPayments.rows[0].provider_reference, 'MPESA-OK-1');

  const memberAOwnPayments = await asRole(db, 'authenticated', memberAId, () =>
    db.query('SELECT id FROM public.payments;'),
  );
  assert.equal(memberAOwnPayments.rows.length, 0, 'Member A cannot see Member B payments');

  // Phase 6: Event Ticketing Hardening (Capacity, Deadlines, Group Bounds, Duplicate Guard, QR Tokens, Unpaid Hold & Cancellation)
  const capEventId = 'cccc1111-1111-4111-8111-111111111111';
  const expiredDeadlineEventId = 'cccc2222-2222-4222-8222-222222222222';
  const capFreeTierId = 'dddd1111-1111-4111-8111-111111111111';
  const capGroupTierId = 'dddd2222-2222-4222-8222-222222222222';
  const capExpiredTierId = 'dddd3333-3333-4333-8333-333333333333';
  const expiredEvtFreeTierId = 'dddd4444-4444-4444-8444-444444444444';

  await asRole(db, 'authenticated', organiserId, async () => {
    await db.query(`
      INSERT INTO public.events (id, slug, title_en, title_sw, description_en, description_sw, category, format, start_at, registration_deadline, capacity, status)
      VALUES
        ('${capEventId}', 'edtech-clinic-2026', 'EdTech Clinic', 'Kliniki ya EdTech', 'Hands-on clinic', 'Mafunzo', 'Workshop', 'physical', now() + interval '15 days', now() + interval '10 days', 5, 'published'),
        ('${expiredDeadlineEventId}', 'closed-symposium', 'Closed Symposium', 'Kongamano Lililofungwa', 'Closed', 'Imefungwa', 'Symposium', 'virtual', now() + interval '5 days', now() - interval '1 hour', 20, 'published');
    `);
    await db.query(`
      INSERT INTO public.ticket_types (id, event_id, name_en, name_sw, description_en, tier, price_kes, quantity_total, min_quantity, max_quantity, sales_end_at, status)
      VALUES
        ('${capFreeTierId}', '${capEventId}', 'Educator Free Seat', 'Nafasi ya Bure', 'Complimentary seat', 'free', 0, 4, 1, 2, NULL, 'active'),
        ('${capGroupTierId}', '${capEventId}', 'School Group 3+', 'Kikundi cha Shule 3+', 'Minimum 3 seats', 'group', 1200, 3, 3, 5, NULL, 'active'),
        ('${capExpiredTierId}', '${capEventId}', 'Expired Early Bird', 'Mapema Iliyopita', 'Closed early bird', 'early-bird', 500, 5, 1, 5, now() - interval '2 hours', 'active'),
        ('${expiredEvtFreeTierId}', '${expiredDeadlineEventId}', 'Free Pass', 'Tiketi ya Bure', 'Free', 'free', 0, 20, 1, 5, NULL, 'active');
    `);
  });

  // 1) Registration deadline enforcement
  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(
        `SELECT public.create_event_registration('${expiredDeadlineEventId}', '${expiredEvtFreeTierId}', 1, 'Member A');`,
      ),
    ),
    'Booking after event registration_deadline has elapsed',
  );

  // 2) Expired ticket sales window enforcement
  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(
        `SELECT public.create_event_registration('${capEventId}', '${capExpiredTierId}', 1, 'Member A');`,
      ),
    ),
    'Booking ticket tier after sales_end_at has elapsed',
  );

  // 3) Group min_quantity enforcement & tier/event capacity enforcement
  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(
        `SELECT public.create_event_registration('${capEventId}', '${capGroupTierId}', 1, 'Member A');`,
      ),
    ),
    'Booking fewer than min_quantity on Group tier',
  );

  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(
        `SELECT public.create_event_registration('${capEventId}', '${capFreeTierId}', 5, 'Member A');`,
      ),
    ),
    'Overbooking event/tier capacity limit',
  );

  // 4) Free registration issues unique QR tokens immediately without payment
  const capFreeRes = await asRole(db, 'authenticated', memberAId, () =>
    db.query(
      `SELECT public.create_event_registration('${capEventId}', '${capFreeTierId}', 2, 'Member A') AS res;`,
    ),
  );
  const capFreeBooking = capFreeRes.rows[0].res;
  assert.equal(capFreeBooking.status, 'confirmed');
  assert.equal(capFreeBooking.payment_status, 'free');
  assert.equal(capFreeBooking.tickets.length, 2, 'Free registration issues 2 immediate tickets');
  const firstQrTicket = capFreeBooking.tickets[0];
  assert.ok(firstQrTicket.qr_token && firstQrTicket.qr_token.length >= 32, 'Ticket includes secure qr_token');

  // Verify raw QR payload check-in works with token verification, rejects tamper, and blocks reuse
  const qrPayload = `MHK1|${firstQrTicket.ticket_code}|${firstQrTicket.qr_token}`;
  const badPayload = `MHK1|${firstQrTicket.ticket_code}|TAMPERED_TOKEN`;

  const tamperedCheckin = await asRole(db, 'authenticated', organiserId, () =>
    db.query(`SELECT public.verify_and_checkin_ticket('${capEventId}', '${firstQrTicket.ticket_code}', '${badPayload}') AS res;`),
  );
  assert.equal(tamperedCheckin.rows[0].res.result, 'invalid', 'Tampered QR token must fail check-in');

  const validQrCheckin = await asRole(db, 'authenticated', organiserId, () =>
    db.query(`SELECT public.verify_and_checkin_ticket('${capEventId}', '${firstQrTicket.ticket_code}', '${qrPayload}') AS res;`),
  );
  assert.equal(validQrCheckin.rows[0].res.result, 'valid', 'Valid QR payload checks in cleanly');

  const reuseQrCheckin = await asRole(db, 'authenticated', organiserId, () =>
    db.query(`SELECT public.verify_and_checkin_ticket('${capEventId}', '${firstQrTicket.ticket_code}', '${qrPayload}') AS res;`),
  );
  assert.equal(reuseQrCheckin.rows[0].res.result, 'already-used', 'Re-scanning checked-in QR payload returns already-used');

  // 5) Duplicate active registration guard for same member + same event
  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(
        `SELECT public.create_event_registration('${capEventId}', '${capFreeTierId}', 1, 'Member A Duplicate');`,
      ),
    ),
    'Member A attempting duplicate registration on same event',
  );

  // 6) Paid registration creates pending hold with ZERO issued tickets & fills remaining 3/5 event capacity
  const capPaidRes = await asRole(db, 'authenticated', memberBId, () =>
    db.query(
      `SELECT public.create_event_registration('${capEventId}', '${capGroupTierId}', 3, 'Member B Group') AS res;`,
    ),
  );
  const capPaidBooking = capPaidRes.rows[0].res;
  assert.equal(capPaidBooking.status, 'pending');
  assert.equal(capPaidBooking.payment_status, 'pending');
  assert.equal(capPaidBooking.total_amount_kes, 3600);
  assert.equal(capPaidBooking.ticket_codes.length, 0, 'Unpaid booking must NOT issue digital tickets');

  const unpaidTicketCount = await db.query(
    `SELECT count(*)::int AS cnt FROM public.tickets WHERE registration_id = '${capPaidBooking.registration_id}';`,
  );
  assert.equal(unpaidTicketCount.rows[0].cnt, 0, 'Zero rows in public.tickets before payment verification');

  // Event now at 5/5 capacity & group tier sold-out -> another user booking fails
  await expectFails(
    asRole(db, 'authenticated', editorId, () =>
      db.query(
        `SELECT public.create_event_registration('${capEventId}', '${capFreeTierId}', 1, 'Editor Late');`,
      ),
    ),
    'Booking once event reaches 100% capacity',
  );

  // 7) Member B cancels pending unpaid reservation -> capacity released & tier restored from sold-out to active
  await asRole(db, 'authenticated', memberBId, () =>
    db.query(`SELECT public.cancel_event_registration('${capPaidBooking.registration_id}');`),
  );

  const evtAfterCancel = await db.query(
    `SELECT registered_count FROM public.events WHERE id = '${capEventId}';`,
  );
  assert.equal(evtAfterCancel.rows[0].registered_count, 2, 'Event capacity released from 5 back to 2');

  const tierAfterCancel = await db.query(
    `SELECT quantity_sold, status FROM public.ticket_types WHERE id = '${capGroupTierId}';`,
  );
  assert.equal(tierAfterCancel.rows[0].quantity_sold, 0);
  assert.equal(tierAfterCancel.rows[0].status, 'active', 'Sold-out status restored to active upon cancellation');

  // Member B can now re-register cleanly after cancellation
  const rebookRes = await asRole(db, 'authenticated', memberBId, () =>
    db.query(
      `SELECT public.create_event_registration('${capEventId}', '${capGroupTierId}', 3, 'Member B Rebook') AS res;`,
    ),
  );
  assert.equal(rebookRes.rows[0].res.status, 'pending');

  // Confirmed free registration cannot be self-cancelled by member, but CAN be cancelled by organiser
  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(`SELECT public.cancel_event_registration('${capFreeBooking.registration_id}');`),
    ),
    'Member cancelling confirmed free booking without organiser privileges',
  );

  // Phase 7: Payment Settlement Idempotency, Failure Guards, Atomic Refunds, Cross-Event Rejection & Concurrent Check-In
  // 1) Duplicate webhook settlement on already-confirmed MPESA-OK-1 returns idempotent:true and issues 0 extra tickets
  const dupSettle = await asRole(db, 'service_role', null, () =>
    db.query(
      `SELECT public.confirm_payment_and_issue_tickets('${paidReg.registration_id}', 'mpesa', 'MPESA-OK-1', 3000, '{"receipt":"QWE123"}'::jsonb, 'ws_CO_001', 'QWE123', '254712345678', NULL) AS res;`,
    ),
  );
  assert.equal(dupSettle.rows[0].res.idempotent, true, 'Duplicate payment callback must be idempotent');
  const paidTicketCount = await db.query(
    `SELECT count(*)::int AS cnt FROM public.tickets WHERE registration_id = '${paidReg.registration_id}';`,
  );
  assert.equal(paidTicketCount.rows[0].cnt, 2, 'Duplicate callback must never double-issue tickets');

  // 2) Concurrent check-in test on Member B's first paid ticket:
  //    Simulate two simultaneous check-in attempts running in parallel; row-level FOR UPDATE lock guarantees
  //    strictly ONE returns 'valid' and the other returns 'already-used'.
  const memberBTicketRows = await db.query(
    `SELECT ticket_code, qr_token FROM public.tickets WHERE registration_id = '${paidReg.registration_id}' ORDER BY ticket_code ASC;`,
  );
  const ticketB1 = memberBTicketRows.rows[0];
  const ticketB1Payload = `MHK1|${ticketB1.ticket_code}|${ticketB1.qr_token}`;

  const [concurrent1, concurrent2] = await Promise.all([
    asRole(db, 'authenticated', organiserId, () =>
      db.query(`SELECT public.verify_and_checkin_ticket('${pubEventId}', '${ticketB1.ticket_code}', '${ticketB1Payload}') AS res;`),
    ),
    asRole(db, 'authenticated', adminId, () =>
      db.query(`SELECT public.verify_and_checkin_ticket('${pubEventId}', '${ticketB1.ticket_code}', '${ticketB1Payload}') AS res;`),
    ),
  ]);
  const outcomes = [concurrent1.rows[0].res.result, concurrent2.rows[0].res.result].sort();
  assert.deepEqual(
    outcomes,
    ['already-used', 'valid'],
    'Simultaneous scans of the same ticket must admit strictly ONCE and block the second as already-used',
  );

  // 3) Cross-event ticket scan rejection: scanning pubEventId ticket against capEventId returns 'invalid'
  const crossEventScan = await asRole(db, 'authenticated', organiserId, () =>
    db.query(`SELECT public.verify_and_checkin_ticket('${capEventId}', '${ticketB1.ticket_code}', '${ticketB1Payload}') AS res;`),
  );
  assert.equal(crossEventScan.rows[0].res.result, 'invalid', 'Ticket scanned at wrong event must be rejected');
  assert.match(crossEventScan.rows[0].res.reason, /different event/i);

  // 4) Unpaid ticket scan test (e.g. a provisional unpaid ticket row) returns 'unpaid'
  const unpaidCode = 'MHK-UNPAID99';
  const unpaidHash = '0'.repeat(64);
  await db.exec(`
    INSERT INTO public.tickets (registration_id, event_id, user_id, ticket_code, token_hash, attendee_name, ticket_category, payment_status, check_in_status)
    VALUES ('${rebookRes.rows[0].res.registration_id}', '${capEventId}', '${memberBId}', '${unpaidCode}', '${unpaidHash}', 'Unpaid Member', 'Group', 'unpaid', 'unused');
  `);
  const unpaidScan = await asRole(db, 'authenticated', organiserId, () =>
    db.query(`SELECT public.verify_and_checkin_ticket('${capEventId}', '${unpaidCode}', NULL) AS res;`),
  );
  assert.equal(unpaidScan.rows[0].res.result, 'unpaid', 'Unpaid ticket scan must report unpaid');

  // 5) Failed payment initiation + recovery + failure guard against already-confirmed payments
  const rebookRegId = rebookRes.rows[0].res.registration_id;
  await db.exec(`
    INSERT INTO public.payments (registration_id, user_id, provider, provider_reference, gateway_checkout_id, amount_kes, currency, status)
    VALUES ('${rebookRegId}', '${memberBId}', 'mpesa', 'MHK-MPESA-FAIL1', 'ws_CO_FAIL_1', 3600, 'KES', 'initiated');
  `);
  const failRes = await asRole(db, 'service_role', null, () =>
    db.query(`SELECT public.record_payment_failure('MHK-MPESA-FAIL1', 'ws_CO_FAIL_1', 'DS timeout user cannot be reached', '{}'::jsonb, NULL) AS res;`),
  );
  assert.equal(failRes.rows[0].res.status, 'failed');

  // Ensure late failure webhook cannot downgrade an already confirmed payment
  const lateFailOnConfirmed = await asRole(db, 'service_role', null, () =>
    db.query(`SELECT public.record_payment_failure('MPESA-OK-1', NULL, 'Late duplicate fail', '{}'::jsonb, NULL) AS res;`),
  );
  assert.equal(lateFailOnConfirmed.rows[0].res.status, 'confirmed', 'Confirmed payments cannot be downgraded by late failure callbacks');

  // 6) Atomic Refund & Ticket Cancellation (only admin or service_role allowed; ordinary member/organiser blocked)
  const confirmedPayRow = await db.query(
    `SELECT id FROM public.payments WHERE provider_reference = 'MPESA-OK-1';`,
  );
  const confirmedPayId = confirmedPayRow.rows[0].id;

  await expectFails(
    asRole(db, 'authenticated', memberBId, () =>
      db.query(`SELECT public.record_payment_refund('${confirmedPayId}', 'REF-HACK', 'Self refund');`),
    ),
    'Ordinary member calling record_payment_refund',
  );
  await expectFails(
    asRole(db, 'authenticated', organiserId, () =>
      db.query(`SELECT public.record_payment_refund('${confirmedPayId}', 'REF-ORG', 'Organiser refund');`),
    ),
    'Organiser without admin role calling record_payment_refund',
  );

  const refundRes = await asRole(db, 'authenticated', adminId, () =>
    db.query(`SELECT public.record_payment_refund('${confirmedPayId}', 'REV-MPESA-99', 'Member requested refund') AS res;`),
  );
  assert.equal(refundRes.rows[0].res.status, 'refunded');
  assert.equal(refundRes.rows[0].res.refund_amount_kes, 3000);

  // Scanning refunded/cancelled ticket returns 'cancelled'
  const cancelledScan = await asRole(db, 'authenticated', organiserId, () =>
    db.query(`SELECT public.verify_and_checkin_ticket('${pubEventId}', '${ticketB1.ticket_code}', '${ticketB1Payload}') AS res;`),
  );
  assert.equal(cancelledScan.rows[0].res.result, 'cancelled', 'Refunded ticket must return cancelled on check-in scan');

  // 7) Event Attendance Statistics & Check-In Feed RPC verification
  const statsRes = await asRole(db, 'authenticated', organiserId, () =>
    db.query(`SELECT public.get_event_attendance_stats('${pubEventId}') AS stats;`),
  );
  const pubStats = statsRes.rows[0].stats;
  assert.equal(pubStats.refunded_amount_kes, 3000, 'Attendance stats accurately track refunded revenue');
  assert.ok(pubStats.total_scan_attempts >= 4, 'Attendance stats track all scan attempts');

  const feedRes = await asRole(db, 'authenticated', organiserId, () =>
    db.query(`SELECT ticket_code, result FROM public.list_event_checkins('${pubEventId}', 10);`),
  );
  assert.ok(feedRes.rows.length >= 3, 'Event check-in audit feed returns recorded scan history');

  // Phase 8: Communications System — Contact Inbox Triage, Newsletter Consent & Campaigns RLS, Tokenised Unsubscribe RPC
  // 1) Anon cannot spoof admin_notes or confirmation_sent_at on public insert
  await expectFails(
    asRole(db, 'anon', null, () =>
      db.query(
        `INSERT INTO public.contact_messages (name, email, subject, message, admin_notes) VALUES ('Spoofer', 'spoofer@school.ke', 'Spoofed Note', 'Attempting to inject admin notes via public form.', 'Fake note');`,
      ),
    ),
    'Anon inserting admin_notes into contact_messages',
  );
  await expectFails(
    asRole(db, 'anon', null, () =>
      db.query(
        `INSERT INTO public.newsletter_subscribers (email, preferred_language, consent_given, confirmation_sent_at) VALUES ('spoofsub@school.ke', 'en', true, now());`,
      ),
    ),
    'Anon spoofing confirmation_sent_at on newsletter_subscribers',
  );

  // 2) Admin can read, triage (notes + reply + resolve) contact messages; non-admin staff cannot
  const contactId = (await db.query(`SELECT id FROM public.contact_messages LIMIT 1;`)).rows[0].id;
  await asRole(db, 'authenticated', adminId, () =>
    db.query(
      `UPDATE public.contact_messages SET status = 'resolved', admin_notes = 'Replied with partnership kit', replied_at = now(), resolved_at = now() WHERE id = '${contactId}';`,
    ),
  );
  const resolvedMsg = await asRole(db, 'authenticated', adminId, () =>
    db.query(`SELECT status, admin_notes FROM public.contact_messages WHERE id = '${contactId}';`),
  );
  assert.equal(resolvedMsg.rows[0].status, 'resolved');
  assert.equal(resolvedMsg.rows[0].admin_notes, 'Replied with partnership kit');

  // 3) Newsletter campaigns restricted strictly to admin
  await expectFails(
    asRole(db, 'authenticated', editorId, () =>
      db.query(
        `INSERT INTO public.newsletter_campaigns (subject_en, subject_sw, body_en, body_sw, target_language) VALUES ('Hijack', 'Utekaji', 'Body', 'Mwili', 'all');`,
      ),
    ),
    'Editor creating newsletter campaign',
  );
  await asRole(db, 'authenticated', adminId, () =>
    db.query(
      `INSERT INTO public.newsletter_campaigns (subject_en, subject_sw, body_en, body_sw, target_language) VALUES ('Term 2 Teacher Clinics', 'Mafunzo ya Muhula wa Pili', 'Registration is open.', 'Usajili umefunguliwa.', 'all');`,
    ),
  );
  const anonCampCount = await asRole(db, 'anon', null, () =>
    db.query(`SELECT id FROM public.newsletter_campaigns;`),
  );
  assert.equal(anonCampCount.rows.length, 0, 'Anon cannot read newsletter_campaigns');

  // 4) Verified service-role unsubscribe RPC blocks ordinary users & syncs subscriber + profile
  await expectFails(
    asRole(db, 'authenticated', memberBId, () =>
      db.query(`SELECT public.apply_verified_newsletter_unsubscribe('membera@school.ac.ke');`),
    ),
    'Authenticated user calling apply_verified_newsletter_unsubscribe directly',
  );

  const unsubRes = await asRole(db, 'service_role', null, () =>
    db.query(`SELECT public.apply_verified_newsletter_unsubscribe('membera@school.ac.ke') AS res;`),
  );
  assert.equal(unsubRes.rows[0].res.unsubscribed, true);

  const memberAAfterUnsub = await asRole(db, 'authenticated', memberAId, () =>
    db.query(`SELECT newsletter_subscribed FROM public.profiles WHERE id = '${memberAId}';`),
  );
  assert.equal(memberAAfterUnsub.rows[0].newsletter_subscribed, false, 'Profile synced to unsubscribed');

  const subRowAfterUnsub = await db.query(
    `SELECT status FROM public.newsletter_subscribers WHERE lower(email) = 'membera@school.ac.ke';`,
  );
  assert.equal(subRowAfterUnsub.rows[0].status, 'unsubscribed');

  // 5) Admin user directory RPC & role revocation guards (Migration 011)
  await expectFails(
    asRole(db, 'authenticated', memberAId, () =>
      db.query(`SELECT * FROM public.admin_list_users_with_roles();`),
    ),
    'Ordinary member calling admin_list_users_with_roles',
  );
  await expectFails(
    asRole(db, 'authenticated', editorId, () =>
      db.query(`SELECT * FROM public.admin_list_users_with_roles();`),
    ),
    'Editor calling admin_list_users_with_roles',
  );
  const directoryRows = await asRole(db, 'authenticated', adminId, () =>
    db.query(`SELECT email, roles FROM public.admin_list_users_with_roles();`),
  );
  assert.equal(directoryRows.rows.length, 5, 'Admin directory lists all 5 member/staff profiles');
  const adminEntry = directoryRows.rows.find((r) => r.email === 'hartglobalfoundation@gmail.com');
  assert.ok(adminEntry.roles.includes('admin'), 'Owner directory entry includes admin role');

  // Admin can revoke editor role from memberB, but cannot revoke final admin role
  await asRole(db, 'authenticated', adminId, () =>
    db.query(`SELECT public.revoke_user_role('${memberBId}', 'editor');`),
  );
  await expectFails(
    asRole(db, 'authenticated', adminId, () =>
      db.query(`SELECT public.revoke_user_role('${adminId}', 'admin');`),
    ),
    'Admin attempting to revoke the final remaining admin role',
  );

  // 6) Migration 012: Event video_url support, exclusive CMS owner check, & account delete guard
  await asRole(db, 'authenticated', adminId, () =>
    db.query(
      `UPDATE public.events SET video_url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' WHERE id = '${pubEventId}';`,
    ),
  );
  const videoCheck = await asRole(db, 'anon', null, () =>
    db.query(`SELECT video_url FROM public.events WHERE id = '${pubEventId}';`),
  );
  assert.equal(
    videoCheck.rows[0].video_url,
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'Public visitors can read published event video_url',
  );

  const ownerCheckTrue = await asRole(db, 'authenticated', adminId, () =>
    db.query(`SELECT public.is_cms_owner() AS ok;`),
  );
  assert.equal(ownerCheckTrue.rows[0].ok, true, 'is_cms_owner() returns true for hartglobalfoundation@gmail.com admin');

  const ownerCheckFalse = await asRole(db, 'authenticated', editorId, () =>
    db.query(`SELECT public.is_cms_owner() AS ok;`),
  );
  assert.equal(ownerCheckFalse.rows[0].ok, false, 'is_cms_owner() returns false for non-owner accounts');

  // Non-owner cannot delete any account; owner cannot delete self; owner can delete disposable member
  await expectFails(
    asRole(db, 'authenticated', editorId, () =>
      db.query(`SELECT public.admin_delete_user_account('${memberBId}');`),
    ),
    'Non-owner calling admin_delete_user_account',
  );
  await expectFails(
    asRole(db, 'authenticated', adminId, () =>
      db.query(`SELECT public.admin_delete_user_account('${adminId}');`),
    ),
    'Owner attempting to delete own active account via RPC',
  );

  const disposableId = '99999999-9999-4999-8999-999999999999';
  await db.query(
    `INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ('${disposableId}', 'disposable@school.ke', '{"full_name":"Temp User"}'::jsonb);`,
  );
  const delRes = await asRole(db, 'authenticated', adminId, () =>
    db.query(`SELECT public.admin_delete_user_account('${disposableId}') AS res;`),
  );
  assert.equal(delRes.rows[0].res.email, 'disposable@school.ke', 'Owner can delete disposable user account');

  // Verify consolidated apply_all_migrations.sql executes cleanly on a fresh database when present
  const consolidatedPath = path.join(ROOT, 'supabase', 'apply_all_migrations.sql');
  if (fs.existsSync(consolidatedPath)) {
    const freshDb = new PGlite();
    await freshDb.exec(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
      END $$;
      CREATE SCHEMA IF NOT EXISTS auth;
      CREATE SCHEMA IF NOT EXISTS storage;
      CREATE TABLE IF NOT EXISTS auth.users (id uuid PRIMARY KEY, email text UNIQUE NOT NULL, raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now());
      CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid; $$;
      CREATE OR REPLACE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT COALESCE(NULLIF(current_setting('request.jwt.claim.role', true), ''), 'anon'); $$;
      CREATE TABLE IF NOT EXISTS storage.buckets (id text PRIMARY KEY, name text NOT NULL, public boolean NOT NULL DEFAULT false, file_size_limit bigint, allowed_mime_types text[]);
      CREATE TABLE IF NOT EXISTS storage.objects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text NOT NULL REFERENCES storage.buckets(id), name text NOT NULL, owner uuid, created_at timestamptz NOT NULL DEFAULT now());
      ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
      GRANT USAGE ON SCHEMA public, auth, storage TO anon, authenticated, service_role;
    `);
    const consolidatedSql = fs.readFileSync(consolidatedPath, 'utf8');
    await freshDb.exec(consolidatedSql);
    // Run a second time to verify repeatability/idempotency
    await freshDb.exec(consolidatedSql);
    const freshTables = await freshDb.query(
      `SELECT count(*)::int AS cnt FROM information_schema.tables WHERE table_schema = 'public';`,
    );
    assert.equal(freshTables.rows[0].cnt, 22, 'Consolidated SQL creates all 22 tables repeatably');
  }

  console.log('ALL SUPABASE MIGRATIONS & RLS ROLE TESTS PASSED (22 tables, 12 migrations, repeatable consolidated SQL & Phase 8 verified)');
}

runTests().catch((err) => {
  console.error('RLS POLICY TEST FAILED:', err);
  process.exit(1);
});
