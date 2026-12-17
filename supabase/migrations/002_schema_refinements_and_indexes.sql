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
