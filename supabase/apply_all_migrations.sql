-- =============================================================================
-- MWALIMU HUB KENYA — COMPLETE CONSOLIDATED DATABASE SCHEMA & CMS ACTIVATION
-- Project: https://twzvgycrqsydrifzvhtu.supabase.co
-- Initial Owner: hartglobalfoundation@gmail.com
-- Repeatable, non-destructive setup combining migrations 001 through 012.
-- Paste into Supabase Dashboard -> SQL Editor -> Run.
-- =============================================================================
-- >>> BEGIN 001_initial_schema.sql >>>
-- Mwalimu Hub Kenya — Phase 1 Relational PostgreSQL / Supabase Schema Blueprint
-- Covers all 22 core entities, bilingual EN/SW fields, foreign keys, indexes, and RLS enablement.
-- Do not run with hardcoded credentials; deploy via Supabase CLI / migrations once project is linked.

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pgcrypto') then
    create extension if not exists "pgcrypto";
  end if;
end;
$$;

-- 1. Profiles & Roles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'sw')),
  newsletter_subscribed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('member', 'organiser', 'editor', 'admin')),
  assigned_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- 2. Site Settings & CMS Pages
create table if not exists public.site_settings (
  id text primary key default 'public',
  organisation_name text not null default 'Mwalimu Hub Kenya',
  tagline_en text not null,
  tagline_sw text not null,
  support_message_en text,
  support_message_sw text,
  logo_url text,
  external_platform_url text,
  contact_email text,
  contact_phone text,
  location_en text,
  location_sw text,
  social_links jsonb not null default '{}'::jsonb,
  seo_settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_en text not null,
  title_sw text not null,
  body_en text not null,
  body_sw text not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_placeholder boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  role_en text not null,
  role_sw text not null,
  bio_en text,
  bio_sw text,
  photo_url text,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  is_placeholder boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.programmes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null check (category in ('teacher-development', 'digital-education', 'innovation', 'collaboration')),
  title_en text not null,
  title_sw text not null,
  summary_en text not null,
  summary_sw text not null,
  description_en text,
  description_sw text,
  image_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_placeholder boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description_en text,
  description_sw text,
  logo_url text,
  website_url text,
  verified boolean not null default false,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Events, Ticketing & Check-ins
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_en text not null,
  title_sw text not null,
  description_en text not null,
  description_sw text not null,
  organiser_name text not null default 'Mwalimu Hub Kenya',
  partner_id uuid references public.partners(id) on delete set null,
  category text not null,
  format text not null check (format in ('physical', 'virtual', 'hybrid')),
  start_at timestamptz not null,
  end_at timestamptz,
  registration_deadline timestamptz,
  venue_en text,
  venue_sw text,
  agenda_en jsonb not null default '[]'::jsonb,
  agenda_sw jsonb not null default '[]'::jsonb,
  image_url text,
  capacity integer not null default 0 check (capacity >= 0),
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published', 'archived')),
  scheduled_publish_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name_en text not null,
  name_sw text not null,
  tier text not null check (tier in ('free', 'early-bird', 'standard', 'vip', 'group')),
  price_kes numeric(12, 2) not null default 0 check (price_kes >= 0),
  quantity_total integer not null check (quantity_total >= 0),
  quantity_sold integer not null default 0 check (quantity_sold >= 0),
  sales_end_at timestamptz,
  status text not null default 'active' check (status in ('active', 'paused', 'sold-out')),
  created_at timestamptz not null default now()
);

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  ticket_type_id uuid not null references public.ticket_types(id) on delete restrict,
  quantity integer not null check (quantity >= 1),
  total_amount_kes numeric(12, 2) not null check (total_amount_kes >= 0),
  payment_status text not null check (payment_status in ('free', 'pending', 'paid', 'failed', 'refunded')),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  provider text not null check (provider in ('mpesa', 'card', 'free')),
  provider_reference text not null unique,
  amount_kes numeric(12, 2) not null check (amount_kes >= 0),
  currency text not null default 'KES',
  status text not null check (status in ('initiated', 'confirmed', 'failed', 'refunded')),
  raw_callback jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete restrict,
  event_id uuid not null references public.events(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  ticket_code text not null unique,
  token_hash text not null unique,
  attendee_name text not null,
  ticket_category text not null,
  payment_status text not null check (payment_status in ('free', 'paid', 'unpaid', 'refunded')),
  check_in_status text not null default 'unused' check (check_in_status in ('unused', 'checked-in', 'cancelled')),
  checked_in_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete restrict,
  event_id uuid not null references public.events(id) on delete restrict,
  operator_id uuid not null references public.profiles(id) on delete restrict,
  result text not null check (result in ('valid', 'already-used', 'cancelled', 'unpaid', 'invalid')),
  scanned_at timestamptz not null default now()
);

-- 4. Editorial, Opportunities, Resources & Community
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null check (category in ('news', 'notice', 'insight', 'announcement')),
  title_en text not null,
  title_sw text not null,
  excerpt_en text not null,
  excerpt_sw text not null,
  body_en text not null,
  body_sw text not null,
  image_url text,
  published_at timestamptz,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  opportunity_type text not null check (opportunity_type in ('call', 'vacancy', 'scholarship', 'partnership')),
  title_en text not null,
  title_sw text not null,
  summary_en text not null,
  summary_sw text not null,
  deadline date not null,
  external_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null check (category in ('publication', 'report', 'guide', 'learning-material')),
  title_en text not null,
  title_sw text not null,
  description_en text not null,
  description_sw text not null,
  file_url text,
  file_type text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  author_role_en text not null,
  author_role_sw text not null,
  organisation text,
  quote_en text not null,
  quote_sw text not null,
  photo_url text,
  approved boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

-- 5. Communications, Media & Audit Logs
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  status text not null default 'unread' check (status in ('unread', 'read', 'resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'sw')),
  consent_given boolean not null default false,
  status text not null default 'active' check (status in ('active', 'unsubscribed')),
  created_at timestamptz not null default now()
);

create table if not exists public.newsletter_campaigns (
  id uuid primary key default gen_random_uuid(),
  subject_en text not null,
  subject_sw text not null,
  body_en text not null,
  body_sw text not null,
  status text not null default 'draft' check (status in ('draft', 'sent')),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  url text not null,
  media_type text not null check (media_type in ('image', 'video', 'document')),
  alt_en text,
  alt_sw text,
  caption_en text,
  caption_sw text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_events_status_start on public.events (status, start_at);
create index if not exists idx_registrations_user on public.registrations (user_id, created_at desc);
create index if not exists idx_tickets_user on public.tickets (user_id);
create index if not exists idx_articles_status_pub on public.articles (status, published_at desc);

-- Enable Row Level Security across all tables
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.site_settings enable row level security;
alter table public.pages enable row level security;
alter table public.team_members enable row level security;
alter table public.programmes enable row level security;
alter table public.partners enable row level security;
alter table public.events enable row level security;
alter table public.ticket_types enable row level security;
alter table public.registrations enable row level security;
alter table public.payments enable row level security;
alter table public.tickets enable row level security;
alter table public.check_ins enable row level security;
alter table public.articles enable row level security;
alter table public.opportunities enable row level security;
alter table public.resources enable row level security;
alter table public.testimonials enable row level security;
alter table public.contact_messages enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.newsletter_campaigns enable row level security;
alter table public.media enable row level security;
alter table public.activity_logs enable row level security;
-- <<< END 001_initial_schema.sql <<<


-- >>> BEGIN 002_schema_refinements_and_indexes.sql >>>
-- Mwalimu Hub Kenya — Migration 002: Non-Destructive Schema Refinements, Timestamps & Search Indexes
-- Additive only: uses ADD COLUMN IF NOT EXISTS and CREATE INDEX IF NOT EXISTS to avoid destructive changes.

-- 1. Timestamp trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Non-destructive column additions for operational & bilingual completeness
alter table public.events
  add column if not exists organiser_id uuid references public.profiles(id) on delete set null,
  add column if not exists partner_name text,
  add column if not exists registered_count integer not null default 0 check (registered_count >= 0),
  add column if not exists ticket_summary_en text,
  add column if not exists ticket_summary_sw text,
  add column if not exists is_placeholder boolean not null default false;

alter table public.ticket_types
  add column if not exists updated_at timestamptz not null default now();

alter table public.articles
  add column if not exists author_id uuid references public.profiles(id) on delete set null,
  add column if not exists scheduled_publish_at timestamptz,
  add column if not exists is_placeholder boolean not null default false;

alter table public.opportunities
  add column if not exists details_en text,
  add column if not exists details_sw text,
  add column if not exists is_placeholder boolean not null default false;

alter table public.resources
  add column if not exists storage_bucket text,
  add column if not exists storage_path text,
  add column if not exists is_public boolean not null default true,
  add column if not exists is_placeholder boolean not null default false;

alter table public.testimonials
  add column if not exists user_id uuid references public.profiles(id) on delete set null,
  add column if not exists is_placeholder boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

alter table public.contact_messages
  add column if not exists assigned_to uuid references public.profiles(id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

alter table public.newsletter_subscribers
  add column if not exists user_id uuid references public.profiles(id) on delete set null,
  add column if not exists unsubscribed_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

alter table public.newsletter_campaigns
  add column if not exists created_by uuid references public.profiles(id) on delete set null,
  add column if not exists recipient_count integer not null default 0 check (recipient_count >= 0),
  add column if not exists updated_at timestamptz not null default now();

alter table public.media
  add column if not exists storage_bucket text not null default 'public-media',
  add column if not exists storage_path text,
  add column if not exists is_public boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

alter table public.tickets
  add column if not exists checked_in_by uuid references public.profiles(id) on delete set null,
  add column if not exists qr_storage_path text,
  add column if not exists updated_at timestamptz not null default now();

-- 3. Automatic updated_at triggers across all mutable tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles',
    'site_settings',
    'pages',
    'team_members',
    'programmes',
    'partners',
    'events',
    'ticket_types',
    'registrations',
    'payments',
    'tickets',
    'articles',
    'opportunities',
    'resources',
    'testimonials',
    'contact_messages',
    'newsletter_subscribers',
    'newsletter_campaigns',
    'media'
  ]
  loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at();',
      tbl,
      tbl
    );
  end loop;
end;
$$;

-- 4. Indexes for frequently searched & filtered fields across all 22 tables
create index if not exists idx_profiles_email on public.profiles (email);
create index if not exists idx_user_roles_user_role on public.user_roles (user_id, role);
create index if not exists idx_pages_slug_status on public.pages (slug, status);
create index if not exists idx_team_members_status_order on public.team_members (status, sort_order);
create index if not exists idx_programmes_status_category on public.programmes (status, category);
create index if not exists idx_partners_status_verified_order on public.partners (status, verified, sort_order);

create index if not exists idx_events_featured_status on public.events (featured, status, start_at);
create index if not exists idx_events_category_format on public.events (category, format);
create index if not exists idx_events_slug on public.events (slug);

create index if not exists idx_ticket_types_event_status on public.ticket_types (event_id, status);
create index if not exists idx_registrations_event_status on public.registrations (event_id, status);
create index if not exists idx_registrations_payment_status on public.registrations (payment_status);

create index if not exists idx_payments_registration on public.payments (registration_id);
create index if not exists idx_payments_user_status on public.payments (user_id, status, created_at desc);
create index if not exists idx_payments_provider_ref on public.payments (provider, provider_reference);

create index if not exists idx_tickets_event_checkin on public.tickets (event_id, check_in_status);
create index if not exists idx_tickets_registration on public.tickets (registration_id);
create index if not exists idx_tickets_code on public.tickets (ticket_code);
create index if not exists idx_tickets_token_hash on public.tickets (token_hash);

create index if not exists idx_check_ins_ticket_time on public.check_ins (ticket_id, scanned_at desc);
create index if not exists idx_check_ins_event_time on public.check_ins (event_id, scanned_at desc);
create index if not exists idx_check_ins_operator on public.check_ins (operator_id);

create index if not exists idx_articles_category_status on public.articles (category, status, published_at desc);
create index if not exists idx_articles_slug on public.articles (slug);
create index if not exists idx_opportunities_status_deadline on public.opportunities (status, deadline);
create index if not exists idx_opportunities_type_status on public.opportunities (opportunity_type, status);
create index if not exists idx_resources_status_category on public.resources (status, category);
create index if not exists idx_testimonials_status_approved on public.testimonials (status, approved);

create index if not exists idx_contact_messages_status_created on public.contact_messages (status, created_at desc);
create index if not exists idx_newsletter_subscribers_status_lang on public.newsletter_subscribers (status, preferred_language);
create index if not exists idx_newsletter_campaigns_status_created on public.newsletter_campaigns (status, created_at desc);
create index if not exists idx_media_type_public on public.media (media_type, is_public, created_at desc);
create index if not exists idx_activity_logs_entity on public.activity_logs (entity_type, entity_id, created_at desc);
create index if not exists idx_activity_logs_actor on public.activity_logs (actor_id, created_at desc);
-- <<< END 002_schema_refinements_and_indexes.sql <<<


-- >>> BEGIN 003_auth_roles_and_rls.sql >>>
-- Mwalimu Hub Kenya — Migration 003: Auth Provisioning, Role Guards & Comprehensive Row Level Security
-- Enforces least-privilege access across anon, authenticated members, organisers, editors, and admins.

-- 1. Role Check Helpers (SECURITY DEFINER with explicit search_path to avoid RLS recursion)
create or replace function public.has_role(target_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = target_role
  );
$$;

create or replace function public.has_any_role(target_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = any(target_roles)
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_role('admin');
$$;

create or replace function public.is_editorial_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_any_role(array['admin', 'editor']);
$$;

create or replace function public.is_event_operator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_any_role(array['admin', 'organiser']);
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_any_role(array['admin', 'editor', 'organiser']);
$$;

-- 2. Automatic Profile & Default 'member' Role Creation on Supabase Auth Signup
-- Ignores any untrusted role claims from user_metadata; every new signup starts strictly as 'member'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_name text;
  derived_lang text;
begin
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'member@mwalimuhub.org'), '@', 1)
  );
  derived_lang := case
    when (new.raw_user_meta_data ->> 'preferred_language') = 'sw' then 'sw'
    else 'en'
  end;

  insert into public.profiles (id, full_name, email, preferred_language)
  values (
    new.id,
    left(derived_name, 140),
    lower(coalesce(new.email, new.id::text || '@users.mwalimuhub.local')),
    derived_lang
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name);

  insert into public.user_roles (user_id, role)
  values (new.id, 'member')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'auth' and table_name = 'users') then
    execute 'drop trigger if exists on_auth_user_created on auth.users';
    execute 'create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user()';
  end if;
end;
$$;

-- 3. Role Assignment Protection Trigger (prevents privilege escalation or orphan admin deletion)
create or replace function public.guard_user_role_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  remaining_admins integer;
begin
  -- Allow database superuser / service_role / bootstrap handle_new_user assigning 'member'
  if current_user in ('postgres', 'supabase_admin', 'service_role') then
    return coalesce(new, old);
  end if;

  if not public.is_admin() then
    raise exception 'Only authorised administrators can modify user roles';
  end if;

  if tg_op = 'DELETE' and old.role = 'admin' then
    select count(*) into remaining_admins
    from public.user_roles
    where role = 'admin' and id <> old.id;
    if remaining_admins = 0 then
      raise exception 'Cannot revoke the final remaining administrator role';
    end if;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_guard_user_roles on public.user_roles;
create trigger trg_guard_user_roles
  before insert or update or delete on public.user_roles
  for each row execute function public.guard_user_role_mutation();

-- 4. Ensure RLS is enabled on all 22 tables
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.site_settings enable row level security;
alter table public.pages enable row level security;
alter table public.team_members enable row level security;
alter table public.programmes enable row level security;
alter table public.partners enable row level security;
alter table public.events enable row level security;
alter table public.ticket_types enable row level security;
alter table public.registrations enable row level security;
alter table public.payments enable row level security;
alter table public.tickets enable row level security;
alter table public.check_ins enable row level security;
alter table public.articles enable row level security;
alter table public.opportunities enable row level security;
alter table public.resources enable row level security;
alter table public.testimonials enable row level security;
alter table public.contact_messages enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.newsletter_campaigns enable row level security;
alter table public.media enable row level security;
alter table public.activity_logs enable row level security;

-- 5. Row Level Security Policies

-- PROFILES: Members read/update own profile; Admins read all
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own_or_admin on public.profiles;
create policy profiles_update_own_or_admin on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- USER_ROLES: Users read own roles; ONLY admins can read all / assign / update / revoke
drop policy if exists user_roles_select_own_or_admin on public.user_roles;
create policy user_roles_select_own_or_admin on public.user_roles
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists user_roles_insert_admin_only on public.user_roles;
create policy user_roles_insert_admin_only on public.user_roles
  for insert with check (public.is_admin());

drop policy if exists user_roles_update_admin_only on public.user_roles;
create policy user_roles_update_admin_only on public.user_roles
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists user_roles_delete_admin_only on public.user_roles;
create policy user_roles_delete_admin_only on public.user_roles
  for delete using (public.is_admin());

-- SITE_SETTINGS: Public reads 'public' row; Admin manages
drop policy if exists site_settings_public_read on public.site_settings;
create policy site_settings_public_read on public.site_settings
  for select using (id = 'public' or public.is_admin());

drop policy if exists site_settings_admin_write on public.site_settings;
create policy site_settings_admin_write on public.site_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- PAGES: Public reads published only; Editorial staff read/write; Admin deletes
drop policy if exists pages_select_published_or_editorial on public.pages;
create policy pages_select_published_or_editorial on public.pages
  for select using (status = 'published' or public.is_editorial_staff());

drop policy if exists pages_insert_editorial on public.pages;
create policy pages_insert_editorial on public.pages
  for insert with check (public.is_editorial_staff());

drop policy if exists pages_update_editorial on public.pages;
create policy pages_update_editorial on public.pages
  for update using (public.is_editorial_staff()) with check (public.is_editorial_staff());

drop policy if exists pages_delete_admin on public.pages;
create policy pages_delete_admin on public.pages
  for delete using (public.is_admin());

-- TEAM_MEMBERS: Public reads published only; Admin full CRUD
drop policy if exists team_members_select_published_or_admin on public.team_members;
create policy team_members_select_published_or_admin on public.team_members
  for select using (status = 'published' or public.is_admin());

drop policy if exists team_members_admin_write on public.team_members;
create policy team_members_admin_write on public.team_members
  for all using (public.is_admin()) with check (public.is_admin());

-- PROGRAMMES: Public reads published only; Editorial staff manage; Admin deletes
drop policy if exists programmes_select_published_or_editorial on public.programmes;
create policy programmes_select_published_or_editorial on public.programmes
  for select using (status = 'published' or public.is_editorial_staff());

drop policy if exists programmes_insert_editorial on public.programmes;
create policy programmes_insert_editorial on public.programmes
  for insert with check (public.is_editorial_staff());

drop policy if exists programmes_update_editorial on public.programmes;
create policy programmes_update_editorial on public.programmes
  for update using (public.is_editorial_staff()) with check (public.is_editorial_staff());

drop policy if exists programmes_delete_admin on public.programmes;
create policy programmes_delete_admin on public.programmes
  for delete using (public.is_admin());

-- PARTNERS: Public reads ONLY published AND verified partners; Admin manages
drop policy if exists partners_select_verified_or_admin on public.partners;
create policy partners_select_verified_or_admin on public.partners
  for select using ((status = 'published' and verified = true) or public.is_admin());

drop policy if exists partners_admin_write on public.partners;
create policy partners_admin_write on public.partners
  for all using (public.is_admin()) with check (public.is_admin());

-- EVENTS: Public reads published (or elapsed scheduled); Organisers & Admins manage
drop policy if exists events_select_published_or_operators on public.events;
create policy events_select_published_or_operators on public.events
  for select using (
    status = 'published'
    or (status = 'scheduled' and scheduled_publish_at is not null and scheduled_publish_at <= now())
    or public.is_event_operator()
  );

drop policy if exists events_insert_operators on public.events;
create policy events_insert_operators on public.events
  for insert with check (public.is_event_operator());

drop policy if exists events_update_operators on public.events;
create policy events_update_operators on public.events
  for update using (public.is_event_operator()) with check (public.is_event_operator());

drop policy if exists events_delete_admin on public.events;
create policy events_delete_admin on public.events
  for delete using (public.is_admin());

-- TICKET_TYPES: Public reads ticket tiers only for published parent events; Organisers & Admins manage
drop policy if exists ticket_types_select_published_or_operators on public.ticket_types;
create policy ticket_types_select_published_or_operators on public.ticket_types
  for select using (
    exists (
      select 1 from public.events e
      where e.id = ticket_types.event_id
        and (
          e.status = 'published'
          or (e.status = 'scheduled' and e.scheduled_publish_at is not null and e.scheduled_publish_at <= now())
        )
    )
    or public.is_event_operator()
  );

drop policy if exists ticket_types_insert_operators on public.ticket_types;
create policy ticket_types_insert_operators on public.ticket_types
  for insert with check (public.is_event_operator());

drop policy if exists ticket_types_update_operators on public.ticket_types;
create policy ticket_types_update_operators on public.ticket_types
  for update using (public.is_event_operator()) with check (public.is_event_operator());

drop policy if exists ticket_types_delete_admin on public.ticket_types;
create policy ticket_types_delete_admin on public.ticket_types
  for delete using (public.is_admin());

-- REGISTRATIONS: Members read own; Organisers & Admins read; mutations go through RPC / Admin
drop policy if exists registrations_select_own_or_operator on public.registrations;
create policy registrations_select_own_or_operator on public.registrations
  for select using (user_id = auth.uid() or public.is_event_operator());

drop policy if exists registrations_admin_write on public.registrations;
create policy registrations_admin_write on public.registrations
  for all using (public.is_admin()) with check (public.is_admin());

-- PAYMENTS: Members read own; ONLY Admins read all or write (or verified Edge Function service_role)
drop policy if exists payments_select_own_or_admin on public.payments;
create policy payments_select_own_or_admin on public.payments
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists payments_admin_write on public.payments;
create policy payments_admin_write on public.payments
  for all using (public.is_admin()) with check (public.is_admin());

-- TICKETS: Members read own; Organisers & Admins read; mutations exclusively via backend RPC / Admin
drop policy if exists tickets_select_own_or_operator on public.tickets;
create policy tickets_select_own_or_operator on public.tickets
  for select using (user_id = auth.uid() or public.is_event_operator());

drop policy if exists tickets_admin_write on public.tickets;
create policy tickets_admin_write on public.tickets
  for all using (public.is_admin()) with check (public.is_admin());

-- CHECK_INS: Event operators & ticket owners can read; Event operators can record; immutable (no update/delete)
drop policy if exists check_ins_select_operator_or_owner on public.check_ins;
create policy check_ins_select_operator_or_owner on public.check_ins
  for select using (
    public.is_event_operator()
    or exists (
      select 1 from public.tickets t
      where t.id = check_ins.ticket_id and t.user_id = auth.uid()
    )
  );

drop policy if exists check_ins_insert_operator on public.check_ins;
create policy check_ins_insert_operator on public.check_ins
  for insert with check (public.is_event_operator() and operator_id = auth.uid());

-- ARTICLES: Public reads published (or elapsed scheduled); Editorial staff manage; Admin deletes
drop policy if exists articles_select_published_or_editorial on public.articles;
create policy articles_select_published_or_editorial on public.articles
  for select using (
    status = 'published'
    or (status = 'scheduled' and scheduled_publish_at is not null and scheduled_publish_at <= now())
    or public.is_editorial_staff()
  );

drop policy if exists articles_insert_editorial on public.articles;
create policy articles_insert_editorial on public.articles
  for insert with check (public.is_editorial_staff());

drop policy if exists articles_update_editorial on public.articles;
create policy articles_update_editorial on public.articles
  for update using (public.is_editorial_staff()) with check (public.is_editorial_staff());

drop policy if exists articles_delete_admin on public.articles;
create policy articles_delete_admin on public.articles
  for delete using (public.is_admin());

-- OPPORTUNITIES: Public reads published only; Editorial staff manage; Admin deletes
drop policy if exists opportunities_select_published_or_editorial on public.opportunities;
create policy opportunities_select_published_or_editorial on public.opportunities
  for select using (status = 'published' or public.is_editorial_staff());

drop policy if exists opportunities_insert_editorial on public.opportunities;
create policy opportunities_insert_editorial on public.opportunities
  for insert with check (public.is_editorial_staff());

drop policy if exists opportunities_update_editorial on public.opportunities;
create policy opportunities_update_editorial on public.opportunities
  for update using (public.is_editorial_staff()) with check (public.is_editorial_staff());

drop policy if exists opportunities_delete_admin on public.opportunities;
create policy opportunities_delete_admin on public.opportunities
  for delete using (public.is_admin());

-- RESOURCES: Public reads published only; Editorial staff manage; Admin deletes
drop policy if exists resources_select_published_or_editorial on public.resources;
create policy resources_select_published_or_editorial on public.resources
  for select using (status = 'published' or public.is_editorial_staff());

drop policy if exists resources_insert_editorial on public.resources;
create policy resources_insert_editorial on public.resources
  for insert with check (public.is_editorial_staff());

drop policy if exists resources_update_editorial on public.resources;
create policy resources_update_editorial on public.resources
  for update using (public.is_editorial_staff()) with check (public.is_editorial_staff());

drop policy if exists resources_delete_admin on public.resources;
create policy resources_delete_admin on public.resources
  for delete using (public.is_admin());

-- TESTIMONIALS: Public reads ONLY published AND approved; Authenticated members can submit unapproved drafts; Editorial moderates
drop policy if exists testimonials_select_approved_or_editorial on public.testimonials;
create policy testimonials_select_approved_or_editorial on public.testimonials
  for select using (
    (status = 'published' and approved = true)
    or user_id = auth.uid()
    or public.is_editorial_staff()
  );

drop policy if exists testimonials_insert_member_draft on public.testimonials;
create policy testimonials_insert_member_draft on public.testimonials
  for insert with check (
    (
      auth.uid() is not null
      and status = 'draft'
      and approved = false
      and (user_id is null or user_id = auth.uid())
    )
    or public.is_editorial_staff()
  );

drop policy if exists testimonials_update_editorial on public.testimonials;
create policy testimonials_update_editorial on public.testimonials
  for update using (public.is_editorial_staff()) with check (public.is_editorial_staff());

drop policy if exists testimonials_delete_admin on public.testimonials;
create policy testimonials_delete_admin on public.testimonials
  for delete using (public.is_admin());

-- CONTACT_MESSAGES: Public can submit validated unread enquiry; ONLY Admin can read/update/delete
drop policy if exists contact_messages_public_insert on public.contact_messages;
create policy contact_messages_public_insert on public.contact_messages
  for insert with check (
    status = 'unread'
    and assigned_to is null
    and char_length(trim(name)) between 2 and 140
    and char_length(trim(email)) between 5 and 254
    and char_length(trim(subject)) between 2 and 200
    and char_length(trim(message)) between 10 and 4000
  );

drop policy if exists contact_messages_admin_read_write on public.contact_messages;
create policy contact_messages_admin_read_write on public.contact_messages
  for select using (public.is_admin());

drop policy if exists contact_messages_admin_update on public.contact_messages;
create policy contact_messages_admin_update on public.contact_messages
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists contact_messages_admin_delete on public.contact_messages;
create policy contact_messages_admin_delete on public.contact_messages
  for delete using (public.is_admin());

-- NEWSLETTER_SUBSCRIBERS: Public can subscribe with explicit consent; ONLY Admin can read/manage list
drop policy if exists newsletter_subscribers_public_insert on public.newsletter_subscribers;
create policy newsletter_subscribers_public_insert on public.newsletter_subscribers
  for insert with check (
    consent_given = true
    and status = 'active'
    and char_length(trim(email)) between 5 and 254
    and (user_id is null or user_id = auth.uid())
  );

drop policy if exists newsletter_subscribers_admin_read on public.newsletter_subscribers;
create policy newsletter_subscribers_admin_read on public.newsletter_subscribers
  for select using (
    public.is_admin()
    or (auth.uid() is not null and user_id = auth.uid())
  );

drop policy if exists newsletter_subscribers_admin_update on public.newsletter_subscribers;
create policy newsletter_subscribers_admin_update on public.newsletter_subscribers
  for update using (public.is_admin() or (auth.uid() is not null and user_id = auth.uid()))
  with check (public.is_admin() or (auth.uid() is not null and user_id = auth.uid()));

drop policy if exists newsletter_subscribers_admin_delete on public.newsletter_subscribers;
create policy newsletter_subscribers_admin_delete on public.newsletter_subscribers
  for delete using (public.is_admin());

-- NEWSLETTER_CAMPAIGNS: Admin-only governance
drop policy if exists newsletter_campaigns_admin_all on public.newsletter_campaigns;
create policy newsletter_campaigns_admin_all on public.newsletter_campaigns
  for all using (public.is_admin()) with check (public.is_admin());

-- MEDIA: Public reads public-marked assets; Editorial staff read/insert/update; Admin deletes
drop policy if exists media_select_public_or_editorial on public.media;
create policy media_select_public_or_editorial on public.media
  for select using (is_public = true or public.is_editorial_staff());

drop policy if exists media_insert_editorial on public.media;
create policy media_insert_editorial on public.media
  for insert with check (public.is_editorial_staff());

drop policy if exists media_update_editorial on public.media;
create policy media_update_editorial on public.media
  for update using (public.is_editorial_staff()) with check (public.is_editorial_staff());

drop policy if exists media_delete_admin on public.media;
create policy media_delete_admin on public.media
  for delete using (public.is_admin());

-- ACTIVITY_LOGS: Immutable audit log; Admin read only; no client updates/deletes
drop policy if exists activity_logs_admin_select on public.activity_logs;
create policy activity_logs_admin_select on public.activity_logs
  for select using (public.is_admin());

drop policy if exists activity_logs_admin_insert on public.activity_logs;
create policy activity_logs_admin_insert on public.activity_logs
  for insert with check (public.is_admin());
-- <<< END 003_auth_roles_and_rls.sql <<<


-- >>> BEGIN 004_storage_buckets_and_policies.sql >>>
-- Mwalimu Hub Kenya — Migration 004: Supabase Storage Buckets & Access Policies
-- Configures public media storage separately from private institutional documents and private ticket artifacts.

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'buckets'
  ) then
    -- 1. Public Media Bucket (logos, event banners, news imagery, team portraits)
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'public-media',
      'public-media',
      true,
      10485760,
      array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'video/mp4']
    )
    on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;

    -- 2. Private Documents Bucket (restricted institutional files, drafts, reports)
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'private-documents',
      'private-documents',
      false,
      20971520,
      array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/csv']
    )
    on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;

    -- 3. Private Tickets Bucket (generated PDF passes & QR payloads scoped per user UID folder)
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'private-tickets',
      'private-tickets',
      false,
      5242880,
      array['application/pdf', 'image/png']
    )
    on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;
  end if;
end;
$$;

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'objects'
  ) then
    begin
      -- Public Media: anyone can view; editorial staff can upload/update; admins can delete
      execute 'drop policy if exists storage_public_media_read on storage.objects';
      execute $p$
        create policy storage_public_media_read on storage.objects
          for select using (bucket_id = 'public-media')
      $p$;

      execute 'drop policy if exists storage_public_media_write on storage.objects';
      execute $p$
        create policy storage_public_media_write on storage.objects
          for insert with check (bucket_id = 'public-media' and public.is_editorial_staff())
      $p$;

      execute 'drop policy if exists storage_public_media_update on storage.objects';
      execute $p$
        create policy storage_public_media_update on storage.objects
          for update using (bucket_id = 'public-media' and public.is_editorial_staff())
          with check (bucket_id = 'public-media' and public.is_editorial_staff())
      $p$;

      execute 'drop policy if exists storage_public_media_delete on storage.objects';
      execute $p$
        create policy storage_public_media_delete on storage.objects
          for delete using (bucket_id = 'public-media' and public.is_admin())
      $p$;

      -- Private Documents: editorial staff & admins only (owner UID folder also readable if assigned)
      execute 'drop policy if exists storage_private_docs_read on storage.objects';
      execute $p$
        create policy storage_private_docs_read on storage.objects
          for select using (
            bucket_id = 'private-documents'
            and (
              public.is_editorial_staff()
              or (auth.uid() is not null and split_part(name, '/', 1) = auth.uid()::text)
            )
          )
      $p$;

      execute 'drop policy if exists storage_private_docs_write on storage.objects';
      execute $p$
        create policy storage_private_docs_write on storage.objects
          for insert with check (bucket_id = 'private-documents' and public.is_editorial_staff())
      $p$;

      execute 'drop policy if exists storage_private_docs_delete on storage.objects';
      execute $p$
        create policy storage_private_docs_delete on storage.objects
          for delete using (bucket_id = 'private-documents' and public.is_admin())
      $p$;

      -- Private Tickets: strictly owner (by leading UID path segment) or organiser/admin; no client writes
      execute 'drop policy if exists storage_private_tickets_read on storage.objects';
      execute $p$
        create policy storage_private_tickets_read on storage.objects
          for select using (
            bucket_id = 'private-tickets'
            and (
              public.is_event_operator()
              or (auth.uid() is not null and split_part(name, '/', 1) = auth.uid()::text)
            )
          )
      $p$;
    exception
      when insufficient_privilege then
        raise notice 'Skipping storage.objects policy update due to role ownership; configure via Supabase Storage UI if needed.';
    end;
  end if;
end;
$$;
-- <<< END 004_storage_buckets_and_policies.sql <<<


-- >>> BEGIN 005_ticketing_and_payment_functions.sql >>>
-- Mwalimu Hub Kenya — Migration 005: Secure Ticketing, Payment & Governance Functions
-- Centralizes atomic capacity locking, ticket issuance, payment confirmation, QR check-in, and role management.

-- 1. Internal Activity Logging Helper
create or replace function public.log_activity(
  p_actor_id uuid,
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
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
  values (p_actor_id, p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
end;
$$;

-- 2. Admin-Only Role Assignment & Revocation
create or replace function public.assign_user_role(
  p_target_user_id uuid,
  p_role text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Access denied: administrator role required';
  end if;

  if p_role not in ('member', 'organiser', 'editor', 'admin') then
    raise exception 'Invalid role: %', p_role;
  end if;

  insert into public.user_roles (user_id, role, assigned_by)
  values (p_target_user_id, p_role, auth.uid())
  on conflict (user_id, role) do nothing;

  perform public.log_activity(
    auth.uid(),
    'role_assigned',
    'user_roles',
    p_target_user_id::text,
    jsonb_build_object('role', p_role)
  );
end;
$$;

create or replace function public.revoke_user_role(
  p_target_user_id uuid,
  p_role text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Access denied: administrator role required';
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

-- 3. Atomic Event Registration & Free Ticket Issuance (Server-Derived Pricing & Stock Locking)
create or replace function public.create_event_registration(
  p_event_id uuid,
  p_ticket_type_id uuid,
  p_quantity integer,
  p_attendee_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_event public.events%rowtype;
  v_tier public.ticket_types%rowtype;
  v_total_amount numeric(12, 2);
  v_is_free boolean;
  v_reg_id uuid;
  v_clean_name text := left(trim(coalesce(p_attendee_name, '')), 140);
  v_idx integer;
  v_code text;
  v_token_hash text;
  v_issued_codes text[] := array[]::text[];
begin
  if v_user_id is null then
    raise exception 'Authentication required to register for events';
  end if;

  if p_quantity is null or p_quantity < 1 or p_quantity > 10 then
    raise exception 'Quantity must be between 1 and 10 tickets per registration';
  end if;

  if char_length(v_clean_name) < 2 then
    raise exception 'Valid attendee name is required';
  end if;

  -- Lock event and ticket tier rows to prevent concurrent overselling
  select * into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'Event not found';
  end if;

  if v_event.status <> 'published' then
    raise exception 'Event is not open for public registration';
  end if;

  if v_event.registration_deadline is not null and v_event.registration_deadline < now() then
    raise exception 'Event registration deadline has passed';
  end if;

  if v_event.capacity > 0 and (v_event.registered_count + p_quantity) > v_event.capacity then
    raise exception 'Insufficient event capacity remaining';
  end if;

  select * into v_tier
  from public.ticket_types
  where id = p_ticket_type_id and event_id = p_event_id
  for update;

  if not found then
    raise exception 'Ticket tier not found for this event';
  end if;

  if v_tier.status <> 'active' then
    raise exception 'Selected ticket tier is not currently available';
  end if;

  if v_tier.sales_end_at is not null and v_tier.sales_end_at < now() then
    raise exception 'Ticket sales window has closed for this tier';
  end if;

  if (v_tier.quantity_sold + p_quantity) > v_tier.quantity_total then
    raise exception 'Not enough tickets remaining in this tier';
  end if;

  v_total_amount := v_tier.price_kes * p_quantity;
  v_is_free := (v_tier.tier = 'free' or v_total_amount = 0);

  update public.ticket_types
  set quantity_sold = quantity_sold + p_quantity,
      status = case
        when (quantity_sold + p_quantity) >= quantity_total then 'sold-out'
        else status
      end
  where id = v_tier.id;

  update public.events
  set registered_count = registered_count + p_quantity
  where id = v_event.id;

  insert into public.registrations (
    event_id,
    user_id,
    ticket_type_id,
    quantity,
    total_amount_kes,
    payment_status,
    status
  )
  values (
    v_event.id,
    v_user_id,
    v_tier.id,
    p_quantity,
    v_total_amount,
    case when v_is_free then 'free' else 'pending' end,
    case when v_is_free then 'confirmed' else 'pending' end
  )
  returning id into v_reg_id;

  if v_is_free then
    for v_idx in 1..p_quantity loop
      v_code := 'MHK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
      v_token_hash := encode(sha256(convert_to(v_reg_id::text || ':' || v_code || ':' || gen_random_uuid()::text, 'UTF8')), 'hex');

      insert into public.tickets (
        registration_id,
        event_id,
        user_id,
        ticket_code,
        token_hash,
        attendee_name,
        ticket_category,
        payment_status,
        check_in_status
      )
      values (
        v_reg_id,
        v_event.id,
        v_user_id,
        v_code,
        v_token_hash,
        v_clean_name,
        v_tier.name_en,
        'free',
        'unused'
      );

      v_issued_codes := array_append(v_issued_codes, v_code);
    end loop;
  end if;

  perform public.log_activity(
    v_user_id,
    'registration_created',
    'registrations',
    v_reg_id::text,
    jsonb_build_object(
      'event_id', v_event.id,
      'quantity', p_quantity,
      'total_amount_kes', v_total_amount,
      'is_free', v_is_free
    )
  );

  return jsonb_build_object(
    'registration_id', v_reg_id,
    'status', case when v_is_free then 'confirmed' else 'pending' end,
    'payment_status', case when v_is_free then 'free' else 'pending' end,
    'total_amount_kes', v_total_amount,
    'ticket_codes', v_issued_codes
  );
end;
$$;

-- 4. Backend-Only Payment Settlement & Ticket Issuance (Callable Exclusively by Service Role / Postgres)
create or replace function public.confirm_payment_and_issue_tickets(
  p_registration_id uuid,
  p_provider text,
  p_provider_reference text,
  p_amount_kes numeric,
  p_raw_callback jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reg public.registrations%rowtype;
  v_tier public.ticket_types%rowtype;
  v_profile public.profiles%rowtype;
  v_existing_payment uuid;
  v_idx integer;
  v_code text;
  v_token_hash text;
  v_issued_codes text[] := array[]::text[];
begin
  if current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'Only trusted backend services may settle payments';
  end if;

  select id into v_existing_payment
  from public.payments
  where provider_reference = p_provider_reference
    and status = 'confirmed';

  if v_existing_payment is not null then
    return jsonb_build_object('idempotent', true, 'payment_id', v_existing_payment);
  end if;

  select * into v_reg
  from public.registrations
  where id = p_registration_id
  for update;

  if not found then
    raise exception 'Registration not found';
  end if;

  if p_amount_kes < v_reg.total_amount_kes then
    raise exception 'Paid amount is less than registration total';
  end if;

  select * into v_tier from public.ticket_types where id = v_reg.ticket_type_id;
  select * into v_profile from public.profiles where id = v_reg.user_id;

  insert into public.payments (
    registration_id,
    user_id,
    provider,
    provider_reference,
    amount_kes,
    currency,
    status,
    raw_callback
  )
  values (
    v_reg.id,
    v_reg.user_id,
    p_provider,
    p_provider_reference,
    p_amount_kes,
    'KES',
    'confirmed',
    p_raw_callback
  )
  on conflict (provider_reference) do update
    set status = 'confirmed',
        raw_callback = excluded.raw_callback,
        updated_at = now()
  returning id into v_existing_payment;

  update public.registrations
  set payment_status = 'paid',
      status = 'confirmed'
  where id = v_reg.id;

  if not exists (select 1 from public.tickets where registration_id = v_reg.id) then
    for v_idx in 1..v_reg.quantity loop
      v_code := 'MHK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
      v_token_hash := encode(sha256(convert_to(v_reg.id::text || ':' || v_code || ':' || gen_random_uuid()::text, 'UTF8')), 'hex');

      insert into public.tickets (
        registration_id,
        event_id,
        user_id,
        ticket_code,
        token_hash,
        attendee_name,
        ticket_category,
        payment_status,
        check_in_status
      )
      values (
        v_reg.id,
        v_reg.event_id,
        v_reg.user_id,
        v_code,
        v_token_hash,
        coalesce(v_profile.full_name, 'Registered Member'),
        coalesce(v_tier.name_en, 'Standard'),
        'paid',
        'unused'
      );
      v_issued_codes := array_append(v_issued_codes, v_code);
    end loop;
  end if;

  perform public.log_activity(
    v_reg.user_id,
    'payment_confirmed',
    'payments',
    v_existing_payment::text,
    jsonb_build_object('registration_id', v_reg.id, 'provider', p_provider, 'amount_kes', p_amount_kes)
  );

  return jsonb_build_object(
    'idempotent', false,
    'payment_id', v_existing_payment,
    'registration_id', v_reg.id,
    'ticket_codes', v_issued_codes
  );
end;
$$;

-- 5. Atomic QR Check-In Verification (Organisers & Admins Only)
create or replace function public.verify_and_checkin_ticket(
  p_event_id uuid,
  p_ticket_code text,
  p_token_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_operator uuid := auth.uid();
  v_ticket public.tickets%rowtype;
  v_result text;
begin
  if not public.is_event_operator() then
    raise exception 'Access denied: event operator or administrator role required';
  end if;

  select * into v_ticket
  from public.tickets
  where event_id = p_event_id
    and ticket_code = trim(coalesce(p_ticket_code, ''))
  for update;

  if not found then
    return jsonb_build_object('result', 'invalid', 'reason', 'Ticket not found for this event');
  end if;

  if p_token_hash is not null and v_ticket.token_hash <> p_token_hash then
    insert into public.check_ins (ticket_id, event_id, operator_id, result)
    values (v_ticket.id, p_event_id, v_operator, 'invalid');
    return jsonb_build_object('result', 'invalid', 'reason', 'Verification token mismatch');
  end if;

  if v_ticket.check_in_status = 'cancelled' or v_ticket.payment_status = 'refunded' then
    v_result := 'cancelled';
  elsif v_ticket.payment_status = 'unpaid' then
    v_result := 'unpaid';
  elsif v_ticket.check_in_status = 'checked-in' then
    v_result := 'already-used';
  else
    v_result := 'valid';
    update public.tickets
    set check_in_status = 'checked-in',
        checked_in_at = now(),
        checked_in_by = v_operator
    where id = v_ticket.id;
  end if;

  insert into public.check_ins (ticket_id, event_id, operator_id, result)
  values (v_ticket.id, p_event_id, v_operator, v_result);

  perform public.log_activity(
    v_operator,
    'ticket_checkin_' || v_result,
    'tickets',
    v_ticket.id::text,
    jsonb_build_object('event_id', p_event_id, 'ticket_code', v_ticket.ticket_code)
  );

  return jsonb_build_object(
    'result', v_result,
    'ticket_id', v_ticket.id,
    'attendee_name', v_ticket.attendee_name,
    'ticket_category', v_ticket.ticket_category,
    'checked_in_at', case when v_result = 'valid' then now() else v_ticket.checked_in_at end
  );
end;
$$;

-- 6. Explicit Function Execution Privileges
revoke all on function public.log_activity(uuid, text, text, text, jsonb) from public;
revoke all on function public.assign_user_role(uuid, text) from public;
revoke all on function public.revoke_user_role(uuid, text) from public;
revoke all on function public.create_event_registration(uuid, uuid, integer, text) from public;
revoke all on function public.confirm_payment_and_issue_tickets(uuid, text, text, numeric, jsonb) from public;
revoke all on function public.verify_and_checkin_ticket(uuid, text, text) from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.assign_user_role(uuid, text) to authenticated;
    grant execute on function public.revoke_user_role(uuid, text) to authenticated;
    grant execute on function public.create_event_registration(uuid, uuid, integer, text) to authenticated;
    grant execute on function public.verify_and_checkin_ticket(uuid, text, text) to authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.log_activity(uuid, text, text, text, jsonb) to service_role;
    grant execute on function public.confirm_payment_and_issue_tickets(uuid, text, text, numeric, jsonb) to service_role;
  end if;
end;
$$;
-- <<< END 005_ticketing_and_payment_functions.sql <<<


-- >>> BEGIN 006_cms_admin_bootstrap_and_schedules.sql >>>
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
-- <<< END 006_cms_admin_bootstrap_and_schedules.sql <<<


-- >>> BEGIN 007_member_phone_on_signup.sql >>>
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
-- <<< END 007_member_phone_on_signup.sql <<<


-- >>> BEGIN 008_phase6_ticketing_hardening.sql >>>
-- Mwalimu Hub Kenya — Migration 008: Phase 6 Event Management, Duplicate Guard, QR Tokens & Cancellation
-- Additive schema updates and hardened atomic ticketing functions.

-- 1. Extend ticket_types for bilingual tier notes & group/order quantity bounds
alter table public.ticket_types
  add column if not exists description_en text,
  add column if not exists description_sw text,
  add column if not exists min_quantity integer not null default 1 check (min_quantity >= 1),
  add column if not exists max_quantity integer not null default 10 check (max_quantity >= 1);

-- 2. Extend tickets with owner/operator-scoped QR payload token & email delivery tracking
alter table public.tickets
  add column if not exists qr_token text,
  add column if not exists email_delivered_at timestamptz;

-- 3. Enforce unique active registration per authenticated member per event (prevents duplicates & race double-submits)
create unique index if not exists idx_registrations_unique_active_member_event
  on public.registrations (event_id, user_id)
  where status in ('pending', 'confirmed');

-- 4. Update Atomic Event Registration RPC:
--    - Allows published or elapsed-scheduled live events
--    - Enforces registration deadlines & ticket sales cutoffs
--    - Enforces per-tier min/max quantities (including Group tickets)
--    - Blocks duplicate active registrations for the same event
--    - Locks event and ticket_types rows (FOR UPDATE) to prevent overselling
--    - Issues unique ticket_code + 192-bit random qr_token + SHA-256 token_hash ONLY for free events
create or replace function public.create_event_registration(
  p_event_id uuid,
  p_ticket_type_id uuid,
  p_quantity integer,
  p_attendee_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_event public.events%rowtype;
  v_tier public.ticket_types%rowtype;
  v_total_amount numeric(12, 2);
  v_is_free boolean;
  v_reg_id uuid;
  v_clean_name text := left(trim(coalesce(p_attendee_name, '')), 140);
  v_idx integer;
  v_code text;
  v_qr_token text;
  v_token_hash text;
  v_issued_codes text[] := array[]::text[];
  v_issued_tickets jsonb := '[]'::jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required to register for events';
  end if;

  if p_quantity is null or p_quantity < 1 or p_quantity > 50 then
    raise exception 'Quantity must be between 1 and 50 tickets per registration';
  end if;

  if char_length(v_clean_name) < 2 then
    raise exception 'Valid attendee name is required';
  end if;

  -- Lock event row to prevent concurrent overbooking
  select * into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'Event not found';
  end if;

  if not (
    v_event.status = 'published'
    or (
      v_event.status = 'scheduled'
      and v_event.scheduled_publish_at is not null
      and v_event.scheduled_publish_at <= now()
    )
  ) then
    raise exception 'Event is not open for public registration';
  end if;

  if v_event.registration_deadline is not null and v_event.registration_deadline < now() then
    raise exception 'Event registration deadline has passed';
  end if;

  -- Prevent duplicate active registration by the same member for the same event
  if exists (
    select 1
    from public.registrations r
    where r.event_id = p_event_id
      and r.user_id = v_user_id
      and r.status in ('pending', 'confirmed')
  ) then
    raise exception 'Duplicate registration: you already hold an active registration for this event';
  end if;

  if v_event.capacity > 0 and (v_event.registered_count + p_quantity) > v_event.capacity then
    raise exception 'Insufficient event capacity remaining';
  end if;

  select * into v_tier
  from public.ticket_types
  where id = p_ticket_type_id and event_id = p_event_id
  for update;

  if not found then
    raise exception 'Ticket tier not found for this event';
  end if;

  if v_tier.status <> 'active' then
    raise exception 'Selected ticket tier is not currently available';
  end if;

  if v_tier.sales_end_at is not null and v_tier.sales_end_at < now() then
    raise exception 'Ticket sales window has closed for this tier';
  end if;

  if p_quantity < v_tier.min_quantity or p_quantity > v_tier.max_quantity then
    raise exception 'Ticket quantity must be between % and % for this category', v_tier.min_quantity, v_tier.max_quantity;
  end if;

  if (v_tier.quantity_sold + p_quantity) > v_tier.quantity_total then
    raise exception 'Not enough tickets remaining in this tier';
  end if;

  v_is_free := (v_tier.tier = 'free' or v_tier.price_kes = 0);
  v_total_amount := case when v_is_free then 0 else (v_tier.price_kes * p_quantity) end;

  update public.ticket_types
  set quantity_sold = quantity_sold + p_quantity,
      status = case
        when (quantity_sold + p_quantity) >= quantity_total then 'sold-out'
        else status
      end
  where id = v_tier.id;

  update public.events
  set registered_count = registered_count + p_quantity
  where id = v_event.id;

  insert into public.registrations (
    event_id,
    user_id,
    ticket_type_id,
    quantity,
    total_amount_kes,
    payment_status,
    status
  )
  values (
    v_event.id,
    v_user_id,
    v_tier.id,
    p_quantity,
    v_total_amount,
    case when v_is_free then 'free' else 'pending' end,
    case when v_is_free then 'confirmed' else 'pending' end
  )
  returning id into v_reg_id;

  -- Issue digital QR tickets immediately ONLY for free events; paid events require verified payment settlement
  if v_is_free then
    for v_idx in 1..p_quantity loop
      v_code := 'MHK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
      v_qr_token := replace(gen_random_uuid()::text, '-', '') || substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
      v_token_hash := encode(sha256(convert_to(v_qr_token, 'UTF8')), 'hex');

      insert into public.tickets (
        registration_id,
        event_id,
        user_id,
        ticket_code,
        qr_token,
        token_hash,
        attendee_name,
        ticket_category,
        payment_status,
        check_in_status
      )
      values (
        v_reg_id,
        v_event.id,
        v_user_id,
        v_code,
        v_qr_token,
        v_token_hash,
        v_clean_name,
        v_tier.name_en,
        'free',
        'unused'
      );

      v_issued_codes := array_append(v_issued_codes, v_code);
      v_issued_tickets := v_issued_tickets || jsonb_build_array(
        jsonb_build_object(
          'ticket_code', v_code,
          'qr_token', v_qr_token,
          'attendee_name', v_clean_name,
          'ticket_category', v_tier.name_en
        )
      );
    end loop;
  end if;

  perform public.log_activity(
    v_user_id,
    'registration_created',
    'registrations',
    v_reg_id::text,
    jsonb_build_object(
      'event_id', v_event.id,
      'tier', v_tier.tier,
      'quantity', p_quantity,
      'total_amount_kes', v_total_amount,
      'is_free', v_is_free
    )
  );

  return jsonb_build_object(
    'registration_id', v_reg_id,
    'status', case when v_is_free then 'confirmed' else 'pending' end,
    'payment_status', case when v_is_free then 'free' else 'pending' end,
    'total_amount_kes', v_total_amount,
    'ticket_codes', v_issued_codes,
    'tickets', v_issued_tickets
  );
end;
$$;

-- 5. Update confirm_payment_and_issue_tickets so paid tickets receive qr_token + consistent SHA-256 token_hash
create or replace function public.confirm_payment_and_issue_tickets(
  p_registration_id uuid,
  p_provider text,
  p_provider_reference text,
  p_amount_kes numeric,
  p_raw_callback jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reg public.registrations%rowtype;
  v_tier public.ticket_types%rowtype;
  v_profile public.profiles%rowtype;
  v_existing_payment uuid;
  v_idx integer;
  v_code text;
  v_qr_token text;
  v_token_hash text;
  v_issued_codes text[] := array[]::text[];
begin
  if current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'Only trusted backend services may settle payments';
  end if;

  select id into v_existing_payment
  from public.payments
  where provider_reference = p_provider_reference
    and status = 'confirmed';

  if v_existing_payment is not null then
    return jsonb_build_object('idempotent', true, 'payment_id', v_existing_payment);
  end if;

  select * into v_reg
  from public.registrations
  where id = p_registration_id
  for update;

  if not found then
    raise exception 'Registration not found';
  end if;

  if v_reg.status = 'cancelled' then
    raise exception 'Cannot confirm payment for a cancelled registration';
  end if;

  if p_amount_kes < v_reg.total_amount_kes then
    raise exception 'Paid amount is less than registration total';
  end if;

  select * into v_tier from public.ticket_types where id = v_reg.ticket_type_id;
  select * into v_profile from public.profiles where id = v_reg.user_id;

  insert into public.payments (
    registration_id,
    user_id,
    provider,
    provider_reference,
    amount_kes,
    currency,
    status,
    raw_callback
  )
  values (
    v_reg.id,
    v_reg.user_id,
    p_provider,
    p_provider_reference,
    p_amount_kes,
    'KES',
    'confirmed',
    p_raw_callback
  )
  on conflict (provider_reference) do update
    set status = 'confirmed',
        raw_callback = excluded.raw_callback,
        updated_at = now()
  returning id into v_existing_payment;

  update public.registrations
  set payment_status = 'paid',
      status = 'confirmed'
  where id = v_reg.id;

  if not exists (select 1 from public.tickets where registration_id = v_reg.id) then
    for v_idx in 1..v_reg.quantity loop
      v_code := 'MHK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
      v_qr_token := replace(gen_random_uuid()::text, '-', '') || substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
      v_token_hash := encode(sha256(convert_to(v_qr_token, 'UTF8')), 'hex');

      insert into public.tickets (
        registration_id,
        event_id,
        user_id,
        ticket_code,
        qr_token,
        token_hash,
        attendee_name,
        ticket_category,
        payment_status,
        check_in_status
      )
      values (
        v_reg.id,
        v_reg.event_id,
        v_reg.user_id,
        v_code,
        v_qr_token,
        v_token_hash,
        coalesce(v_profile.full_name, 'Registered Member'),
        coalesce(v_tier.name_en, 'Standard'),
        'paid',
        'unused'
      );
      v_issued_codes := array_append(v_issued_codes, v_code);
    end loop;
  end if;

  perform public.log_activity(
    v_reg.user_id,
    'payment_confirmed',
    'payments',
    v_existing_payment::text,
    jsonb_build_object('registration_id', v_reg.id, 'provider', p_provider, 'amount_kes', p_amount_kes)
  );

  return jsonb_build_object(
    'idempotent', false,
    'payment_id', v_existing_payment,
    'registration_id', v_reg.id,
    'ticket_codes', v_issued_codes
  );
end;
$$;

-- 6. Update verify_and_checkin_ticket to accept either precomputed token_hash OR raw QR payload/token
create or replace function public.verify_and_checkin_ticket(
  p_event_id uuid,
  p_ticket_code text,
  p_token_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_operator uuid := auth.uid();
  v_ticket public.tickets%rowtype;
  v_result text;
  v_supplied text := nullif(trim(coalesce(p_token_hash, '')), '');
  v_raw_part text;
  v_hashed_part text;
begin
  if not public.is_event_operator() then
    raise exception 'Access denied: event operator or administrator role required';
  end if;

  select * into v_ticket
  from public.tickets
  where event_id = p_event_id
    and ticket_code = trim(coalesce(p_ticket_code, ''))
  for update;

  if not found then
    return jsonb_build_object('result', 'invalid', 'reason', 'Ticket not found for this event');
  end if;

  if v_supplied is not null then
    v_raw_part := case
      when v_supplied like 'MHK1|%|%' then split_part(v_supplied, '|', 3)
      else v_supplied
    end;
    v_hashed_part := encode(sha256(convert_to(v_raw_part, 'UTF8')), 'hex');

    if v_ticket.token_hash <> v_supplied and v_ticket.token_hash <> v_hashed_part then
      insert into public.check_ins (ticket_id, event_id, operator_id, result)
      values (v_ticket.id, p_event_id, v_operator, 'invalid');
      return jsonb_build_object('result', 'invalid', 'reason', 'Verification token mismatch');
    end if;
  end if;

  if v_ticket.check_in_status = 'cancelled' or v_ticket.payment_status = 'refunded' then
    v_result := 'cancelled';
  elsif v_ticket.payment_status = 'unpaid' then
    v_result := 'unpaid';
  elsif v_ticket.check_in_status = 'checked-in' then
    v_result := 'already-used';
  else
    v_result := 'valid';
    update public.tickets
    set check_in_status = 'checked-in',
        checked_in_at = now(),
        checked_in_by = v_operator
    where id = v_ticket.id;
  end if;

  insert into public.check_ins (ticket_id, event_id, operator_id, result)
  values (v_ticket.id, p_event_id, v_operator, v_result);

  perform public.log_activity(
    v_operator,
    'ticket_checkin_' || v_result,
    'tickets',
    v_ticket.id::text,
    jsonb_build_object('event_id', p_event_id, 'ticket_code', v_ticket.ticket_code)
  );

  return jsonb_build_object(
    'result', v_result,
    'ticket_id', v_ticket.id,
    'attendee_name', v_ticket.attendee_name,
    'ticket_category', v_ticket.ticket_category,
    'checked_in_at', case when v_result = 'valid' then now() else v_ticket.checked_in_at end
  );
end;
$$;

-- 7. Atomic Cancellation & Capacity Release (Admin/Organiser OR member cancelling own pending reservation)
create or replace function public.cancel_event_registration(p_registration_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_reg public.registrations%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_reg
  from public.registrations
  where id = p_registration_id
  for update;

  if not found then
    raise exception 'Registration not found';
  end if;

  if not (public.is_event_operator() or (v_reg.user_id = v_uid and v_reg.payment_status = 'pending')) then
    raise exception 'Only organisers/admins or owners of pending unpaid bookings may cancel this registration';
  end if;

  if v_reg.status = 'cancelled' then
    return jsonb_build_object('registration_id', v_reg.id, 'status', 'cancelled', 'idempotent', true);
  end if;

  update public.registrations
  set status = 'cancelled',
      updated_at = now()
  where id = v_reg.id;

  update public.tickets
  set check_in_status = 'cancelled'
  where registration_id = v_reg.id
    and check_in_status = 'unused';

  update public.events
  set registered_count = greatest(0, registered_count - v_reg.quantity)
  where id = v_reg.event_id;

  update public.ticket_types
  set quantity_sold = greatest(0, quantity_sold - v_reg.quantity),
      status = case
        when status = 'sold-out' and greatest(0, quantity_sold - v_reg.quantity) < quantity_total then 'active'
        else status
      end
  where id = v_reg.ticket_type_id;

  perform public.log_activity(
    v_uid,
    'registration_cancelled',
    'registrations',
    v_reg.id::text,
    jsonb_build_object('event_id', v_reg.event_id, 'quantity_released', v_reg.quantity)
  );

  return jsonb_build_object(
    'registration_id', v_reg.id,
    'status', 'cancelled',
    'released_quantity', v_reg.quantity
  );
end;
$$;

revoke all on function public.cancel_event_registration(uuid) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.cancel_event_registration(uuid) to authenticated;
  end if;
end;
$$;
-- <<< END 008_phase6_ticketing_hardening.sql <<<


-- >>> BEGIN 009_phase7_payments_reconciliation_and_checkin.sql >>>
-- Mwalimu Hub Kenya — Migration 009: Phase 7 Payment Integrations, Reconciliation, Refunds & Atomic QR Check-In
-- Additive schema extensions and hardened server-side payment & check-in RPCs.

-- 1. Extend payments table with official gateway tracking, reconciliation & refund audit fields
alter table public.payments
  add column if not exists gateway_checkout_id text,
  add column if not exists merchant_request_id text,
  add column if not exists mpesa_receipt_number text,
  add column if not exists payer_phone text,
  add column if not exists failure_reason text,
  add column if not exists refund_amount_kes numeric(12, 2) not null default 0 check (refund_amount_kes >= 0),
  add column if not exists refund_reference text,
  add column if not exists refund_reason text,
  add column if not exists refunded_at timestamptz,
  add column if not exists reconciled_at timestamptz,
  add column if not exists reconciled_by uuid references public.profiles(id) on delete set null;

create unique index if not exists idx_payments_gateway_checkout_id
  on public.payments (gateway_checkout_id)
  where gateway_checkout_id is not null;

create index if not exists idx_payments_reg_status
  on public.payments (registration_id, status, created_at desc);

create index if not exists idx_check_ins_event_scanned
  on public.check_ins (event_id, scanned_at desc);

-- 2. Upgrade confirm_payment_and_issue_tickets:
--    - Preserves compatibility with 5-arg callers via defaulted trailing metadata args
--    - Protects against duplicate callbacks via provider_reference + FOR UPDATE lock on registration
--    - Stores official M-Pesa receipt / Stripe checkout ID & reconciliation timestamp
--    - Never issues tickets twice for the same registration
drop function if exists public.confirm_payment_and_issue_tickets(uuid, text, text, numeric, jsonb);

create or replace function public.confirm_payment_and_issue_tickets(
  p_registration_id uuid,
  p_provider text,
  p_provider_reference text,
  p_amount_kes numeric,
  p_raw_callback jsonb default '{}'::jsonb,
  p_gateway_checkout_id text default null,
  p_mpesa_receipt_number text default null,
  p_payer_phone text default null,
  p_reconciled_by uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reg public.registrations%rowtype;
  v_tier public.ticket_types%rowtype;
  v_profile public.profiles%rowtype;
  v_existing_payment uuid;
  v_idx integer;
  v_code text;
  v_qr_token text;
  v_token_hash text;
  v_issued_codes text[] := array[]::text[];
begin
  if auth.role() in ('anon', 'authenticated') or auth.uid() is not null then
    raise exception 'Only trusted backend services may settle payments';
  end if;

  if p_provider not in ('mpesa', 'card', 'free') then
    raise exception 'Unsupported payment provider';
  end if;

  -- Duplicate callback check by provider reference or gateway checkout ID
  select id into v_existing_payment
  from public.payments
  where (
    provider_reference = p_provider_reference
    or (p_gateway_checkout_id is not null and gateway_checkout_id = p_gateway_checkout_id)
  )
    and status = 'confirmed'
  limit 1;

  if v_existing_payment is not null then
    return jsonb_build_object('idempotent', true, 'payment_id', v_existing_payment);
  end if;

  select * into v_reg
  from public.registrations
  where id = p_registration_id
  for update;

  if not found then
    raise exception 'Registration not found';
  end if;

  if v_reg.status = 'cancelled' then
    raise exception 'Cannot confirm payment for a cancelled registration';
  end if;

  if p_amount_kes < v_reg.total_amount_kes then
    raise exception 'Paid amount (KES %) is less than registration total (KES %)', p_amount_kes, v_reg.total_amount_kes;
  end if;

  -- If another payment already confirmed this registration, treat callback as idempotent
  if v_reg.payment_status = 'paid' and v_reg.status = 'confirmed' then
    select id into v_existing_payment
    from public.payments
    where registration_id = v_reg.id and status = 'confirmed'
    order by updated_at desc
    limit 1;

    return jsonb_build_object(
      'idempotent', true,
      'payment_id', v_existing_payment,
      'registration_id', v_reg.id
    );
  end if;

  select * into v_tier from public.ticket_types where id = v_reg.ticket_type_id;
  select * into v_profile from public.profiles where id = v_reg.user_id;

  insert into public.payments (
    registration_id,
    user_id,
    provider,
    provider_reference,
    gateway_checkout_id,
    mpesa_receipt_number,
    payer_phone,
    amount_kes,
    currency,
    status,
    failure_reason,
    reconciled_at,
    reconciled_by,
    raw_callback
  )
  values (
    v_reg.id,
    v_reg.user_id,
    p_provider,
    p_provider_reference,
    nullif(trim(coalesce(p_gateway_checkout_id, '')), ''),
    nullif(trim(coalesce(p_mpesa_receipt_number, '')), ''),
    nullif(trim(coalesce(p_payer_phone, '')), ''),
    p_amount_kes,
    'KES',
    'confirmed',
    null,
    now(),
    p_reconciled_by,
    coalesce(p_raw_callback, '{}'::jsonb)
  )
  on conflict (provider_reference) do update
    set status = 'confirmed',
        gateway_checkout_id = coalesce(excluded.gateway_checkout_id, public.payments.gateway_checkout_id),
        mpesa_receipt_number = coalesce(excluded.mpesa_receipt_number, public.payments.mpesa_receipt_number),
        payer_phone = coalesce(excluded.payer_phone, public.payments.payer_phone),
        failure_reason = null,
        reconciled_at = now(),
        reconciled_by = coalesce(excluded.reconciled_by, public.payments.reconciled_by),
        raw_callback = excluded.raw_callback,
        updated_at = now()
  returning id into v_existing_payment;

  update public.registrations
  set payment_status = 'paid',
      status = 'confirmed',
      updated_at = now()
  where id = v_reg.id;

  if not exists (select 1 from public.tickets where registration_id = v_reg.id) then
    for v_idx in 1..v_reg.quantity loop
      v_code := 'MHK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
      v_qr_token := replace(gen_random_uuid()::text, '-', '') || substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
      v_token_hash := encode(sha256(convert_to(v_qr_token, 'UTF8')), 'hex');

      insert into public.tickets (
        registration_id,
        event_id,
        user_id,
        ticket_code,
        qr_token,
        token_hash,
        attendee_name,
        ticket_category,
        payment_status,
        check_in_status
      )
      values (
        v_reg.id,
        v_reg.event_id,
        v_reg.user_id,
        v_code,
        v_qr_token,
        v_token_hash,
        coalesce(v_profile.full_name, 'Registered Member'),
        coalesce(v_tier.name_en, 'Standard'),
        'paid',
        'unused'
      );
      v_issued_codes := array_append(v_issued_codes, v_code);
    end loop;
  end if;

  perform public.log_activity(
    coalesce(p_reconciled_by, v_reg.user_id),
    'payment_confirmed',
    'payments',
    v_existing_payment::text,
    jsonb_build_object(
      'registration_id', v_reg.id,
      'provider', p_provider,
      'amount_kes', p_amount_kes,
      'mpesa_receipt', p_mpesa_receipt_number,
      'gateway_checkout_id', p_gateway_checkout_id
    )
  );

  return jsonb_build_object(
    'idempotent', false,
    'payment_id', v_existing_payment,
    'registration_id', v_reg.id,
    'ticket_codes', v_issued_codes
  );
end;
$$;

revoke all on function public.confirm_payment_and_issue_tickets(uuid, text, text, numeric, jsonb, text, text, text, uuid) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.confirm_payment_and_issue_tickets(uuid, text, text, numeric, jsonb, text, text, text, uuid) to service_role;
  end if;
end;
$$;

-- 3. Record Failed Payment Callback / Reconciliation Safely (never overwrites confirmed or refunded payments)
create or replace function public.record_payment_failure(
  p_provider_reference text default null,
  p_gateway_checkout_id text default null,
  p_failure_reason text default 'Payment was declined or cancelled by payer',
  p_raw_callback jsonb default '{}'::jsonb,
  p_reconciled_by uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pay public.payments%rowtype;
  v_reason text := left(trim(coalesce(p_failure_reason, 'Payment failed')), 300);
begin
  if auth.role() in ('anon', 'authenticated') or auth.uid() is not null then
    raise exception 'Only trusted backend services may record payment failures';
  end if;

  select * into v_pay
  from public.payments
  where (p_provider_reference is not null and provider_reference = p_provider_reference)
     or (p_gateway_checkout_id is not null and gateway_checkout_id = p_gateway_checkout_id)
  order by created_at desc
  limit 1
  for update;

  if not found then
    raise exception 'Payment record not found';
  end if;

  -- Never downgrade confirmed or refunded payments on late/out-of-order failure callbacks
  if v_pay.status in ('confirmed', 'refunded') then
    return jsonb_build_object('idempotent', true, 'payment_id', v_pay.id, 'status', v_pay.status);
  end if;

  if v_pay.status = 'failed' then
    return jsonb_build_object('idempotent', true, 'payment_id', v_pay.id, 'status', 'failed');
  end if;

  update public.payments
  set status = 'failed',
      failure_reason = v_reason,
      reconciled_at = now(),
      reconciled_by = coalesce(p_reconciled_by, reconciled_by),
      raw_callback = coalesce(p_raw_callback, raw_callback),
      updated_at = now()
  where id = v_pay.id;

  update public.registrations
  set payment_status = 'failed',
      updated_at = now()
  where id = v_pay.registration_id
    and status = 'pending'
    and payment_status in ('pending', 'failed');

  perform public.log_activity(
    coalesce(p_reconciled_by, v_pay.user_id),
    'payment_failed',
    'payments',
    v_pay.id::text,
    jsonb_build_object('registration_id', v_pay.registration_id, 'reason', v_reason)
  );

  return jsonb_build_object('idempotent', false, 'payment_id', v_pay.id, 'status', 'failed');
end;
$$;

revoke all on function public.record_payment_failure(text, text, text, jsonb, uuid) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.record_payment_failure(text, text, text, jsonb, uuid) to service_role;
  end if;
end;
$$;

-- 4. Atomic Payment Refund & Ticket Cancellation RPC (Admin or Service Role only)
create or replace function public.record_payment_refund(
  p_payment_id uuid,
  p_refund_reference text,
  p_refund_reason text default 'Refunded by administrator',
  p_refund_amount_kes numeric default null,
  p_raw_callback jsonb default '{}'::jsonb,
  p_actor_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pay public.payments%rowtype;
  v_reg public.registrations%rowtype;
  v_uid uuid := coalesce(auth.uid(), p_actor_id);
  v_amount numeric(12, 2);
  v_reason text := left(trim(coalesce(p_refund_reason, 'Refunded by administrator')), 300);
  v_ref text := left(trim(coalesce(p_refund_reference, '')), 120);
begin
  if auth.role() = 'anon' or (auth.role() = 'authenticated' and not public.is_admin()) then
    raise exception 'Access denied: administrator role required to record refunds';
  end if;
  if auth.role() not in ('service_role', 'authenticated') and session_user not in ('postgres', 'supabase_admin') then
    raise exception 'Access denied: administrator role required to record refunds';
  end if;

  if char_length(v_ref) < 3 then
    v_ref := 'REF-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  end if;

  select * into v_pay
  from public.payments
  where id = p_payment_id
  for update;

  if not found then
    raise exception 'Payment record not found';
  end if;

  if v_pay.status = 'refunded' then
    return jsonb_build_object('idempotent', true, 'payment_id', v_pay.id, 'status', 'refunded');
  end if;

  if v_pay.status <> 'confirmed' then
    raise exception 'Only confirmed payments can be refunded (current status: %)', v_pay.status;
  end if;

  v_amount := coalesce(p_refund_amount_kes, v_pay.amount_kes);
  if v_amount <= 0 or v_amount > v_pay.amount_kes then
    raise exception 'Refund amount must be between 0 and original paid amount (KES %)', v_pay.amount_kes;
  end if;

  select * into v_reg
  from public.registrations
  where id = v_pay.registration_id
  for update;

  update public.payments
  set status = 'refunded',
      refund_amount_kes = v_amount,
      refund_reference = v_ref,
      refund_reason = v_reason,
      refunded_at = now(),
      reconciled_at = now(),
      reconciled_by = coalesce(v_uid, reconciled_by),
      raw_callback = coalesce(p_raw_callback, raw_callback),
      updated_at = now()
  where id = v_pay.id;

  if found and v_reg.status <> 'cancelled' then
    update public.registrations
    set payment_status = 'refunded',
        status = 'cancelled',
        updated_at = now()
    where id = v_reg.id;

    update public.tickets
    set payment_status = 'refunded',
        check_in_status = 'cancelled'
    where registration_id = v_reg.id;

    update public.events
    set registered_count = greatest(0, registered_count - v_reg.quantity)
    where id = v_reg.event_id;

    update public.ticket_types
    set quantity_sold = greatest(0, quantity_sold - v_reg.quantity),
        status = case
          when status = 'sold-out' and greatest(0, quantity_sold - v_reg.quantity) < quantity_total then 'active'
          else status
        end
    where id = v_reg.ticket_type_id;
  elsif found then
    update public.registrations
    set payment_status = 'refunded',
        updated_at = now()
    where id = v_reg.id;

    update public.tickets
    set payment_status = 'refunded',
        check_in_status = 'cancelled'
    where registration_id = v_reg.id;
  end if;

  perform public.log_activity(
    coalesce(v_uid, v_pay.user_id),
    'payment_refunded',
    'payments',
    v_pay.id::text,
    jsonb_build_object(
      'registration_id', v_pay.registration_id,
      'refund_amount_kes', v_amount,
      'refund_reference', v_ref,
      'refund_reason', v_reason
    )
  );

  return jsonb_build_object(
    'idempotent', false,
    'payment_id', v_pay.id,
    'registration_id', v_pay.registration_id,
    'refund_amount_kes', v_amount,
    'refund_reference', v_ref,
    'status', 'refunded'
  );
end;
$$;

revoke all on function public.record_payment_refund(uuid, text, text, numeric, jsonb, uuid) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.record_payment_refund(uuid, text, text, numeric, jsonb, uuid) to authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.record_payment_refund(uuid, text, text, numeric, jsonb, uuid) to service_role;
  end if;
end;
$$;

-- 5. Hardened Atomic QR Check-In Function:
--    - Row-level FOR UPDATE lock guarantees two concurrent scans cannot both admit the same ticket
--    - Detects cross-event mismatches explicitly ('Ticket belongs to a different event' -> 'invalid')
--    - Validates SHA-256 token_hash from raw QR payloads or direct hashes
--    - Surfaces all 5 official outcomes: 'valid', 'invalid', 'already-used', 'cancelled', 'unpaid'
create or replace function public.verify_and_checkin_ticket(
  p_event_id uuid,
  p_ticket_code text,
  p_token_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_operator uuid := auth.uid();
  v_ticket public.tickets%rowtype;
  v_result text;
  v_reason text;
  v_clean_code text := upper(trim(coalesce(p_ticket_code, '')));
  v_supplied text := nullif(trim(coalesce(p_token_hash, '')), '');
  v_raw_part text;
  v_hashed_part text;
  v_scan_time timestamptz := now();
begin
  if not public.is_event_operator() then
    raise exception 'Access denied: event operator or administrator role required';
  end if;

  if v_clean_code = '' and v_supplied is not null and v_supplied like 'MHK1|%|%' then
    v_clean_code := upper(trim(split_part(v_supplied, '|', 2)));
  end if;

  if v_clean_code = '' then
    return jsonb_build_object('result', 'invalid', 'reason', 'Ticket code is empty');
  end if;

  -- Lock the ticket record regardless of event so we can distinguish wrong-event tickets cleanly
  select * into v_ticket
  from public.tickets
  where upper(ticket_code) = v_clean_code
  for update;

  if not found then
    perform public.log_activity(
      v_operator,
      'ticket_checkin_invalid',
      'events',
      p_event_id::text,
      jsonb_build_object('ticket_code', v_clean_code, 'reason', 'Ticket code not found')
    );
    return jsonb_build_object(
      'result', 'invalid',
      'reason', 'Ticket code not found in registry',
      'ticket_code', v_clean_code
    );
  end if;

  -- Strict event matching: prevent Event A ticket from checking into Event B
  if v_ticket.event_id <> p_event_id then
    insert into public.check_ins (ticket_id, event_id, operator_id, result, scanned_at)
    values (v_ticket.id, p_event_id, v_operator, 'invalid', v_scan_time);

    perform public.log_activity(
      v_operator,
      'ticket_checkin_wrong_event',
      'tickets',
      v_ticket.id::text,
      jsonb_build_object('expected_event_id', v_ticket.event_id, 'scanned_event_id', p_event_id)
    );

    return jsonb_build_object(
      'result', 'invalid',
      'reason', 'Ticket belongs to a different event',
      'ticket_id', v_ticket.id,
      'ticket_code', v_ticket.ticket_code,
      'attendee_name', v_ticket.attendee_name,
      'ticket_category', v_ticket.ticket_category
    );
  end if;

  if v_supplied is not null then
    v_raw_part := case
      when v_supplied like 'MHK1|%|%' then split_part(v_supplied, '|', 3)
      else v_supplied
    end;
    v_hashed_part := encode(sha256(convert_to(v_raw_part, 'UTF8')), 'hex');

    if v_ticket.token_hash <> v_supplied and v_ticket.token_hash <> v_hashed_part then
      insert into public.check_ins (ticket_id, event_id, operator_id, result, scanned_at)
      values (v_ticket.id, p_event_id, v_operator, 'invalid', v_scan_time);

      perform public.log_activity(
        v_operator,
        'ticket_checkin_invalid_token',
        'tickets',
        v_ticket.id::text,
        jsonb_build_object('event_id', p_event_id, 'ticket_code', v_ticket.ticket_code)
      );

      return jsonb_build_object(
        'result', 'invalid',
        'reason', 'QR verification signature mismatch',
        'ticket_id', v_ticket.id,
        'ticket_code', v_ticket.ticket_code
      );
    end if;
  end if;

  if v_ticket.check_in_status = 'cancelled' or v_ticket.payment_status = 'refunded' then
    v_result := 'cancelled';
    v_reason := case
      when v_ticket.payment_status = 'refunded' then 'Ticket was refunded and cancelled'
      else 'Ticket registration has been cancelled'
    end;
  elsif v_ticket.payment_status = 'unpaid' then
    v_result := 'unpaid';
    v_reason := 'Payment has not settled for this ticket';
  elsif v_ticket.check_in_status = 'checked-in' then
    v_result := 'already-used';
    v_reason := 'Ticket has already been scanned at entry';
  else
    v_result := 'valid';
    v_reason := 'Verified for admission';
    update public.tickets
    set check_in_status = 'checked-in',
        checked_in_at = v_scan_time,
        checked_in_by = v_operator
    where id = v_ticket.id;
  end if;

  insert into public.check_ins (ticket_id, event_id, operator_id, result, scanned_at)
  values (v_ticket.id, p_event_id, v_operator, v_result, v_scan_time);

  perform public.log_activity(
    v_operator,
    'ticket_checkin_' || v_result,
    'tickets',
    v_ticket.id::text,
    jsonb_build_object('event_id', p_event_id, 'ticket_code', v_ticket.ticket_code)
  );

  return jsonb_build_object(
    'result', v_result,
    'reason', v_reason,
    'ticket_id', v_ticket.id,
    'ticket_code', v_ticket.ticket_code,
    'attendee_name', v_ticket.attendee_name,
    'ticket_category', v_ticket.ticket_category,
    'payment_status', v_ticket.payment_status,
    'checked_in_at', case when v_result = 'valid' then v_scan_time else v_ticket.checked_in_at end,
    'scanned_at', v_scan_time
  );
end;
$$;

-- 6. Event Attendance Statistics & Check-In Feed RPCs (Organisers & Admins)
create or replace function public.get_event_attendance_stats(p_event_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_event public.events%rowtype;
  v_stats jsonb;
begin
  if not public.is_event_operator() then
    raise exception 'Access denied: event operator or administrator role required';
  end if;

  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  select jsonb_build_object(
    'event_id', v_event.id,
    'capacity', v_event.capacity,
    'registered_count', v_event.registered_count,
    'confirmed_registrations', coalesce((
      select count(*)::int from public.registrations r where r.event_id = p_event_id and r.status = 'confirmed'
    ), 0),
    'pending_registrations', coalesce((
      select count(*)::int from public.registrations r where r.event_id = p_event_id and r.status = 'pending'
    ), 0),
    'cancelled_registrations', coalesce((
      select count(*)::int from public.registrations r where r.event_id = p_event_id and r.status = 'cancelled'
    ), 0),
    'issued_tickets', coalesce((
      select count(*)::int from public.tickets t where t.event_id = p_event_id
    ), 0),
    'checked_in_tickets', coalesce((
      select count(*)::int from public.tickets t where t.event_id = p_event_id and t.check_in_status = 'checked-in'
    ), 0),
    'unused_valid_tickets', coalesce((
      select count(*)::int from public.tickets t where t.event_id = p_event_id and t.check_in_status = 'unused' and t.payment_status in ('free', 'paid')
    ), 0),
    'unpaid_tickets', coalesce((
      select count(*)::int from public.tickets t where t.event_id = p_event_id and t.payment_status = 'unpaid'
    ), 0),
    'cancelled_tickets', coalesce((
      select count(*)::int from public.tickets t where t.event_id = p_event_id and (t.check_in_status = 'cancelled' or t.payment_status = 'refunded')
    ), 0),
    'total_scan_attempts', coalesce((
      select count(*)::int from public.check_ins c where c.event_id = p_event_id
    ), 0),
    'valid_scans', coalesce((
      select count(*)::int from public.check_ins c where c.event_id = p_event_id and c.result = 'valid'
    ), 0),
    'already_used_scans', coalesce((
      select count(*)::int from public.check_ins c where c.event_id = p_event_id and c.result = 'already-used'
    ), 0),
    'invalid_scans', coalesce((
      select count(*)::int from public.check_ins c where c.event_id = p_event_id and c.result = 'invalid'
    ), 0),
    'unpaid_scans', coalesce((
      select count(*)::int from public.check_ins c where c.event_id = p_event_id and c.result = 'unpaid'
    ), 0),
    'cancelled_scans', coalesce((
      select count(*)::int from public.check_ins c where c.event_id = p_event_id and c.result = 'cancelled'
    ), 0),
    'confirmed_revenue_kes', coalesce((
      select sum(p.amount_kes)::numeric(12,2)
      from public.payments p
      join public.registrations r on r.id = p.registration_id
      where r.event_id = p_event_id and p.status = 'confirmed'
    ), 0),
    'refunded_amount_kes', coalesce((
      select sum(p.refund_amount_kes)::numeric(12,2)
      from public.payments p
      join public.registrations r on r.id = p.registration_id
      where r.event_id = p_event_id and p.status = 'refunded'
    ), 0)
  ) into v_stats;

  return v_stats;
end;
$$;

create or replace function public.list_event_checkins(
  p_event_id uuid,
  p_limit integer default 60
)
returns table (
  id uuid,
  ticket_id uuid,
  ticket_code text,
  attendee_name text,
  ticket_category text,
  result text,
  operator_id uuid,
  operator_name text,
  scanned_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_event_operator() then
    raise exception 'Access denied: event operator or administrator role required';
  end if;

  return query
  select
    c.id,
    c.ticket_id,
    t.ticket_code,
    t.attendee_name,
    t.ticket_category,
    c.result,
    c.operator_id,
    coalesce(p.full_name, 'Event Operator') as operator_name,
    c.scanned_at
  from public.check_ins c
  join public.tickets t on t.id = c.ticket_id
  left join public.profiles p on p.id = c.operator_id
  where c.event_id = p_event_id
  order by c.scanned_at desc
  limit greatest(1, least(coalesce(p_limit, 60), 250));
end;
$$;

revoke all on function public.get_event_attendance_stats(uuid) from public;
revoke all on function public.list_event_checkins(uuid, integer) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.get_event_attendance_stats(uuid) to authenticated;
    grant execute on function public.list_event_checkins(uuid, integer) to authenticated;
  end if;
end;
$$;
-- <<< END 009_phase7_payments_reconciliation_and_checkin.sql <<<


-- >>> BEGIN 010_phase8_communications_and_campaigns.sql >>>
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
-- <<< END 010_phase8_communications_and_campaigns.sql <<<


-- >>> BEGIN 011_schema_repair_and_user_management.sql >>>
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
-- <<< END 011_schema_repair_and_user_management.sql <<<


-- >>> BEGIN 012_event_video_owner_cms_and_reset.sql >>>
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
-- <<< END 012_event_video_owner_cms_and_reset.sql <<<


-- >>> BEGIN 013_coupons_single_admin_and_tool_redirect.sql >>>
-- Mwalimu Hub Kenya — Migration 013: Single Owner Admin Enforcement, Event Coupons & Mwalimu Hub Tool Redirection Setting
-- Additive, idempotent, and safe to run on existing databases.

-- 1. Guarantee two-state Admin vs Member governance:
--    - Only hartglobalfoundation@gmail.com holds 'admin'
--    - Verified owner promotes automatically on signup, confirmation, or login even if stale test admins existed
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_name text;
  derived_lang text;
  derived_phone text;
  clean_email text := lower(coalesce(new.email, new.id::text || '@users.mwalimuhub.local'));
begin
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'member@mwalimuhub.org'), '@', 1)
  );
  derived_lang := case
    when (new.raw_user_meta_data ->> 'preferred_language') = 'sw' then 'sw'
    else 'en'
  end;
  derived_phone := nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), 32), '');

  insert into public.profiles (id, full_name, email, phone, preferred_language)
  values (
    new.id,
    left(derived_name, 140),
    clean_email,
    derived_phone,
    derived_lang
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name),
        phone = coalesce(excluded.phone, public.profiles.phone);

  if clean_email = 'hartglobalfoundation@gmail.com' then
    delete from public.user_roles where role = 'admin' and user_id <> new.id;
    delete from public.user_roles where user_id = new.id and role <> 'admin';
    insert into public.user_roles (user_id, role, assigned_by)
    values (new.id, 'admin', new.id)
    on conflict (user_id, role) do nothing;
  else
    insert into public.user_roles (user_id, role)
    values (new.id, 'member')
    on conflict (user_id, role) do nothing;
  end if;

  return new;
end;
$$;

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
begin
  if v_uid is null then
    return false;
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'auth'
      and table_name = 'users'
      and column_name = 'email_confirmed_at'
  ) then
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

  insert into public.profiles (id, full_name, email, preferred_language)
  values (v_uid, 'Mwalimu Hub Administrator', v_email, 'en')
  on conflict (id) do update
    set email = excluded.email;

  delete from public.user_roles
  where role = 'admin' and user_id <> v_uid;

  insert into public.user_roles (user_id, role, assigned_by)
  values (v_uid, 'admin', v_uid)
  on conflict (user_id, role) do nothing;

  delete from public.user_roles
  where user_id = v_uid and role in ('member', 'editor', 'organiser');

  perform public.log_activity(
    v_uid,
    'owner_admin_verified',
    'user_roles',
    v_uid::text,
    jsonb_build_object('email', v_email)
  );

  return true;
end;
$$;

do $$
declare
  v_owner_id uuid;
  v_owner_name text;
begin
  select id,
         coalesce(
           nullif(trim(raw_user_meta_data ->> 'full_name'), ''),
           'Mwalimu Hub Administrator'
         )
    into v_owner_id, v_owner_name
  from auth.users
  where lower(email) = 'hartglobalfoundation@gmail.com'
  limit 1;

  if v_owner_id is not null then
    insert into public.profiles (id, full_name, email, preferred_language)
    values (v_owner_id, left(v_owner_name, 140), 'hartglobalfoundation@gmail.com', 'en')
    on conflict (id) do update
      set email = 'hartglobalfoundation@gmail.com';

    delete from public.user_roles where role = 'admin' and user_id <> v_owner_id;
    insert into public.user_roles (user_id, role, assigned_by)
    values (v_owner_id, 'admin', v_owner_id)
    on conflict (user_id, role) do nothing;
    delete from public.user_roles where user_id = v_owner_id and role in ('member', 'editor', 'organiser');
  else
    delete from public.user_roles
    where role = 'admin'
      and user_id not in (
        select id from auth.users where lower(email) = 'hartglobalfoundation@gmail.com'
      );
  end if;
end;
$$;

create or replace function public.assign_user_role(
  p_target_user_id uuid,
  p_role text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target_email text;
begin
  if not public.is_cms_owner() then
    raise exception 'Access denied: exclusive CMS owner administrator required';
  end if;

  if p_role not in ('member', 'organiser', 'editor', 'admin') then
    raise exception 'Invalid role: %', p_role;
  end if;

  select lower(email) into v_target_email
  from public.profiles
  where id = p_target_user_id;

  if p_role = 'admin' and v_target_email <> 'hartglobalfoundation@gmail.com' then
    raise exception 'Administrator role is reserved exclusively for hartglobalfoundation@gmail.com';
  end if;

  insert into public.user_roles (user_id, role, assigned_by)
  values (p_target_user_id, p_role, auth.uid())
  on conflict (user_id, role) do nothing;

  perform public.log_activity(
    auth.uid(),
    'role_assigned',
    'user_roles',
    p_target_user_id::text,
    jsonb_build_object('role', p_role)
  );
end;
$$;

-- 2. Mwalimu Hub Tool Redirection Setting on site_settings
alter table public.site_settings
  add column if not exists external_platform_open_new_tab boolean not null default true;

-- 3. Event Coupons & Promo Codes Table
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  description_en text,
  description_sw text,
  discount_type text not null check (discount_type in ('percent', 'fixed_kes')),
  discount_value numeric(12, 2) not null check (
    discount_value > 0
    and (discount_type <> 'percent' or discount_value <= 100)
  ),
  event_id uuid references public.events(id) on delete set null,
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  valid_from timestamptz,
  valid_until timestamptz,
  active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_coupons_code_upper
  on public.coupons (upper(code));

create index if not exists idx_coupons_event_active
  on public.coupons (event_id, active);

create or replace function public.normalize_coupon_code()
returns trigger
language plpgsql
as $$
begin
  new.code := upper(regexp_replace(trim(coalesce(new.code, '')), '\s+', '', 'g'));
  if char_length(new.code) < 3 or char_length(new.code) > 40 then
    raise exception 'Coupon code must be between 3 and 40 characters';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_coupons_normalize on public.coupons;
create trigger trg_coupons_normalize
  before insert or update on public.coupons
  for each row execute function public.normalize_coupon_code();

drop trigger if exists trg_coupons_updated_at on public.coupons;
create trigger trg_coupons_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

alter table public.coupons enable row level security;

drop policy if exists coupons_owner_admin_all on public.coupons;
create policy coupons_owner_admin_all on public.coupons
  for all
  using (public.is_cms_owner())
  with check (public.is_cms_owner());

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant select, insert, update, delete on public.coupons to authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on public.coupons to service_role;
  end if;
end;
$$;

-- 4. Track coupon usage cleanly on registrations
alter table public.registrations
  add column if not exists coupon_id uuid references public.coupons(id) on delete set null,
  add column if not exists coupon_code text,
  add column if not exists discount_kes numeric(12, 2) not null default 0 check (discount_kes >= 0);

-- 5. Safe Checkout Coupon Validation Preview RPC
create or replace function public.validate_event_coupon(
  p_event_id uuid,
  p_code text,
  p_subtotal_kes numeric default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_clean_code text := upper(regexp_replace(trim(coalesce(p_code, '')), '\s+', '', 'g'));
  v_coupon public.coupons%rowtype;
  v_subtotal numeric(12, 2) := greatest(0, coalesce(p_subtotal_kes, 0));
  v_discount numeric(12, 2) := 0;
begin
  if v_clean_code = '' then
    return jsonb_build_object(
      'valid', false,
      'reason', 'Enter a coupon code first.',
      'discount_kes', 0,
      'final_total_kes', v_subtotal
    );
  end if;

  select * into v_coupon
  from public.coupons
  where upper(code) = v_clean_code
  limit 1;

  if not found or not v_coupon.active then
    return jsonb_build_object(
      'valid', false,
      'reason', 'Coupon code is invalid or inactive.',
      'discount_kes', 0,
      'final_total_kes', v_subtotal
    );
  end if;

  if v_coupon.valid_from is not null and v_coupon.valid_from > now() then
    return jsonb_build_object(
      'valid', false,
      'reason', 'This coupon is not yet active.',
      'discount_kes', 0,
      'final_total_kes', v_subtotal
    );
  end if;

  if v_coupon.valid_until is not null and v_coupon.valid_until < now() then
    return jsonb_build_object(
      'valid', false,
      'reason', 'This coupon has expired.',
      'discount_kes', 0,
      'final_total_kes', v_subtotal
    );
  end if;

  if v_coupon.event_id is not null and p_event_id is not null and v_coupon.event_id <> p_event_id then
    return jsonb_build_object(
      'valid', false,
      'reason', 'This coupon applies to a different event.',
      'discount_kes', 0,
      'final_total_kes', v_subtotal
    );
  end if;

  if v_coupon.max_uses is not null and v_coupon.used_count >= v_coupon.max_uses then
    return jsonb_build_object(
      'valid', false,
      'reason', 'This coupon has reached its maximum usage limit.',
      'discount_kes', 0,
      'final_total_kes', v_subtotal
    );
  end if;

  if v_coupon.discount_type = 'percent' then
    v_discount := round(v_subtotal * (v_coupon.discount_value / 100.0), 2);
  else
    v_discount := v_coupon.discount_value;
  end if;

  v_discount := least(v_subtotal, greatest(0, v_discount));

  return jsonb_build_object(
    'valid', true,
    'coupon_id', v_coupon.id,
    'code', v_coupon.code,
    'discount_type', v_coupon.discount_type,
    'discount_value', v_coupon.discount_value,
    'discount_kes', v_discount,
    'final_total_kes', greatest(0, v_subtotal - v_discount),
    'description_en', v_coupon.description_en,
    'description_sw', v_coupon.description_sw
  );
end;
$$;

-- 6. Atomic Event Registration With Server-Verified Coupon Discount
create or replace function public.register_for_event_with_coupon(
  p_event_id uuid,
  p_ticket_type_id uuid,
  p_quantity integer,
  p_attendee_name text,
  p_coupon_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_event public.events%rowtype;
  v_tier public.ticket_types%rowtype;
  v_coupon public.coupons%rowtype;
  v_clean_coupon text := upper(regexp_replace(trim(coalesce(p_coupon_code, '')), '\s+', '', 'g'));
  v_has_coupon boolean := false;
  v_subtotal numeric(12, 2);
  v_discount numeric(12, 2) := 0;
  v_total_amount numeric(12, 2);
  v_is_free boolean;
  v_reg_id uuid;
  v_clean_name text := left(trim(coalesce(p_attendee_name, '')), 140);
  v_idx integer;
  v_code text;
  v_qr_token text;
  v_token_hash text;
  v_issued_codes text[] := array[]::text[];
  v_issued_tickets jsonb := '[]'::jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required to register for events';
  end if;

  if p_quantity is null or p_quantity < 1 or p_quantity > 50 then
    raise exception 'Quantity must be between 1 and 50 tickets per registration';
  end if;

  if char_length(v_clean_name) < 2 then
    raise exception 'Valid attendee name is required';
  end if;

  select * into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'Event not found';
  end if;

  if not (
    v_event.status = 'published'
    or (
      v_event.status = 'scheduled'
      and v_event.scheduled_publish_at is not null
      and v_event.scheduled_publish_at <= now()
    )
  ) then
    raise exception 'Event is not open for public registration';
  end if;

  if v_event.registration_deadline is not null and v_event.registration_deadline < now() then
    raise exception 'Event registration deadline has passed';
  end if;

  if exists (
    select 1
    from public.registrations r
    where r.event_id = p_event_id
      and r.user_id = v_user_id
      and r.status in ('pending', 'confirmed')
  ) then
    raise exception 'Duplicate registration: you already hold an active registration for this event';
  end if;

  if v_event.capacity > 0 and (v_event.registered_count + p_quantity) > v_event.capacity then
    raise exception 'Insufficient event capacity remaining';
  end if;

  select * into v_tier
  from public.ticket_types
  where id = p_ticket_type_id and event_id = p_event_id
  for update;

  if not found then
    raise exception 'Ticket tier not found for this event';
  end if;

  if v_tier.status <> 'active' then
    raise exception 'Selected ticket tier is not currently available';
  end if;

  if v_tier.sales_end_at is not null and v_tier.sales_end_at < now() then
    raise exception 'Ticket sales window has closed for this tier';
  end if;

  if p_quantity < v_tier.min_quantity or p_quantity > v_tier.max_quantity then
    raise exception 'Ticket quantity must be between % and % for this category', v_tier.min_quantity, v_tier.max_quantity;
  end if;

  if (v_tier.quantity_sold + p_quantity) > v_tier.quantity_total then
    raise exception 'Not enough tickets remaining in this tier';
  end if;

  v_subtotal := case
    when (v_tier.tier = 'free' or v_tier.price_kes = 0) then 0
    else (v_tier.price_kes * p_quantity)
  end;

  if v_clean_coupon <> '' and v_subtotal > 0 then
    select * into v_coupon
    from public.coupons
    where upper(code) = v_clean_coupon
    for update;

    if not found or not v_coupon.active then
      raise exception 'Coupon code "%" is invalid or inactive', v_clean_coupon;
    end if;

    if v_coupon.valid_from is not null and v_coupon.valid_from > now() then
      raise exception 'Coupon code "%" is not active yet', v_clean_coupon;
    end if;

    if v_coupon.valid_until is not null and v_coupon.valid_until < now() then
      raise exception 'Coupon code "%" has expired', v_clean_coupon;
    end if;

    if v_coupon.event_id is not null and v_coupon.event_id <> p_event_id then
      raise exception 'Coupon code "%" is not valid for this event', v_clean_coupon;
    end if;

    if v_coupon.max_uses is not null and v_coupon.used_count >= v_coupon.max_uses then
      raise exception 'Coupon code "%" has reached its redemption limit', v_clean_coupon;
    end if;

    if v_coupon.discount_type = 'percent' then
      v_discount := round(v_subtotal * (v_coupon.discount_value / 100.0), 2);
    else
      v_discount := v_coupon.discount_value;
    end if;

    v_discount := least(v_subtotal, greatest(0, v_discount));
    v_has_coupon := true;

    update public.coupons
    set used_count = used_count + 1,
        updated_at = now()
    where id = v_coupon.id;
  end if;

  v_total_amount := greatest(0, v_subtotal - v_discount);
  v_is_free := (v_total_amount = 0);

  update public.ticket_types
  set quantity_sold = quantity_sold + p_quantity,
      status = case
        when (quantity_sold + p_quantity) >= quantity_total then 'sold-out'
        else status
      end
  where id = v_tier.id;

  update public.events
  set registered_count = registered_count + p_quantity
  where id = v_event.id;

  insert into public.registrations (
    event_id,
    user_id,
    ticket_type_id,
    quantity,
    total_amount_kes,
    coupon_id,
    coupon_code,
    discount_kes,
    payment_status,
    status
  )
  values (
    v_event.id,
    v_user_id,
    v_tier.id,
    p_quantity,
    v_total_amount,
    case when v_has_coupon then v_coupon.id else null end,
    case when v_has_coupon then v_coupon.code else null end,
    v_discount,
    case when v_is_free then 'free' else 'pending' end,
    case when v_is_free then 'confirmed' else 'pending' end
  )
  returning id into v_reg_id;

  if v_is_free then
    for v_idx in 1..p_quantity loop
      v_code := 'MHK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
      v_qr_token := replace(gen_random_uuid()::text, '-', '') || substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
      v_token_hash := encode(sha256(convert_to(v_qr_token, 'UTF8')), 'hex');

      insert into public.tickets (
        registration_id,
        event_id,
        user_id,
        ticket_code,
        qr_token,
        token_hash,
        attendee_name,
        ticket_category,
        payment_status,
        check_in_status
      )
      values (
        v_reg_id,
        v_event.id,
        v_user_id,
        v_code,
        v_qr_token,
        v_token_hash,
        v_clean_name,
        v_tier.name_en,
        'free',
        'unused'
      );

      v_issued_codes := array_append(v_issued_codes, v_code);
      v_issued_tickets := v_issued_tickets || jsonb_build_array(
        jsonb_build_object(
          'ticket_code', v_code,
          'qr_token', v_qr_token,
          'attendee_name', v_clean_name,
          'ticket_category', v_tier.name_en
        )
      );
    end loop;
  end if;

  perform public.log_activity(
    v_user_id,
    'registration_created',
    'registrations',
    v_reg_id::text,
    jsonb_build_object(
      'event_id', v_event.id,
      'tier', v_tier.tier,
      'quantity', p_quantity,
      'subtotal_kes', v_subtotal,
      'discount_kes', v_discount,
      'coupon_code', case when v_has_coupon then v_coupon.code else null end,
      'total_amount_kes', v_total_amount,
      'is_free', v_is_free
    )
  );

  return jsonb_build_object(
    'registration_id', v_reg_id,
    'status', case when v_is_free then 'confirmed' else 'pending' end,
    'payment_status', case when v_is_free then 'free' else 'pending' end,
    'subtotal_kes', v_subtotal,
    'discount_kes', v_discount,
    'coupon_code', case when v_has_coupon then v_coupon.code else null end,
    'total_amount_kes', v_total_amount,
    'ticket_codes', v_issued_codes,
    'tickets', v_issued_tickets
  );
end;
$$;

revoke all on function public.validate_event_coupon(uuid, text, numeric) from public;
revoke all on function public.register_for_event_with_coupon(uuid, uuid, integer, text, text) from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.validate_event_coupon(uuid, text, numeric) to authenticated;
    grant execute on function public.register_for_event_with_coupon(uuid, uuid, integer, text, text) to authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.validate_event_coupon(uuid, text, numeric) to service_role;
    grant execute on function public.register_for_event_with_coupon(uuid, uuid, integer, text, text) to service_role;
  end if;
end;
$$;

do $$
begin
  perform pg_notify('pgrst', 'reload schema');
exception
  when others then
    null;
end;
$$;
-- <<< END 013_coupons_single_admin_and_tool_redirect.sql <<<



