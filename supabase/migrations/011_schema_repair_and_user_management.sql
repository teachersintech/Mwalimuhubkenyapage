-- Mwalimu Hub Kenya — Migration 011: Schema Repair, Site Settings Seed, Role Grants & Admin User Directory
-- Safe, repeatable migration ensuring default site_settings exists, PostgREST schema privileges are intact,
-- admin user/role management RPC is available, and PostgREST schema cache is refreshed.

-- 1. Ensure default public site_settings record exists without overwriting customised settings
insert into public.site_settings (
  id,
  organisation_name,
  tagline_en,
  tagline_sw,
  support_message_en,
  support_message_sw,
  mission_en,
  mission_sw,
  vision_en,
  vision_sw,
  external_platform_url,
  location_en,
  location_sw,
  seo_settings
)
values (
  'public',
  'Mwalimu Hub Kenya',
  'Reimagining the Future of Education.',
  'Kubuni Upya Mustakabali wa Elimu.',
  'Connecting educators, empowering institutions, and creating opportunities through technology and innovation.',
  'Kuunganisha walimu, kuwezesha taasisi, na kuunda fursa kupitia teknolojia na ubunifu.',
  'To empower educators, schools, and education partners across Kenya with accessible digital infrastructure, professional communities, and practical learning initiatives.',
  'Kuwezesha walimu, shule, na washirika wa elimu kote nchini Kenya kupitia miundombinu ya kidijitali inayofikiwa, jamii za kitaaluma, na mipango ya mafunzo yenye tija.',
  'An equitable, future-ready Kenyan education ecosystem where every educator and learning institution can innovate and thrive.',
  'Mfumo wa elimu wa Kenya ulio sawa na tayari kwa mustakabali ambapo kila mwalimu na taasisi ya mafunzo inaweza kubuni na kustawi.',
  'https://academy.mwalimuhub.org',
  'Nairobi, Kenya',
  'Nairobi, Kenya',
  jsonb_build_object('titleSuffix', 'Mwalimu Hub Kenya')
)
on conflict (id) do nothing;

-- 2. Ensure schema & table privileges for Supabase API roles (Row Level Security strictly governs row access)
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    grant usage on schema public to anon;
    grant select on all tables in schema public to anon;
    grant insert on public.contact_messages, public.newsletter_subscribers to anon;
  end if;

  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant usage on schema public to authenticated;
    grant select, insert, update, delete on all tables in schema public to authenticated;
    grant usage, select on all sequences in schema public to authenticated;
  end if;

  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant usage on schema public to service_role;
    grant all on all tables in schema public to service_role;
    grant all on all sequences in schema public to service_role;
  end if;
end;
$$;

-- 3. Admin-only Member & Role Directory RPC for the Members & Users CMS Module
create or replace function public.admin_list_users_with_roles()
returns table (
  user_id uuid,
  full_name text,
  email text,
  phone text,
  preferred_language text,
  newsletter_subscribed boolean,
  roles text[],
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Access denied: administrator role required';
  end if;

  return query
  select
    p.id as user_id,
    p.full_name,
    p.email,
    p.phone,
    p.preferred_language,
    p.newsletter_subscribed,
    coalesce(
      array_agg(ur.role order by ur.role) filter (where ur.role is not null),
      array[]::text[]
    ) as roles,
    p.created_at
  from public.profiles p
  left join public.user_roles ur on ur.user_id = p.id
  group by p.id, p.full_name, p.email, p.phone, p.preferred_language, p.newsletter_subscribed, p.created_at
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_list_users_with_roles() from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.admin_list_users_with_roles() to authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.admin_list_users_with_roles() to service_role;
  end if;
end;
$$;

-- 4. Harden revoke_user_role so SECURITY DEFINER never bypasses final-administrator protection
create or replace function public.revoke_user_role(
  p_target_user_id uuid,
  p_role text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_remaining_admins integer;
begin
  if not public.is_admin() then
    raise exception 'Access denied: administrator role required';
  end if;

  if p_role = 'admin' then
    select count(*) into v_remaining_admins
    from public.user_roles
    where role = 'admin'
      and user_id <> p_target_user_id;

    if v_remaining_admins = 0 then
      raise exception 'Cannot revoke the final remaining administrator role';
    end if;
  end if;

  delete from public.user_roles
  where user_id = p_target_user_id
    and role = p_role;

  perform public.log_activity(
    auth.uid(),
    'role_revoked',
    'user_roles',
    p_target_user_id::text,
    jsonb_build_object('role', p_role)
  );
end;
$$;

revoke all on function public.revoke_user_role(uuid, text) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.revoke_user_role(uuid, text) to authenticated;
  end if;
end;
$$;

-- 5. Refresh Supabase PostgREST schema cache so newly created tables & RPCs appear immediately
do $$
begin
  perform pg_notify('pgrst', 'reload schema');
exception
  when others then
    null;
end;
$$;
