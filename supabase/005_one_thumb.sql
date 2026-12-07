-- Slot 005: one-thumb operations
-- * how a booking was paid (cash / card / transfer-UPI / online)
-- * when the reminder went out (so the morning brief knows who still needs one)
-- * blocked time (lunch, break, personal) that nobody can book over
-- * Facebook and TikTok as tracked channels

alter table public.bookings
  add column if not exists pay_method  text check (pay_method in ('cash','card','transfer','online','other')),
  add column if not exists reminded_at timestamptz,
  add column if not exists is_block    boolean not null default false;

alter table public.bookings drop constraint if exists bookings_channel_check;
alter table public.bookings add constraint bookings_channel_check
  check (channel in ('web','whatsapp','instagram','google','linkedin','facebook','tiktok','walkin','api','agent','other'));

-- A block always takes the whole time, whatever service it is filed under.
create or replace function public._booking_defaults() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select (s.capacity = 1 or new.is_block) into new.exclusive from public.services s where s.id = new.service_id;
  if new.list_price is null then new.list_price := new.amount; end if;
  if new.is_block then new.amount := 0; new.paid := true; end if;
  return new;
end $$;
drop trigger if exists booking_defaults on public.bookings;
create trigger booking_defaults before insert or update of service_id, is_block on public.bookings
  for each row execute function public._booking_defaults();

-- Blocks are private: never logged as bookings on the live feed.
create or replace function public._booking_log() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_actor text := case when (select auth.uid()) = new.provider_id then 'provider'
                             when (select auth.uid()) is null and current_setting('request.jwt.claims', true) is not null then 'client'
                             else 'system' end;
        v_data jsonb := jsonb_build_object('client', new.client_name, 'starts_at', new.starts_at, 'service_id', new.service_id, 'amount', new.amount, 'seats', new.seats);
begin
  if new.is_block then return new; end if;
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
    insert into public.booking_events (provider_id, booking_id, type, channel, actor, data) values (new.provider_id, new.id, 'paid', new.channel, v_actor, v_data || jsonb_build_object('method', new.pay_method));
  end if;
  return new;
end $$;

-- A block can't be placed over people who are already booked (including group classes).
create or replace function public._block_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_block and new.status not in ('cancelled','released') and exists (
    select 1 from public.bookings b
    where b.provider_id = new.provider_id and b.id <> new.id and not b.is_block
      and b.status not in ('cancelled','released') and not (b.status = 'held' and b.hold_expires_at < now())
      and b.starts_at < new.ends_at and b.ends_at > new.starts_at) then
    raise exception 'slot_taken' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists block_guard on public.bookings;
create trigger block_guard before insert or update of starts_at, ends_at, is_block, status on public.bookings
  for each row execute function public._block_guard();
