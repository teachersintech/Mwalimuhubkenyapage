-- Mwalimu Hub Kenya — Migration 010: Phase 8 Communications, Contact Triage, Newsletter Consent & Campaigns
-- Additive, non-destructive enhancements across contact_messages, newsletter_subscribers, newsletter_campaigns, and registrations.

-- 1. Contact Messages: Enquiry triage notes & timestamps
alter table public.contact_messages
  add column if not exists preferred_language text not null default 'en',
  add column if not exists admin_notes text,
  add column if not exists replied_at timestamptz,
  add column if not exists resolved_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.contact_messages'::regclass
      and conname = 'contact_messages_preferred_language_check'
  ) then
    alter table public.contact_messages
      add constraint contact_messages_preferred_language_check
      check (preferred_language in ('en', 'sw'));
  end if;
end;
$$;

-- Lock down admin-managed columns on anonymous/public inserts
drop policy if exists contact_messages_public_insert on public.contact_messages;
create policy contact_messages_public_insert on public.contact_messages
  for insert with check (
    status = 'unread'
    and assigned_to is null
    and admin_notes is null
    and replied_at is null
    and resolved_at is null
    and char_length(trim(name)) between 2 and 140
    and char_length(trim(email)) between 5 and 254
    and char_length(trim(subject)) between 2 and 200
    and char_length(trim(message)) between 10 and 4000
  );

-- 2. Newsletter Subscribers: Consent audit metadata & delivery tracking
alter table public.newsletter_subscribers
  add column if not exists consent_timestamp timestamptz not null default now(),
  add column if not exists consent_source text not null default 'website-form',
  add column if not exists confirmation_sent_at timestamptz,
  add column if not exists last_email_error text;

drop policy if exists newsletter_subscribers_public_insert on public.newsletter_subscribers;
create policy newsletter_subscribers_public_insert on public.newsletter_subscribers
  for insert with check (
    consent_given = true
    and status = 'active'
    and unsubscribed_at is null
    and confirmation_sent_at is null
    and last_email_error is null
    and char_length(trim(email)) between 5 and 254
    and (user_id is null or user_id = auth.uid())
  );

-- 3. Newsletter Campaigns: Segmentation & confirmed provider delivery metrics
alter table public.newsletter_campaigns
  add column if not exists target_language text not null default 'all',
  add column if not exists sent_count integer not null default 0,
  add column if not exists failed_count integer not null default 0,
  add column if not exists last_error text,
  add column if not exists provider_message_ids jsonb not null default '[]'::jsonb,
  add column if not exists sent_by uuid references public.profiles(id) on delete set null;

do $$
declare
  cname text;
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.newsletter_campaigns'::regclass
      and conname = 'newsletter_campaigns_target_language_check'
  ) then
    alter table public.newsletter_campaigns
      add constraint newsletter_campaigns_target_language_check
      check (target_language in ('all', 'en', 'sw'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.newsletter_campaigns'::regclass
      and conname = 'newsletter_campaigns_sent_count_check'
  ) then
    alter table public.newsletter_campaigns
      add constraint newsletter_campaigns_sent_count_check
      check (sent_count >= 0 and failed_count >= 0);
  end if;

  for cname in
    select conname
    from pg_constraint
    where conrelid = 'public.newsletter_campaigns'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ~* '\mstatus\M'
  loop
    execute format('alter table public.newsletter_campaigns drop constraint %I;', cname);
  end loop;

  alter table public.newsletter_campaigns
    add constraint newsletter_campaigns_status_check
    check (status in ('draft', 'scheduled', 'failed', 'sent'));
end;
$$;

-- 4. Registrations: Track transactional registration & payment confirmation email delivery
alter table public.registrations
  add column if not exists registration_email_sent_at timestamptz,
  add column if not exists payment_email_sent_at timestamptz;

-- 5. Update sync_member_newsletter_preference to record dashboard consent metadata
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
      consent_timestamp,
      consent_source,
      status,
      unsubscribed_at
    )
    values (
      lower(v_email),
      v_uid,
      v_lang,
      true,
      now(),
      'member-dashboard',
      'active',
      null
    )
    on conflict (email) do update
      set user_id = v_uid,
          preferred_language = excluded.preferred_language,
          consent_given = true,
          consent_timestamp = now(),
          consent_source = 'member-dashboard',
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

-- 6. Service-role-only unsubscribe helper (invoked exclusively by cryptographically signed Edge Function)
create or replace function public.apply_verified_newsletter_unsubscribe(
  p_email text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_sub_id uuid;
  v_lang text := 'en';
  v_prev_status text;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Only trusted server dispatchers may process tokenised unsubscribe requests';
  end if;

  if v_email = '' or position('@' in v_email) = 0 then
    raise exception 'Valid email address is required';
  end if;

  select id, preferred_language, status
    into v_sub_id, v_lang, v_prev_status
  from public.newsletter_subscribers
  where lower(email) = v_email
  limit 1;

  if v_sub_id is not null then
    update public.newsletter_subscribers
    set status = 'unsubscribed',
        unsubscribed_at = coalesce(unsubscribed_at, now())
    where id = v_sub_id;
  end if;

  update public.profiles
  set newsletter_subscribed = false
  where lower(email) = v_email;

  if v_sub_id is not null then
    perform public.log_activity(
      null,
      'newsletter_unsubscribed',
      'newsletter_subscribers',
      v_sub_id::text,
      jsonb_build_object('previous_status', v_prev_status)
    );
  end if;

  return jsonb_build_object(
    'unsubscribed', true,
    'found', v_sub_id is not null,
    'preferred_language', coalesce(v_lang, 'en'),
    'already_unsubscribed', v_prev_status = 'unsubscribed'
  );
end;
$$;

revoke all on function public.apply_verified_newsletter_unsubscribe(text) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.apply_verified_newsletter_unsubscribe(text) to service_role;
  end if;
end;
$$;
