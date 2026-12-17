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
