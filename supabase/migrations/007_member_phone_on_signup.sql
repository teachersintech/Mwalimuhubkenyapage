-- Mwalimu Hub Kenya — Migration 007: Member Telephone Capture on Signup & Newsletter Sync
-- Ensures new member signups store telephone numbers cleanly in profiles and sync newsletter preferences.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_name text;
  derived_phone text;
  derived_lang text;
begin
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'member@mwalimuhub.org'), '@', 1)
  );
  derived_phone := nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), 32), '');
  derived_lang := case
    when (new.raw_user_meta_data ->> 'preferred_language') = 'sw' then 'sw'
    else 'en'
  end;

  insert into public.profiles (id, full_name, email, phone, preferred_language)
  values (
    new.id,
    left(derived_name, 140),
    lower(coalesce(new.email, new.id::text || '@users.mwalimuhub.local')),
    derived_phone,
    derived_lang
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name),
        phone = coalesce(nullif(public.profiles.phone, ''), excluded.phone);

  insert into public.user_roles (user_id, role)
  values (new.id, 'member')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

-- Allows authenticated member to sync their own newsletter preference cleanly across profiles and newsletter_subscribers
create or replace function public.sync_member_newsletter_preference(
  p_subscribed boolean,
  p_language text default 'en'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_lang text := case when p_language = 'sw' then 'sw' else 'en' end;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select email into v_email from public.profiles where id = v_uid;
  if v_email is null then
    raise exception 'Profile not found';
  end if;

  update public.profiles
  set newsletter_subscribed = coalesce(p_subscribed, false),
      preferred_language = v_lang
  where id = v_uid;

  if coalesce(p_subscribed, false) then
    insert into public.newsletter_subscribers (
      email,
      user_id,
      preferred_language,
      consent_given,
      status,
      unsubscribed_at
    )
    values (
      lower(v_email),
      v_uid,
      v_lang,
      true,
      'active',
      null
    )
    on conflict (email) do update
      set user_id = v_uid,
          preferred_language = excluded.preferred_language,
          consent_given = true,
          status = 'active',
          unsubscribed_at = null;
  else
    update public.newsletter_subscribers
    set status = 'unsubscribed',
        user_id = coalesce(user_id, v_uid),
        unsubscribed_at = now()
    where lower(email) = lower(v_email) or user_id = v_uid;
  end if;
end;
$$;

revoke all on function public.sync_member_newsletter_preference(boolean, text) from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.sync_member_newsletter_preference(boolean, text) to authenticated;
  end if;
end;
$$;
