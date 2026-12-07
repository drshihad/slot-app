-- Slot Engine v1: one inventory core for every channel.
-- Offers (services) can be 1-on-1 appointments or group classes with seats.
-- Every booking passes through: held -> confirmed -> completed/no_show, or -> released/cancelled.
-- All writes for one provider are serialised by locking the provider row, so two channels can never
-- sell the same seat. The exclusion constraint stays as a second safety net for 1-on-1 bookings.

-- ---------- Offers ----------
alter table public.services
  add column if not exists kind text not null default 'appointment' check (kind in ('appointment','class','product')),
  add column if not exists capacity int not null default 1 check (capacity between 1 and 500),
  add column if not exists lastminute_pct int not null default 0 check (lastminute_pct between 0 and 90),
  add column if not exists lastminute_hours int not null default 3 check (lastminute_hours between 1 and 72);

-- ---------- Passes: only paid/confirmed passes carry usable credits ----------
alter table public.passes
  add column if not exists status text not null default 'active' check (status in ('pending','active','void'));

-- ---------- Bookings become inventory reservations ----------
alter table public.bookings
  add column if not exists channel text not null default 'web'
    check (channel in ('web','whatsapp','instagram','google','linkedin','walkin','api','agent','other')),
  add column if not exists seats int not null default 1 check (seats between 1 and 50),
  add column if not exists exclusive boolean not null default true,
  add column if not exists hold_expires_at timestamptz,
  add column if not exists list_price numeric(12,2);
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('held','confirmed','completed','cancelled','no_show','released'));
alter table public.bookings drop constraint if exists no_double_booking;
alter table public.bookings add constraint no_double_booking exclude using gist (
  provider_id with =, tstzrange(starts_at, ends_at, '[)') with &&
) where (exclusive and status not in ('cancelled','released'));
create index if not exists bookings_session_idx on public.bookings (service_id, starts_at) where status not in ('cancelled','released');
create index if not exists bookings_holds_idx on public.bookings (hold_expires_at) where status = 'held';

-- exclusive is decided by the offer, never by the caller
create or replace function public._booking_defaults() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select (s.capacity = 1) into new.exclusive from public.services s where s.id = new.service_id;
  if new.list_price is null then new.list_price := new.amount; end if;
  return new;
end $$;
drop trigger if exists booking_defaults on public.bookings;
create trigger booking_defaults before insert or update of service_id on public.bookings
  for each row execute function public._booking_defaults();

-- ---------- Event ledger: every change on every channel, in order ----------
create table if not exists public.booking_events (
  id          bigint generated always as identity primary key,
  provider_id uuid not null references public.providers(id) on delete cascade,
  booking_id  uuid not null references public.bookings(id) on delete cascade,
  type        text not null,   -- held, confirmed, released, cancelled, completed, no_show, moved, paid
  channel     text,
  actor       text not null default 'system', -- client, provider, system
  data        jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index if not exists booking_events_provider_idx on public.booking_events (provider_id, created_at desc);
create index if not exists booking_events_booking_idx on public.booking_events (booking_id);
alter table public.booking_events enable row level security;
create policy "events owner read" on public.booking_events for select using ((select auth.uid()) = provider_id);

create or replace function public._booking_log() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_actor text := case when (select auth.uid()) = new.provider_id then 'provider'
                             when (select auth.uid()) is null and current_setting('request.jwt.claims', true) is not null then 'client'
                             else 'system' end;
        v_data jsonb := jsonb_build_object('client', new.client_name, 'starts_at', new.starts_at, 'service_id', new.service_id, 'amount', new.amount, 'seats', new.seats);
begin
  if tg_op = 'INSERT' then
    insert into public.booking_events (provider_id, booking_id, type, channel, actor, data) values (new.provider_id, new.id, new.status, new.channel, v_actor, v_data);
    return new;
  end if;
  if new.status is distinct from old.status then
    insert into public.booking_events (provider_id, booking_id, type, channel, actor, data) values (new.provider_id, new.id, new.status, new.channel, v_actor, v_data);
  end if;
  if new.starts_at is distinct from old.starts_at then
    insert into public.booking_events (provider_id, booking_id, type, channel, actor, data)
      values (new.provider_id, new.id, 'moved', new.channel, v_actor, v_data || jsonb_build_object('from', old.starts_at));
  end if;
  if new.paid and not old.paid then
    insert into public.booking_events (provider_id, booking_id, type, channel, actor, data) values (new.provider_id, new.id, 'paid', new.channel, v_actor, v_data);
  end if;
  return new;
end $$;
drop trigger if exists booking_log on public.bookings;
create trigger booking_log after insert or update on public.bookings for each row execute function public._booking_log();

-- Package credits follow the booking: confirmed activates a new pass, release/cancel gives the credit back.
create or replace function public._booking_credits() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.pass_id is null or new.status is not distinct from old.status then return new; end if;
  if new.status in ('confirmed','completed') then
    update public.passes set status = 'active' where id = new.pass_id and status = 'pending';
  elsif new.status in ('released','cancelled') and old.status in ('held','confirmed') then
    update public.passes set status = 'void' where id = new.pass_id and status = 'pending';
    update public.passes set credits_used = greatest(0, credits_used - 1) where id = new.pass_id and status = 'active';
  end if;
  return new;
end $$;
drop trigger if exists booking_credits on public.bookings;
create trigger booking_credits after update of status on public.bookings for each row execute function public._booking_credits();

-- ---------- Holds expire on their own ----------
create or replace function public._release_expired(p_provider uuid default null) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.bookings set status = 'released'
   where status = 'held' and hold_expires_at < now() and (p_provider is null or provider_id = p_provider);
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public._release_expired(uuid) from public, anon, authenticated;

-- ---------- The inventory check (hours, buffer, seats) ----------
drop function if exists public._check_slot(uuid, uuid, timestamptz, uuid);
create or replace function public._check_slot(p_provider uuid, p_service uuid, p_start timestamptz, p_exclude uuid, p_seats int default 1)
returns timestamptz language plpgsql stable security definer set search_path = '' as $$
declare v_p public.providers; v_s public.services; v_end timestamptz; v_local timestamp; v_taken int; v_buf interval;
begin
  select * into v_p from public.providers where id = p_provider;
  select * into v_s from public.services where id = p_service and provider_id = p_provider;
  if not found then raise exception 'service_not_found'; end if;
  if p_start < now() then raise exception 'slot_in_past'; end if;
  if p_start > now() + interval '90 days' then raise exception 'too_far_ahead'; end if;
  v_end := p_start + make_interval(mins => v_s.duration_min);
  v_local := p_start at time zone v_p.timezone;
  v_buf := make_interval(mins => v_p.buffer_min);
  if not exists (
    select 1 from public.availability a
    where a.provider_id = p_provider and (a.service_id is null or a.service_id = p_service)
      and a.weekday = extract(dow from v_local)::int and v_local::time >= a.start_time
      and (v_end at time zone v_p.timezone)::time <= a.end_time
      and (v_end at time zone v_p.timezone)::date = v_local::date
  ) then raise exception 'outside_hours'; end if;

  if v_s.capacity = 1 then
    if exists (select 1 from public.bookings b
      where b.provider_id = p_provider and b.status not in ('cancelled','released') and b.id is distinct from p_exclude
        and tstzrange(b.starts_at - v_buf, b.ends_at + v_buf, '[)') && tstzrange(p_start, v_end, '[)'))
    then raise exception 'slot_taken'; end if;
  else
    -- a class session blocks everything else, and only shares time with its own seats
    if exists (select 1 from public.bookings b
      where b.provider_id = p_provider and b.status not in ('cancelled','released') and b.id is distinct from p_exclude
        and tstzrange(b.starts_at - v_buf, b.ends_at + v_buf, '[)') && tstzrange(p_start, v_end, '[)')
        and not (b.service_id = p_service and b.starts_at = p_start))
    then raise exception 'slot_taken'; end if;
    select coalesce(sum(seats), 0) into v_taken from public.bookings b
      where b.service_id = p_service and b.starts_at = p_start and b.status not in ('cancelled','released') and b.id is distinct from p_exclude;
    if v_taken + p_seats > v_s.capacity then raise exception 'class_full'; end if;
  end if;
  return v_end;
end $$;
revoke all on function public._check_slot(uuid, uuid, timestamptz, uuid, int) from public, anon, authenticated;

-- ---------- Engine API ----------
-- hold_slot: reserve inventory for a few minutes (or confirm at once when no prepayment is needed).
create or replace function public.hold_slot(
  p_handle text, p_service_id uuid, p_starts_at timestamptz, p_client_name text, p_client_phone text,
  p_channel text default 'web', p_seats int default 1, p_hold_minutes int default 10, p_confirm boolean default false
) returns json language plpgsql security definer set search_path = '' as $$
declare
  v_p public.providers; v_s public.services; v_end timestamptz; v_pass public.passes; v_pass_id uuid;
  v_phone text := regexp_replace(coalesce(p_client_phone,''), '\D', '', 'g');
  v_new_pass boolean := false; v_id uuid; v_price numeric; v_amount numeric := 0; v_list numeric; v_disc int := 0;
  v_channel text := case when p_channel in ('web','whatsapp','instagram','google','linkedin','walkin','api','agent','other') then p_channel else 'other' end;
  v_seats int := greatest(1, least(coalesce(p_seats, 1), 50));
begin
  if length(trim(coalesce(p_client_name,''))) < 2 then raise exception 'name_required'; end if;
  if length(v_phone) < 8 then raise exception 'phone_required'; end if;
  -- lock the provider: every booking write for this provider happens one at a time
  select * into v_p from public.providers where handle = lower(p_handle) for update;
  if not found then raise exception 'provider_not_found'; end if;
  perform public._release_expired(v_p.id);
  select * into v_s from public.services where id = p_service_id and provider_id = v_p.id and active;
  if not found then raise exception 'service_not_found'; end if;
  if v_s.capacity = 1 then v_seats := 1; end if;
  v_end := public._check_slot(v_p.id, v_s.id, p_starts_at, null, v_seats);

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

  begin
    insert into public.bookings (provider_id, service_id, pass_id, client_name, client_phone, starts_at, ends_at,
                                 amount, list_price, seats, channel, status, hold_expires_at)
      values (v_p.id, v_s.id, v_pass_id, trim(p_client_name), v_phone, p_starts_at, v_end, v_amount, v_list, v_seats, v_channel,
              case when p_confirm then 'confirmed' else 'held' end,
              case when p_confirm then null else now() + make_interval(mins => greatest(2, least(coalesce(p_hold_minutes, 10), 30))) end)
      returning id into v_id;
  exception when exclusion_violation then raise exception 'slot_taken';
  end;
  if p_confirm and v_new_pass then update public.passes set status = 'active' where id = v_pass_id; end if;

  return json_build_object('booking_id', v_id, 'status', case when p_confirm then 'confirmed' else 'held' end,
    'hold_expires_at', case when p_confirm then null else now() + make_interval(mins => greatest(2, least(coalesce(p_hold_minutes, 10), 30))) end,
    'starts_at', p_starts_at, 'ends_at', v_end, 'amount', v_amount, 'list_price', v_list, 'discount_pct', v_disc,
    'currency', v_p.currency, 'new_pass', v_new_pass, 'seats', v_seats,
    'credits_left', case when v_pass_id is null then null else v_pass.credits_total - v_pass.credits_used end);
end $$;

-- confirm_booking: turn a hold into a booking. Marking it paid is reserved for the payment webhook (service role).
create or replace function public.confirm_booking(p_id uuid, p_payment_ref text default null) returns json
language plpgsql security definer set search_path = '' as $$
declare v_b public.bookings; v_paid boolean := (select auth.role()) = 'service_role' and p_payment_ref is not null;
begin
  select * into v_b from public.bookings where id = p_id;
  if not found then raise exception 'booking_not_found'; end if;
  perform 1 from public.providers where id = v_b.provider_id for update;
  select * into v_b from public.bookings where id = p_id;
  if v_b.status = 'confirmed' then
    if v_paid and not v_b.paid then update public.bookings set paid = true, note = coalesce(note,'') || ' pay:' || p_payment_ref where id = p_id; end if;
    return json_build_object('status','confirmed');
  end if;
  if v_b.status <> 'held' or v_b.hold_expires_at < now() then
    if v_b.status = 'held' then update public.bookings set status = 'released' where id = p_id; end if;
    raise exception 'hold_expired';
  end if;
  update public.bookings set status = 'confirmed', hold_expires_at = null, paid = v_paid,
    note = case when v_paid then 'pay:' || p_payment_ref else note end where id = p_id;
  return json_build_object('status','confirmed','paid', v_paid);
end $$;

create or replace function public.release_hold(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin update public.bookings set status = 'released' where id = p_id and status = 'held'; end $$;

-- book_slot: one-step booking used by the booking page (hold + confirm), now channel-aware.
drop function if exists public.book_slot(text, uuid, timestamptz, text, text);
create or replace function public.book_slot(
  p_handle text, p_service_id uuid, p_starts_at timestamptz, p_client_name text, p_client_phone text,
  p_channel text default 'web', p_seats int default 1
) returns json language sql security definer set search_path = '' as $$
  select public.hold_slot(p_handle, p_service_id, p_starts_at, p_client_name, p_client_phone, p_channel, p_seats, 10, true);
$$;

-- Occupancy for any channel: what is taken, without client details.
create or replace function public.get_occupancy(p_handle text, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz, service_id uuid, exclusive boolean, seats int)
language sql stable security definer set search_path = '' as $$
  select b.starts_at, b.ends_at, b.service_id, b.exclusive, b.seats
  from public.bookings b join public.providers p on p.id = b.provider_id
  where p.handle = lower(p_handle) and b.status not in ('cancelled','released')
    and not (b.status = 'held' and b.hold_expires_at < now())
    and b.starts_at < p_to and b.ends_at > p_from;
$$;
create or replace function public.get_busy(p_handle text, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select o.starts_at, o.ends_at from public.get_occupancy(p_handle, p_from, p_to) o;
$$;

create or replace function public.reschedule_booking(p_id uuid, p_new_start timestamptz) returns json
language plpgsql security definer set search_path = '' as $$
declare v_b public.bookings; v_p public.providers; v_end timestamptz;
begin
  select * into v_b from public.bookings where id = p_id;
  if not found then raise exception 'booking_not_active'; end if;
  select * into v_p from public.providers where id = v_b.provider_id for update;
  select * into v_b from public.bookings where id = p_id;
  if v_b.status <> 'confirmed' then raise exception 'booking_not_active'; end if;
  if now() > v_b.starts_at - make_interval(hours => v_p.cutoff_hours) then raise exception 'past_cutoff'; end if;
  perform public._release_expired(v_p.id);
  v_end := public._check_slot(v_b.provider_id, v_b.service_id, p_new_start, v_b.id, v_b.seats);
  begin
    update public.bookings set starts_at = p_new_start, ends_at = v_end where id = p_id;
  exception when exclusion_violation then raise exception 'slot_taken';
  end;
  return json_build_object('starts_at', p_new_start, 'ends_at', v_end);
end $$;

-- get_pass now includes channel, seats and price before discount
create or replace function public.get_pass(p_id uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', b.id, 'starts_at', b.starts_at, 'ends_at', b.ends_at, 'status', b.status, 'hold_expires_at', b.hold_expires_at,
    'amount', b.amount, 'list_price', b.list_price, 'paid', b.paid, 'seats', b.seats, 'channel', b.channel,
    'client_first', split_part(b.client_name, ' ', 1),
    'service', json_build_object('id', s.id, 'name', s.name, 'duration_min', s.duration_min, 'sessions', s.sessions, 'mode', s.mode,
      'meet_url', s.meet_url, 'capacity', s.capacity, 'kind', s.kind),
    'provider', json_build_object('handle', p.handle, 'display_name', p.display_name, 'whatsapp', p.whatsapp, 'timezone', p.timezone,
      'currency', p.currency, 'location', p.location, 'maps_url', p.maps_url, 'cutoff_hours', p.cutoff_hours,
      'payment_mode', p.payment_mode, 'payment_link', p.payment_link, 'buffer_min', p.buffer_min, 'id', p.id),
    'credits', case when ps.id is null then null else json_build_object('total', ps.credits_total, 'used', ps.credits_used) end)
  from public.bookings b
  join public.services s on s.id = b.service_id
  join public.providers p on p.id = b.provider_id
  left join public.passes ps on ps.id = b.pass_id
  where b.id = p_id;
$$;

revoke all on function public.hold_slot(text, uuid, timestamptz, text, text, text, int, int, boolean) from public;
revoke all on function public.confirm_booking(uuid, text) from public;
revoke all on function public.release_hold(uuid) from public;
revoke all on function public.book_slot(text, uuid, timestamptz, text, text, text, int) from public;
revoke all on function public.get_occupancy(text, timestamptz, timestamptz) from public;
grant execute on function public.hold_slot(text, uuid, timestamptz, text, text, text, int, int, boolean) to anon, authenticated, service_role;
grant execute on function public.confirm_booking(uuid, text) to anon, authenticated, service_role;
grant execute on function public.release_hold(uuid) to anon, authenticated, service_role;
grant execute on function public.book_slot(text, uuid, timestamptz, text, text, text, int) to anon, authenticated, service_role;
grant execute on function public.get_occupancy(text, timestamptz, timestamptz) to anon, authenticated, service_role;
revoke all on function public._booking_defaults() from public, anon, authenticated;
revoke all on function public._booking_log() from public, anon, authenticated;
revoke all on function public._booking_credits() from public, anon, authenticated;

-- Live updates to the provider's screens
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'booking_events') then
    alter publication supabase_realtime add table public.booking_events;
  end if;
end $$;
