-- Mwalimu Hub Kenya — Migration 012: Event Video Media Alternative, Exclusive Owner CMS Helper & Account Reset RPCs
-- Additive, safe, and repeatable migration.

-- 1. Allow optional video_url as an alternative (or companion) to event cover image_url
alter table public.events
  add column if not exists video_url text;

-- 2. Expand public-media bucket MIME types and upload limit (50 MB) for event video uploads
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'buckets'
  ) then
    update storage.buckets
    set file_size_limit = 52428800,
        allowed_mime_types = array[
          'image/jpeg',
          'image/png',
          'image/webp',
          'image/svg+xml',
          'video/mp4',
          'video/webm',
          'video/quicktime'
        ]
    where id = 'public-media';
  end if;
end;
$$;

-- 3. Exclusive CMS Owner helper (verifies caller is authenticated as hartglobalfoundation@gmail.com AND holds admin role)
create or replace function public.is_cms_owner()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null or not public.is_admin() then
    return false;
  end if;

  select lower(email) into v_email
  from auth.users
  where id = v_uid;

  return v_email = 'hartglobalfoundation@gmail.com';
end;
$$;

-- 4. Owner-only individual user account delete & session wipe helper
create or replace function public.admin_delete_user_account(
  p_target_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_target_email text;
  v_auth_deleted boolean := false;
begin
  if not public.is_cms_owner() then
    raise exception 'Access denied: exclusive CMS owner account required';
  end if;

  if p_target_user_id is null then
    raise exception 'Target user ID is required';
  end if;

  if p_target_user_id = v_actor then
    raise exception 'Cannot delete your active owner CMS account';
  end if;

  select lower(email) into v_target_email
  from public.profiles
  where id = p_target_user_id;

  if v_target_email is null then
    select lower(email) into v_target_email
    from auth.users
    where id = p_target_user_id;
  end if;

  if v_target_email = 'hartglobalfoundation@gmail.com' then
    raise exception 'Cannot delete the protected CMS owner account';
  end if;

  -- Release reserved seat capacity for any active registrations belonging to this user
  update public.events e
  set registered_count = greatest(0, e.registered_count - sub.qty)
  from (
    select event_id, sum(quantity)::integer as qty
    from public.registrations
    where user_id = p_target_user_id
      and status in ('pending', 'confirmed')
    group by event_id
  ) sub
  where e.id = sub.event_id;

  update public.ticket_types tt
  set quantity_sold = greatest(0, tt.quantity_sold - sub.qty),
      status = case
        when tt.status = 'sold-out' and greatest(0, tt.quantity_sold - sub.qty) < tt.quantity_total then 'active'
        else tt.status
      end
  from (
    select ticket_type_id, sum(quantity)::integer as qty
    from public.registrations
    where user_id = p_target_user_id
      and status in ('pending', 'confirmed')
    group by ticket_type_id
  ) sub
  where tt.id = sub.ticket_type_id;

  -- Clean up referencing rows safely in FK order
  delete from public.check_ins
  where operator_id = p_target_user_id
     or ticket_id in (select id from public.tickets where user_id = p_target_user_id);

  update public.tickets set checked_in_by = null where checked_in_by = p_target_user_id;
  update public.payments set reconciled_by = null where reconciled_by = p_target_user_id;
  update public.media set uploaded_by = null where uploaded_by = p_target_user_id;
  update public.activity_logs set actor_id = null where actor_id = p_target_user_id;
  update public.user_roles set assigned_by = null where assigned_by = p_target_user_id;

  delete from public.tickets where user_id = p_target_user_id;
  delete from public.payments where user_id = p_target_user_id;
  delete from public.registrations where user_id = p_target_user_id;
  delete from public.user_roles where user_id = p_target_user_id;
  delete from public.profiles where id = p_target_user_id;

  -- Revoke auth sessions and delete auth.users record when schema ownership permits
  begin
    if exists (select 1 from information_schema.tables where table_schema = 'auth' and table_name = 'sessions') then
      execute 'delete from auth.sessions where user_id = $1' using p_target_user_id;
    end if;
    if exists (select 1 from information_schema.tables where table_schema = 'auth' and table_name = 'refresh_tokens') then
      execute 'delete from auth.refresh_tokens where user_id::text = $1::text' using p_target_user_id;
    end if;
    execute 'delete from auth.users where id = $1' using p_target_user_id;
    v_auth_deleted := true;
  exception
    when insufficient_privilege or undefined_table then
      v_auth_deleted := false;
  end;

  perform public.log_activity(
    v_actor,
    'user_account_deleted',
    'profiles',
    p_target_user_id::text,
    jsonb_build_object('email', coalesce(v_target_email, 'unknown'), 'auth_deleted', v_auth_deleted)
  );

  return jsonb_build_object(
    'deleted_user_id', p_target_user_id,
    'email', v_target_email,
    'auth_deleted', v_auth_deleted
  );
end;
$$;

-- 5. Owner-only bulk purge of all non-owner member/test accounts & their sessions
create or replace function public.admin_purge_non_owner_accounts()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_target record;
  v_deleted_count integer := 0;
begin
  if not public.is_cms_owner() then
    raise exception 'Access denied: exclusive CMS owner account required';
  end if;

  for v_target in
    select id
    from public.profiles
    where id <> v_actor
      and lower(email) <> 'hartglobalfoundation@gmail.com'
  loop
    perform public.admin_delete_user_account(v_target.id);
    v_deleted_count := v_deleted_count + 1;
  end loop;

  -- Clear any remaining non-owner auth sessions
  begin
    if exists (select 1 from information_schema.tables where table_schema = 'auth' and table_name = 'sessions') then
      execute 'delete from auth.sessions where user_id <> $1' using v_actor;
    end if;
  exception
    when insufficient_privilege or undefined_table then
      null;
  end;

  perform public.log_activity(
    v_actor,
    'non_owner_accounts_purged',
    'profiles',
    v_actor::text,
    jsonb_build_object('deleted_count', v_deleted_count)
  );

  return jsonb_build_object('deleted_count', v_deleted_count);
end;
$$;

revoke all on function public.is_cms_owner() from public;
revoke all on function public.admin_delete_user_account(uuid) from public;
revoke all on function public.admin_purge_non_owner_accounts() from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.is_cms_owner() to authenticated;
    grant execute on function public.admin_delete_user_account(uuid) to authenticated;
    grant execute on function public.admin_purge_non_owner_accounts() to authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.is_cms_owner() to service_role;
    grant execute on function public.admin_delete_user_account(uuid) to service_role;
    grant execute on function public.admin_purge_non_owner_accounts() to service_role;
  end if;
end;
$$;

-- 6. Refresh Supabase PostgREST schema cache
do $$
begin
  perform pg_notify('pgrst', 'reload schema');
exception
  when others then
    null;
end;
$$;
