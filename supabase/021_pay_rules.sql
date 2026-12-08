-- 021 · Payment rules: several ways to pay, per business and per service, chosen by the customer.
-- pay_rules (jsonb) on providers (the default) and services (an override, null = use the default):
--   options            which ways customers may pay, in display order; the first is the recommended one
--                      visit = at the visit · deposit = part now, rest at the visit · full = all now · after = receipt after the session
--                      (reserved for card payments: card = card kept on file, charged only on a no-show · plan = instalments)
--   deposit            { type: "pct" | "fixed", value }
--   full_discount_pct  saving for paying everything now
--   plan               [{ pct, when: "booking" | "days_before", days }]   (reserved)
-- Slot never holds money: every option pays the business directly.

alter table public.providers add column if not exists pay_rules jsonb;
alter table public.services add column if not exists pay_rules jsonb;
alter table public.bookings add column if not exists pay_option text check (pay_option in ('visit', 'deposit', 'full', 'after', 'card', 'plan'));

-- The rule that applies to a service: its own, else the business's, else the business's older single setting.
create or replace function public._pay_rule(p_p public.providers, p_s public.services)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(p_s.pay_rules, p_p.pay_rules,
    case p_p.pay_policy
      when 'full' then jsonb_build_object('options', jsonb_build_array('full'))
      when 'deposit' then jsonb_build_object('options', jsonb_build_array('deposit'), 'deposit', jsonb_build_object('type', 'pct', 'value', coalesce(p_p.deposit_pct, 20)))
      else jsonb_build_object('options', jsonb_build_array('visit')) end);
$$;

-- What's due now for a booking, by the option chosen.
create or replace function public._due_now(p_rule jsonb, p_option text, p_amount numeric)
returns numeric language sql immutable set search_path = '' as $$
  select case when coalesce(p_amount, 0) <= 0 then 0
    when p_option = 'full' then p_amount
    when p_option = 'deposit' then least(p_amount, greatest(1, case when p_rule #>> '{deposit,type}' = 'fixed'
      then coalesce((p_rule #>> '{deposit,value}')::numeric, 0) else round(p_amount * coalesce((p_rule #>> '{deposit,value}')::numeric, 20) / 100.0, 2) end))
    when p_option = 'plan' then least(p_amount, round(p_amount * coalesce((p_rule #>> '{plan,0,pct}')::numeric, 30) / 100.0, 2))
    else 0 end;
$$;

create or replace function public._booking_deposit()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare v_p public.providers; v_s public.services;
begin
  if not new.is_block and new.deposit = 0 and new.channel <> 'walkin' and new.status = 'held' then
    select * into v_p from public.providers where id = new.provider_id;
    select * into v_s from public.services where id = new.service_id;
    new.deposit := public._due_now(public._pay_rule(v_p, v_s), coalesce(new.pay_option, (public._pay_rule(v_p, v_s) #>> '{options,0}')), new.amount);
    if new.deposit > 0 then new.payment_status := 'pending'; end if;
  end if;
  return new;
end $function$;

-- Booking with a chosen way to pay. An option that needs money now always goes through checkout (held), whatever the caller asks.
drop function if exists public.book_slot(text, uuid, timestamptz, text, text, text, integer, uuid);
drop function if exists public.hold_slot(text, uuid, timestamptz, text, text, text, integer, integer, boolean, uuid);
create or replace function public.hold_slot(p_handle text, p_service_id uuid, p_starts_at timestamptz, p_client_name text, p_client_phone text,
  p_channel text default 'web', p_seats integer default 1, p_hold_minutes integer default 10, p_confirm boolean default false, p_staff_id uuid default null, p_pay text default null)
returns json language plpgsql security definer set search_path = '' as $function$
declare
  v_p public.providers; v_s public.services; v_end timestamptz; v_pass public.passes; v_pass_id uuid; v_who json; v_rule jsonb; v_opt text; v_off numeric := 0;
  v_phone text := regexp_replace(coalesce(p_client_phone,''), '\D', '', 'g');
  v_new_pass boolean := false; v_id uuid; v_price numeric; v_amount numeric := 0; v_list numeric; v_disc int := 0; v_confirm boolean := p_confirm;
  v_channel text := case when p_channel in ('web','whatsapp','instagram','google','linkedin','walkin','api','agent','facebook','tiktok','other') then p_channel else 'other' end;
  v_seats int := greatest(1, least(coalesce(p_seats, 1), 50));
  v_exp timestamptz := now() + make_interval(mins => greatest(2, least(coalesce(p_hold_minutes, 10), 30)));
begin
  if length(trim(coalesce(p_client_name,''))) < 2 then raise exception 'name_required'; end if;
  if length(v_phone) < 8 then raise exception 'phone_required'; end if;
  select * into v_p from public.providers where handle = lower(p_handle) for update;
  if not found then raise exception 'provider_not_found'; end if;
  perform public._release_expired(v_p.id);
  select * into v_s from public.services where id = p_service_id and provider_id = v_p.id and active;
  if not found then raise exception 'service_not_found'; end if;
  if v_s.capacity = 1 then v_seats := 1; end if;
  v_end := public._check_slot(v_p.id, v_s.id, p_starts_at, null, v_seats);
  v_who := public._assign(v_p, v_s, p_starts_at, v_end, null, p_staff_id);
  -- how they pay
  v_rule := public._pay_rule(v_p, v_s);
  v_opt := coalesce(nullif(p_pay, ''), v_rule #>> '{options,0}', 'visit');
  if v_opt in ('card', 'plan') or not (v_rule -> 'options') ? v_opt then
    if p_pay is not null then raise exception 'pay_option_invalid'; end if;
    v_opt := coalesce(v_rule #>> '{options,0}', 'visit');
  end if;
  v_price := v_s.price;
  if v_s.sessions = 1 and v_s.lastminute_pct > 0 and p_starts_at - now() <= make_interval(hours => v_s.lastminute_hours) then
    v_disc := v_s.lastminute_pct; v_price := round(v_s.price * (100 - v_s.lastminute_pct) / 100.0, 2);
  end if;
  if v_s.sessions > 1 then
    select * into v_pass from public.passes
      where provider_id = v_p.id and service_id = v_s.id and client_phone = v_phone and status = 'active' and credits_used < credits_total
      order by created_at limit 1 for update;
    if not found then
      insert into public.passes (provider_id, service_id, client_phone, client_name, credits_total, amount, status)
        values (v_p.id, v_s.id, v_phone, trim(p_client_name), v_s.sessions, v_s.price, 'pending') returning * into v_pass;
      v_amount := v_s.price; v_new_pass := true;
    end if;
    update public.passes set credits_used = credits_used + 1 where id = v_pass.id returning * into v_pass;
    v_pass_id := v_pass.id; v_list := v_amount;
  else
    v_amount := v_price * v_seats; v_list := v_s.price * v_seats;
  end if;
  -- paying everything now can earn a saving
  if v_opt = 'full' and v_amount > 0 then
    v_off := least(50, greatest(0, coalesce((v_rule ->> 'full_discount_pct')::numeric, 0)));
    if v_off > 0 then v_amount := round(v_amount * (100 - v_off) / 100.0, 2); end if;
  end if;
  -- money due now means checkout first (walk-ins added at the desk are paid there)
  if v_confirm and v_channel <> 'walkin' and public._due_now(v_rule, v_opt, v_amount) > 0 then v_confirm := false; end if;
  begin
    insert into public.bookings (provider_id, service_id, pass_id, client_name, client_phone, starts_at, ends_at,
                                 amount, list_price, seats, channel, status, hold_expires_at, staff_id, resource_id, pay_option)
      values (v_p.id, v_s.id, v_pass_id, trim(p_client_name), v_phone, p_starts_at, v_end, v_amount, v_list, v_seats, v_channel,
              case when v_confirm then 'confirmed' else 'held' end, case when v_confirm then null else v_exp end,
              nullif(v_who->>'staff_id', '')::uuid, nullif(v_who->>'resource_id', '')::uuid, v_opt)
      returning id into v_id;
  exception when exclusion_violation then raise exception 'slot_taken';
  end;
  if v_confirm and v_new_pass then update public.passes set status = 'active' where id = v_pass_id; end if;
  return json_build_object('booking_id', v_id, 'status', case when v_confirm then 'confirmed' else 'held' end,
    'hold_expires_at', case when v_confirm then null else v_exp end,
    'starts_at', p_starts_at, 'ends_at', v_end, 'amount', v_amount, 'list_price', v_list, 'discount_pct', v_disc, 'pay_option', v_opt, 'pay_now_off', v_off,
    'due_now', public._due_now(v_rule, v_opt, v_amount),
    'currency', v_p.currency, 'new_pass', v_new_pass, 'seats', v_seats, 'staff_id', v_who->>'staff_id',
    'staff_name', (select name from public.staff where id = nullif(v_who->>'staff_id', '')::uuid),
    'credits_left', case when v_pass_id is null then null else v_pass.credits_total - v_pass.credits_used end);
end $function$;
create or replace function public.book_slot(p_handle text, p_service_id uuid, p_starts_at timestamptz, p_client_name text, p_client_phone text,
  p_channel text default 'web', p_seats integer default 1, p_staff_id uuid default null, p_pay text default null)
returns json language sql security definer set search_path = '' as $$
  select public.hold_slot(p_handle, p_service_id, p_starts_at, p_client_name, p_client_phone, p_channel, p_seats, 15, true, p_staff_id, p_pay);
$$;
revoke all on function public.hold_slot(text, uuid, timestamptz, text, text, text, integer, integer, boolean, uuid, text) from public;
revoke all on function public.book_slot(text, uuid, timestamptz, text, text, text, integer, uuid, text) from public;
grant execute on function public.hold_slot(text, uuid, timestamptz, text, text, text, integer, integer, boolean, uuid, text) to anon, authenticated, service_role;
grant execute on function public.book_slot(text, uuid, timestamptz, text, text, text, integer, uuid, text) to anon, authenticated, service_role;

-- 021b · Upfront options (deposit, pay now) apply only once the business can take money online (payment_mode = 'link').
create or replace function public._pay_rule(p_p public.providers, p_s public.services)
returns jsonb language plpgsql stable set search_path = '' as $$
declare r jsonb; o jsonb;
begin
  r := coalesce(p_s.pay_rules, p_p.pay_rules,
    case p_p.pay_policy
      when 'full' then jsonb_build_object('options', jsonb_build_array('full'))
      when 'deposit' then jsonb_build_object('options', jsonb_build_array('deposit'), 'deposit', jsonb_build_object('type', 'pct', 'value', coalesce(p_p.deposit_pct, 20)))
      else jsonb_build_object('options', jsonb_build_array('visit')) end);
  if coalesce(p_p.payment_mode, 'venue') <> 'link' then
    select coalesce(jsonb_agg(x), '[]'::jsonb) into o from jsonb_array_elements_text(r -> 'options') x where x not in ('full', 'deposit', 'card', 'plan');
    if jsonb_array_length(o) = 0 then o := '["visit"]'::jsonb; end if;
    r := jsonb_set(r, '{options}', o);
  end if;
  return r;
end $$;
