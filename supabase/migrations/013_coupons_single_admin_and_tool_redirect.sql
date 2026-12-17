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

  -- Ensure profile row exists before assigning admin role
  insert into public.profiles (id, full_name, email, preferred_language)
  values (v_uid, 'Mwalimu Hub Administrator', v_email, 'en')
  on conflict (id) do update
    set email = excluded.email;

  -- Enforce strictly single owner-admin account (removes any stale admin role elsewhere & removes 'member' from owner)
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

-- Immediate idempotent role sync if hartglobalfoundation@gmail.com already exists in auth.users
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

-- Restrict assigning 'admin' exclusively to the protected owner email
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

-- 3. Event Coupons & Promo Codes Table (Admin CMS Management + Atomic Checkout Discounts)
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

-- 5. Safe Checkout Coupon Validation Preview RPC (prevents public coupon table scraping)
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

-- 7. Refresh Supabase PostgREST schema cache
do $$
begin
  perform pg_notify('pgrst', 'reload schema');
exception
  when others then
    null;
end;
$$;
