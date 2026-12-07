-- Slot 006: real payments
-- * Each business picks a policy: pay at venue, deposit (x%), or pay in full when booking
-- * No-show protection: deposit is kept on a no-show; optional no-show fee %
-- * Gateways: Stripe (cards, Apple/Google Pay), Razorpay (India: UPI, cards), direct UPI, or the business's own payment link
-- * Gateway webhooks (server only) mark payments paid and confirm the slot; client "I've paid" claims wait for owner verification

alter table public.providers
  add column if not exists pay_policy     text not null default 'venue' check (pay_policy in ('venue','deposit','full')),
  add column if not exists deposit_pct    int  not null default 20 check (deposit_pct between 5 and 100),
  add column if not exists noshow_fee_pct int  not null default 0  check (noshow_fee_pct between 0 and 100),
  add column if not exists gateway        text not null default 'link' check (gateway in ('link','stripe','razorpay','upi')),
  add column if not exists upi_id         text check (upi_id is null or upi_id ~ '^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,64}$');

-- Existing "payment link" businesses keep prepaying in full.
update public.providers set pay_policy = 'full' where payment_mode = 'link' and pay_policy = 'venue';

alter table public.bookings
  add column if not exists deposit        numeric(12,2) not null default 0,   -- due online when booking
  add column if not exists prepaid        numeric(12,2) not null default 0,   -- collected online so far
  add column if not exists payment_status text not null default 'none'
    check (payment_status in ('none','pending','verify','paid','refund_due','refunded'));

create table if not exists public.payments (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references public.bookings(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  amount      numeric(12,2) not null check (amount > 0),
  currency    text not null,
  gateway     text not null check (gateway in ('stripe','razorpay','upi','link','demo')),
  status      text not null default 'created' check (status in ('created','paid','failed','refunded')),
  gateway_ref text,
  checkout_url text,
  created_at  timestamptz not null default now(),
  paid_at     timestamptz
);
create index if not exists payments_booking_idx on public.payments (booking_id);
create index if not exists payments_provider_idx on public.payments (provider_id, created_at desc);
alter table public.payments enable row level security;
drop policy if exists "payments owner read" on public.payments;
create policy "payments owner read" on public.payments for select to authenticated using ((select auth.uid()) = provider_id);

-- New channels reach the booking engine too.
do $$
declare d text := pg_get_functiondef('public.hold_slot(text,uuid,timestamptz,text,text,text,int,int,boolean)'::regprocedure);
begin
  if position('''facebook''' in d) = 0 then
    execute replace(d, '''agent'',''other'') then p_channel', '''agent'',''facebook'',''tiktok'',''other'') then p_channel');
  end if;
end $$;

-- Deposit for a booking under the business's policy.
create or replace function public._deposit_for(p_provider uuid, p_amount numeric) returns numeric
language sql stable security definer set search_path = '' as $$
  select case when coalesce(p_amount, 0) <= 0 then 0
              when p.pay_policy = 'full' then p_amount
              when p.pay_policy = 'deposit' then least(p_amount, greatest(1, round(p_amount * p.deposit_pct / 100.0, 2)))
              else 0 end
  from public.providers p where p.id = p_provider;
$$;

-- New online bookings carry their deposit.
create or replace function public._booking_deposit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not new.is_block and new.deposit = 0 and new.channel <> 'walkin' and new.status = 'held' then
    new.deposit := public._deposit_for(new.provider_id, new.amount);
    if new.deposit > 0 then new.payment_status := 'pending'; end if;
  end if;
  return new;
end $$;
drop trigger if exists booking_deposit on public.bookings;
create trigger booking_deposit before insert on public.bookings for each row execute function public._booking_deposit();

-- The client says they paid (UPI app or the business's own link): confirm the slot, owner verifies the money.
create or replace function public.claim_payment(p_id uuid, p_method text default 'transfer') returns json
language plpgsql security definer set search_path = '' as $$
declare v_b public.bookings;
begin
  perform public.confirm_booking(p_id, null);
  update public.bookings set payment_status = case when deposit > 0 and payment_status in ('none','pending') then 'verify' else payment_status end,
         pay_method = coalesce(pay_method, case when p_method in ('cash','card','transfer','online','other') then p_method else 'transfer' end)
   where id = p_id returning * into v_b;
  return json_build_object('status', v_b.status, 'payment_status', v_b.payment_status);
end $$;
grant execute on function public.claim_payment(uuid, text) to anon, authenticated;

-- Server only: a gateway confirmed money arrived.
create or replace function public.mark_payment_paid(p_payment_id uuid, p_ref text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_pay public.payments; v_b public.bookings; v_conflict boolean := false;
begin
  select * into v_pay from public.payments where id = p_payment_id for update;
  if not found then raise exception 'payment_not_found'; end if;
  if v_pay.status = 'paid' then return json_build_object('status','already_paid'); end if;
  update public.payments set status = 'paid', gateway_ref = p_ref, paid_at = now() where id = p_payment_id;
  select * into v_b from public.bookings where id = v_pay.booking_id for update;
  if v_b.status = 'held' or v_b.status = 'released' then
    begin
      update public.bookings set status = 'confirmed', hold_expires_at = null where id = v_b.id;
    exception when exclusion_violation then v_conflict := true;
    end;
  end if;
  update public.bookings set prepaid = prepaid + v_pay.amount,
         paid = (prepaid + v_pay.amount) >= amount,
         pay_method = coalesce(pay_method, 'online'),
         payment_status = case when v_conflict then 'refund_due' else 'paid' end,
         note = trim(coalesce(note,'') || ' pay:' || coalesce(p_ref,''))
   where id = v_b.id;
  return json_build_object('status', case when v_conflict then 'refund_due' else 'paid' end, 'booking_id', v_b.id);
end $$;
revoke execute on function public.mark_payment_paid(uuid, text) from public, anon, authenticated;
revoke execute on function public._deposit_for(uuid, numeric) from public, anon, authenticated;

-- Holds that are waiting on a payment get 15 minutes (gateways need a little longer than 10).
-- The pass now shows the payment state and policy.
create or replace function public.get_pass(p_id uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', b.id, 'starts_at', b.starts_at, 'ends_at', b.ends_at, 'status', b.status, 'hold_expires_at', b.hold_expires_at,
    'amount', b.amount, 'list_price', b.list_price, 'paid', b.paid, 'seats', b.seats, 'channel', b.channel,
    'deposit', b.deposit, 'prepaid', b.prepaid, 'payment_status', b.payment_status,
    'client_first', split_part(b.client_name, ' ', 1),
    'service', json_build_object('id', s.id, 'name', s.name, 'duration_min', s.duration_min, 'sessions', s.sessions, 'mode', s.mode,
      'meet_url', s.meet_url, 'capacity', s.capacity, 'kind', s.kind),
    'provider', json_build_object('handle', p.handle, 'display_name', p.display_name, 'whatsapp', p.whatsapp, 'timezone', p.timezone,
      'currency', p.currency, 'location', p.location, 'maps_url', p.maps_url, 'cutoff_hours', p.cutoff_hours,
      'payment_mode', p.payment_mode, 'payment_link', p.payment_link, 'buffer_min', p.buffer_min, 'id', p.id,
      'pay_policy', p.pay_policy, 'deposit_pct', p.deposit_pct, 'noshow_fee_pct', p.noshow_fee_pct, 'gateway', p.gateway, 'upi_id', p.upi_id),
    'credits', case when ps.id is null then null else json_build_object('total', ps.credits_total, 'used', ps.credits_used) end)
  from public.bookings b
  join public.services s on s.id = b.service_id
  join public.providers p on p.id = b.provider_id
  left join public.passes ps on ps.id = b.pass_id
  where b.id = p_id;
$$;
