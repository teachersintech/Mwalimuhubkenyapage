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
