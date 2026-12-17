-- Mwalimu Hub Kenya — Migration 006: Initial Owner Bootstrap, Scheduled CMS Columns & Staff Audit Logging
-- Ensures the initial verified owner (hartglobalfoundation@gmail.com) bootstraps cleanly as the sole initial admin
-- when no administrator exists yet, and extends scheduled publishing support across CMS entities.

-- 1. Additive scheduled publication & Mission/Vision columns + status CHECK updates
alter table public.pages
  add column if not exists scheduled_publish_at timestamptz;

alter table public.programmes
  add column if not exists scheduled_publish_at timestamptz;

alter table public.opportunities
  add column if not exists scheduled_publish_at timestamptz;

alter table public.resources
  add column if not exists scheduled_publish_at timestamptz;

do $$
declare
  tbl text;
  cname text;
begin
  foreach tbl in array array['pages', 'programmes', 'opportunities', 'resources']
  loop
    for cname in
      select conname
      from pg_constraint
      where conrelid = format('public.%I', tbl)::regclass
        and contype = 'c'
        and pg_get_constraintdef(oid) ~* '\mstatus\M'
    loop
      execute format('alter table public.%I drop constraint %I;', tbl, cname);
    end loop;

    execute format(
      'alter table public.%I add constraint %I check (status in (''draft'', ''scheduled'', ''published'', ''archived''));',
      tbl,
      tbl || '_status_check'
    );
  end loop;
end;
$$;

alter table public.site_settings
  add column if not exists mission_en text,
  add column if not exists mission_sw text,
  add column if not exists vision_en text,
  add column if not exists vision_sw text;

-- 2. Update scheduled publication visibility policies for pages, programmes, opportunities, and resources
drop policy if exists pages_select_published_or_editorial on public.pages;
create policy pages_select_published_or_editorial on public.pages
  for select using (
    status = 'published'
    or (status = 'scheduled' and scheduled_publish_at is not null and scheduled_publish_at <= now())
    or public.is_editorial_staff()
  );

drop policy if exists programmes_select_published_or_editorial on public.programmes;
create policy programmes_select_published_or_editorial on public.programmes
  for select using (
    status = 'published'
    or (status = 'scheduled' and scheduled_publish_at is not null and scheduled_publish_at <= now())
    or public.is_editorial_staff()
  );

drop policy if exists opportunities_select_published_or_editorial on public.opportunities;
create policy opportunities_select_published_or_editorial on public.opportunities
  for select using (
    status = 'published'
    or (status = 'scheduled' and scheduled_publish_at is not null and scheduled_publish_at <= now())
    or public.is_editorial_staff()
  );

drop policy if exists resources_select_published_or_editorial on public.resources;
create policy resources_select_published_or_editorial on public.resources
  for select using (
    status = 'published'
    or (status = 'scheduled' and scheduled_publish_at is not null and scheduled_publish_at <= now())
    or public.is_editorial_staff()
  );

-- 3. Secure Initial Owner Bootstrap Function (Sole Initial Administrator Protection)
-- Grants 'admin' ONLY when:
--   (a) caller is authenticated with verified email 'hartglobalfoundation@gmail.com'
--   (b) zero administrators exist yet in public.user_roles
create or replace function public.bootstrap_initial_owner_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_confirmed timestamptz;
  v_admin_count integer;
begin
  if v_uid is null then
    return false;
  end if;

  if exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users' and column_name = 'email_confirmed_at') then
    execute 'select lower(email), email_confirmed_at from auth.users where id = $1'
      into v_email, v_confirmed
      using v_uid;
    if v_confirmed is null then
      return false;
    end if;
  else
    select lower(email) into v_email from auth.users where id = v_uid;
  end if;

  if v_email <> 'hartglobalfoundation@gmail.com' then
    return false;
  end if;

  select count(*) into v_admin_count from public.user_roles where role = 'admin';
  if v_admin_count > 0 then
    return public.is_admin();
  end if;

  insert into public.user_roles (user_id, role, assigned_by)
  values (v_uid, 'admin', v_uid)
  on conflict (user_id, role) do nothing;

  perform public.log_activity(
    v_uid,
    'initial_owner_bootstrapped',
    'user_roles',
    v_uid::text,
    jsonb_build_object('email', v_email)
  );

  return true;
end;
$$;

-- 4. Staff Activity Recording Helper (allows verified admin/editor/organiser to append immutable audit logs)
create or replace function public.record_cms_activity(
  p_action text,
  p_entity_type text,
  p_entity_id text,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'Access denied: authorised staff role required to log CMS activity';
  end if;

  perform public.log_activity(
    auth.uid(),
    left(trim(coalesce(p_action, 'cms_action')), 100),
    left(trim(coalesce(p_entity_type, 'cms')), 80),
    left(trim(coalesce(p_entity_id, 'unknown')), 140),
    coalesce(p_metadata, '{}'::jsonb)
  );
end;
$$;

revoke all on function public.bootstrap_initial_owner_admin() from public;
revoke all on function public.record_cms_activity(text, text, text, jsonb) from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.bootstrap_initial_owner_admin() to authenticated;
    grant execute on function public.record_cms_activity(text, text, text, jsonb) to authenticated;
  end if;
end;
$$;
