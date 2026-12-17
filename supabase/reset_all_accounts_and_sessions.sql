-- =============================================================================
-- MWALIMU HUB KENYA — FULL ACCOUNT & SESSION DELETE / RESET SCRIPT
-- =============================================================================
-- Purpose:
--   Deletes ALL existing logged-in sessions, member/test accounts, and ticket
--   test bookings so you can start completely fresh without touching CMS pages,
--   site settings, programmes, or published articles.
--
-- After running this script in Supabase Dashboard -> SQL Editor -> Run:
--   1. Every currently signed-in browser is logged out automatically.
--   2. Open /admin on Mwalimu Hub Kenya.
--   3. Click "Owner Setup", enter hartglobalfoundation@gmail.com and set your
--      chosen password (minimum 8 characters, stored securely by Supabase Auth).
--   4. Click the confirmation link sent to hartglobalfoundation@gmail.com.
--      It redirects back into the app displaying "Email verified successfully"
--      and automatically unlocks exclusive CMS access for that owner email.
-- =============================================================================

begin;

-- 1. Release seat counts from test registrations cleanly before clearing bookings
update public.events set registered_count = 0;
update public.ticket_types
set quantity_sold = 0,
    status = case when status = 'sold-out' then 'active' else status end;

-- 2. Clear transactional member bookings & activity logs (preserves CMS pages, events, programmes, news)
delete from public.check_ins;
delete from public.tickets;
delete from public.payments;
delete from public.registrations;

update public.media set uploaded_by = null;
delete from public.activity_logs;
delete from public.user_roles;
delete from public.profiles;

-- 3. Wipe all Supabase Auth sessions, refresh tokens, identities, and users
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'auth' and table_name = 'sessions') then
    execute 'delete from auth.sessions';
  end if;
  if exists (select 1 from information_schema.tables where table_schema = 'auth' and table_name = 'refresh_tokens') then
    execute 'delete from auth.refresh_tokens';
  end if;
  if exists (select 1 from information_schema.tables where table_schema = 'auth' and table_name = 'mfa_factors') then
    execute 'delete from auth.mfa_factors';
  end if;
  if exists (select 1 from information_schema.tables where table_schema = 'auth' and table_name = 'identities') then
    execute 'delete from auth.identities';
  end if;
  execute 'delete from auth.users';
end;
$$;

commit;

-- 4. Refresh PostgREST schema cache
do $$
begin
  perform pg_notify('pgrst', 'reload schema');
exception
  when others then
    null;
end;
$$;
