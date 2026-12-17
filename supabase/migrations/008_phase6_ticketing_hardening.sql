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
