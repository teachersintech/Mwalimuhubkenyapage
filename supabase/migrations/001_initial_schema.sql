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
