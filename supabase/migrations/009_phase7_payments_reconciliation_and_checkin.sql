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
