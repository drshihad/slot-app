-- 020 · Teams: several people (and rooms or chairs) selling time under one business.
--   staff       the people. role: owner (the account holder) · manager (runs the day, team, clients) · staff (sees and works their own day)
--   resources   rooms, chairs, pitches. A service listed on a resource needs one free for every booking.
--   availability.staff_id   a person's own working hours (none = the business hours)
--   bookings.staff_id / resource_id   who and where. staff_id null = the whole business (a closed hour blocks everyone).
-- A business with no staff rows works exactly as before.

create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  title text check (char_length(title) <= 60),
  role text not null default 'staff' check (role in ('owner', 'manager', 'staff')),
  user_id uuid references auth.users(id) on delete set null,
  email text check (char_length(email) <= 200),
  phone text check (char_length(phone) <= 20),
  color text check (char_length(color) <= 20),
  service_ids uuid[],                 -- null = every service
  bookable boolean not null default true,  -- false: a manager who doesn't see clients
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create unique index if not exists staff_user_once on public.staff(provider_id, user_id) where user_id is not null;
create index if not exists staff_provider on public.staff(provider_id) where active;

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  service_ids uuid[] not null default '{}',
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.availability add column if not exists staff_id uuid references public.staff(id) on delete cascade;
alter table public.bookings add column if not exists staff_id uuid references public.staff(id) on delete set null;
alter table public.bookings add column if not exists resource_id uuid references public.resources(id) on delete set null;
create index if not exists bookings_staff_time on public.bookings(staff_id, starts_at) where staff_id is not null;

-- One person can't be double-booked; one room can't hold two 1-on-1 bookings. (Overlaps with whole-business blocks are checked by the engine under the business lock.)
alter table public.bookings drop constraint if exists no_double_booking;
alter table public.bookings add constraint no_double_booking exclude using gist (
  provider_id with =, (coalesce(staff_id, '00000000-0000-0000-0000-000000000000'::uuid)) with =, tstzrange(starts_at, ends_at, '[)') with &&)
  where (exclusive and status <> all (array['cancelled', 'released']));
alter table public.bookings drop constraint if exists no_double_room;
alter table public.bookings add constraint no_double_room exclude using gist (
  resource_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
  where (resource_id is not null and exclusive and status <> all (array['cancelled', 'released']));

-- ---------- who is signed in, for this business ----------
create or replace function public.team_role(p_provider uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case when (select auth.uid()) = p_provider then 'owner'
    else (select s.role from public.staff s where s.provider_id = p_provider and s.user_id = (select auth.uid()) and s.active limit 1) end;
$$;
create or replace function public.team_staff_id(p_provider uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select s.id from public.staff s where s.provider_id = p_provider and s.user_id = (select auth.uid()) and s.active limit 1;
$$;
grant execute on function public.team_role(uuid), public.team_staff_id(uuid) to authenticated, anon;

-- ---------- access for managers and staff (owner policies stay as they are) ----------
alter table public.staff enable row level security;
alter table public.resources enable row level security;
drop policy if exists staff_owner on public.staff;
create policy staff_owner on public.staff for all using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);
drop policy if exists staff_manager on public.staff;
create policy staff_manager on public.staff for all using (public.team_role(provider_id) = 'manager' and role <> 'owner')
  with check (public.team_role(provider_id) = 'manager' and role = 'staff');
drop policy if exists staff_team_read on public.staff;
create policy staff_team_read on public.staff for select using (public.team_role(provider_id) is not null);
drop policy if exists resources_read on public.resources;
create policy resources_read on public.resources for select using (true);
drop policy if exists resources_write on public.resources;
create policy resources_write on public.resources for all using (public.team_role(provider_id) in ('owner', 'manager')) with check (public.team_role(provider_id) in ('owner', 'manager'));

drop policy if exists bookings_manager on public.bookings;
create policy bookings_manager on public.bookings for all using (public.team_role(provider_id) = 'manager') with check (public.team_role(provider_id) = 'manager');
drop policy if exists bookings_staff_read on public.bookings;
create policy bookings_staff_read on public.bookings for select using (public.team_role(provider_id) = 'staff' and (staff_id = public.team_staff_id(provider_id) or staff_id is null));
drop policy if exists bookings_staff_update on public.bookings;
create policy bookings_staff_update on public.bookings for update using (public.team_role(provider_id) = 'staff' and staff_id = public.team_staff_id(provider_id))
  with check (public.team_role(provider_id) = 'staff' and staff_id = public.team_staff_id(provider_id));
drop policy if exists bookings_staff_insert on public.bookings;
create policy bookings_staff_insert on public.bookings for insert with check (public.team_role(provider_id) = 'staff' and staff_id = public.team_staff_id(provider_id));

do $$ declare t text; begin
  foreach t in array array['passes', 'waitlist', 'clients', 'campaigns', 'crm_messages', 'club_ledger', 'club_redemptions', 'gift_cards'] loop
    execute format('drop policy if exists %I on public.%I', t || '_manager', t);
    execute format('create policy %I on public.%I for all using (public.team_role(provider_id) = ''manager'') with check (public.team_role(provider_id) = ''manager'')', t || '_manager', t);
  end loop;
  foreach t in array array['booking_events', 'funnel_events', 'wa_outbox'] loop
    execute format('drop policy if exists %I on public.%I', t || '_team', t);
    execute format('create policy %I on public.%I for select using (public.team_role(provider_id) in (''manager'', ''staff''))', t || '_team', t);
  end loop;
end $$;
-- Managers set people's working hours (their own rows only); business hours stay with the owner.
drop policy if exists hours_manager on public.availability;
create policy hours_manager on public.availability for all using (public.team_role(provider_id) = 'manager' and staff_id is not null)
  with check (public.team_role(provider_id) = 'manager' and staff_id is not null);

-- ---------- the engine ----------
-- Is this person working then? Their own hours if they have any, otherwise the business hours.
create or replace function public._staff_on(p_p public.providers, p_staff uuid, p_start timestamptz, p_end timestamptz)
returns boolean language sql stable set search_path = '' as $$
  select case when not exists (select 1 from public.availability a where a.staff_id = p_staff) then true
    else exists (select 1 from public.availability a where a.staff_id = p_staff
      and a.weekday = extract(dow from (p_start at time zone p_p.timezone))::int
      and (p_start at time zone p_p.timezone)::time >= a.start_time and (p_end at time zone p_p.timezone)::time <= a.end_time
      and (p_end at time zone p_p.timezone)::date = (p_start at time zone p_p.timezone)::date) end;
$$;

-- People who can take this service at this time, least busy that day first.
create or replace function public._staff_free(p_p public.providers, p_s public.services, p_start timestamptz, p_end timestamptz, p_exclude uuid)
returns setof uuid language sql stable set search_path = '' as $$
  select st.id from public.staff st
   where st.provider_id = p_p.id and st.active and st.bookable
     and (st.service_ids is null or p_s.id = any(st.service_ids))
     and public._staff_on(p_p, st.id, p_start, p_end)
     and not exists (select 1 from public.bookings b join public.services bs on bs.id = b.service_id
        where b.provider_id = p_p.id and b.id is distinct from p_exclude and b.status not in ('cancelled', 'released')
          and not (b.status = 'held' and b.hold_expires_at < now())
          and (b.staff_id = st.id or b.staff_id is null)
          and tstzrange(b.starts_at - public._gap(p_p, p_s.mode, bs.mode), b.ends_at + public._gap(p_p, p_s.mode, bs.mode), '[)') && tstzrange(p_start, p_end, '[)')
          and not (p_s.capacity > 1 and b.service_id = p_s.id and b.starts_at = p_start))
   order by (select count(*) from public.bookings b2 where b2.staff_id = st.id and b2.status in ('held', 'confirmed', 'completed')
              and b2.starts_at >= date_trunc('day', p_start) and b2.starts_at < date_trunc('day', p_start) + interval '1 day'), st.sort;
$$;

-- A free room for this service, or null when the service needs none. Raises when it needs one and none is free.
create or replace function public._room_free(p_p public.providers, p_s public.services, p_start timestamptz, p_end timestamptz, p_exclude uuid)
returns uuid language plpgsql stable set search_path = '' as $$
declare v uuid;
begin
  if not exists (select 1 from public.resources r where r.provider_id = p_p.id and r.active and p_s.id = any(r.service_ids)) then return null; end if;
  select r.id into v from public.resources r
   where r.provider_id = p_p.id and r.active and p_s.id = any(r.service_ids)
     and not exists (select 1 from public.bookings b where b.resource_id = r.id and b.id is distinct from p_exclude
        and b.status not in ('cancelled', 'released') and not (b.status = 'held' and b.hold_expires_at < now())
        and tstzrange(b.starts_at - make_interval(mins => p_p.buffer_min), b.ends_at + make_interval(mins => p_p.buffer_min), '[)') && tstzrange(p_start, p_end, '[)')
        and not (p_s.capacity > 1 and b.service_id = p_s.id and b.starts_at = p_start))
   order by r.sort limit 1;
  if v is null then raise exception 'slot_taken'; end if;
  return v;
end $$;

-- Who and where for a new or moved booking. A class joins its session's coach and room.
create or replace function public._assign(p_p public.providers, p_s public.services, p_start timestamptz, p_end timestamptz, p_exclude uuid, p_want uuid)
returns json language plpgsql stable set search_path = '' as $$
declare v_staff uuid; v_room uuid; v_sess public.bookings;
begin
  if p_s.capacity > 1 then
    select * into v_sess from public.bookings b where b.service_id = p_s.id and b.starts_at = p_start and b.id is distinct from p_exclude
      and b.status not in ('cancelled', 'released') and not (b.status = 'held' and b.hold_expires_at < now()) limit 1;
    if found then return json_build_object('staff_id', v_sess.staff_id, 'resource_id', v_sess.resource_id); end if;
  end if;
  if exists (select 1 from public.staff st where st.provider_id = p_p.id and st.active and st.bookable) then
    if p_want is not null then
      select f into v_staff from public._staff_free(p_p, p_s, p_start, p_end, p_exclude) f where f = p_want;
      if v_staff is null then raise exception 'staff_taken'; end if;
    else
      select f into v_staff from public._staff_free(p_p, p_s, p_start, p_end, p_exclude) f limit 1;
      if v_staff is null then raise exception 'slot_taken'; end if;
    end if;
  end if;
  v_room := public._room_free(p_p, p_s, p_start, p_end, p_exclude);
  return json_build_object('staff_id', v_staff, 'resource_id', v_room);
end $$;

-- Hours and limits as before; the overlap test runs per person when the business has a team.
create or replace function public._check_slot(p_provider uuid, p_service uuid, p_start timestamptz, p_exclude uuid, p_seats integer default 1)
returns timestamptz language plpgsql stable security definer set search_path = '' as $function$
declare v_p public.providers; v_s public.services; v_end timestamptz; v_local timestamp; v_taken int; v_team boolean;
begin
  select * into v_p from public.providers where id = p_provider;
  select * into v_s from public.services where id = p_service and provider_id = p_provider;
  if not found then raise exception 'service_not_found'; end if;
  if p_start < now() then raise exception 'slot_in_past'; end if;
  if p_start > now() + interval '90 days' then raise exception 'too_far_ahead'; end if;
  v_end := p_start + make_interval(mins => v_s.duration_min);
  v_local := p_start at time zone v_p.timezone;
  if v_s.days is not null and not (extract(dow from v_local)::smallint = any(v_s.days)) then raise exception 'outside_hours'; end if;
  if not exists (
    select 1 from public.availability a
    where a.provider_id = p_provider and a.staff_id is null and (a.service_id is null or a.service_id = p_service)
      and a.weekday = extract(dow from v_local)::int and v_local::time >= a.start_time
      and (v_end at time zone v_p.timezone)::time <= a.end_time
      and (v_end at time zone v_p.timezone)::date = v_local::date
  ) then raise exception 'outside_hours'; end if;
  v_team := exists (select 1 from public.staff st where st.provider_id = p_provider and st.active and st.bookable);
  if not v_team and exists (select 1 from public.bookings b join public.services bs on bs.id = b.service_id
    where b.provider_id = p_provider and b.status not in ('cancelled','released') and b.id is distinct from p_exclude
      and not (b.status = 'held' and b.hold_expires_at < now())
      and tstzrange(b.starts_at - public._gap(v_p, v_s.mode, bs.mode), b.ends_at + public._gap(v_p, v_s.mode, bs.mode), '[)') && tstzrange(p_start, v_end, '[)')
      and not (v_s.capacity > 1 and b.service_id = p_service and b.starts_at = p_start))
  then raise exception 'slot_taken'; end if;
  if v_s.capacity > 1 then
    select coalesce(sum(seats), 0) into v_taken from public.bookings b
      where b.service_id = p_service and b.starts_at = p_start and b.status not in ('cancelled','released') and b.id is distinct from p_exclude;
    if v_taken + p_seats > v_s.capacity then raise exception 'class_full'; end if;
  end if;
  return v_end;
end $function$;

-- Open times: a time is open when at least one suitable person (and room) is free.
create or replace function public.get_open_slots(p_handle text, p_service_id uuid default null, p_from date default null, p_days integer default 7)
returns table(service_id uuid, service_name text, starts_at timestamptz, ends_at timestamptz, seats_left integer, price numeric, list_price numeric, currency text)
language plpgsql stable security definer set search_path = '' as $function$
declare v_p public.providers; s public.services; a record; d date; t time; v_start timestamptz; v_end timestamptz; v_left int; v_taken int; v_team boolean; v_days int := greatest(1, least(coalesce(p_days, 7), 31));
begin
  select * into v_p from public.providers where handle = lower(p_handle);
  if not found then return; end if;
  v_team := exists (select 1 from public.staff st where st.provider_id = v_p.id and st.active and st.bookable);
  d := coalesce(p_from, (now() at time zone v_p.timezone)::date);
  for i in 0 .. v_days - 1 loop
    for s in select x.* from public.services x where x.provider_id = v_p.id and x.active and (p_service_id is null or x.id = p_service_id)
               and (x.days is null or extract(dow from d + i)::smallint = any(x.days)) order by x.sort loop
      for a in select * from public.availability y where y.provider_id = v_p.id and y.staff_id is null and (y.service_id is null or y.service_id = s.id)
                 and y.weekday = extract(dow from d + i)::int order by y.start_time loop
        t := a.start_time;
        while t + make_interval(mins => s.duration_min) <= a.end_time and t + make_interval(mins => s.duration_min) > t loop
          v_start := ((d + i) + t) at time zone v_p.timezone;
          v_end := v_start + make_interval(mins => s.duration_min);
          v_left := 0;
          if v_start > now() + interval '15 minutes' then
            begin
              if v_team then
                if exists (select 1 from public.bookings b where b.service_id = s.id and b.starts_at = v_start and s.capacity > 1
                             and b.status not in ('cancelled','released') and not (b.status = 'held' and b.hold_expires_at < now())) then v_left := 1;
                elsif exists (select 1 from public._staff_free(v_p, s, v_start, v_end, null)) then v_left := 1; end if;
                if v_left = 1 then perform public._room_free(v_p, s, v_start, v_end, null); end if;
              elsif not exists (select 1 from public.bookings b join public.services bs on bs.id = b.service_id
                       where b.provider_id = v_p.id and b.status not in ('cancelled','released')
                         and not (b.status = 'held' and b.hold_expires_at < now())
                         and tstzrange(b.starts_at - public._gap(v_p, s.mode, bs.mode), b.ends_at + public._gap(v_p, s.mode, bs.mode), '[)') && tstzrange(v_start, v_end, '[)')
                         and not (s.capacity > 1 and b.service_id = s.id and b.starts_at = v_start)) then
                v_left := 1; perform public._room_free(v_p, s, v_start, v_end, null);
              end if;
            exception when others then v_left := 0;
            end;
            if v_left > 0 and s.capacity > 1 then
              select coalesce(sum(b.seats), 0) into v_taken from public.bookings b where b.service_id = s.id and b.starts_at = v_start
                and b.status not in ('cancelled','released') and not (b.status = 'held' and b.hold_expires_at < now());
              v_left := greatest(0, s.capacity - v_taken);
            end if;
            if v_left > 0 then
              service_id := s.id; service_name := s.name; starts_at := v_start; ends_at := v_end; seats_left := v_left; currency := v_p.currency; list_price := s.price;
              price := case when s.sessions = 1 and s.lastminute_pct > 0 and v_start - now() <= make_interval(hours => s.lastminute_hours)
                            then round(s.price * (100 - s.lastminute_pct) / 100.0, 2) else s.price end;
              return next;
            end if;
          end if;
          t := t + make_interval(mins => s.duration_min + v_p.buffer_min + case when s.mode = 'home' then v_p.travel_min else 0 end);
        end loop;
      end loop;
    end loop;
  end loop;
end $function$;

-- Booking: optional p_staff_id ("with Sara"); otherwise the least busy free person.
drop function if exists public.book_slot(text, uuid, timestamptz, text, text, text, integer);
drop function if exists public.hold_slot(text, uuid, timestamptz, text, text, text, integer, integer, boolean);
create or replace function public.hold_slot(p_handle text, p_service_id uuid, p_starts_at timestamptz, p_client_name text, p_client_phone text,
  p_channel text default 'web', p_seats integer default 1, p_hold_minutes integer default 10, p_confirm boolean default false, p_staff_id uuid default null)
returns json language plpgsql security definer set search_path = '' as $function$
declare
  v_p public.providers; v_s public.services; v_end timestamptz; v_pass public.passes; v_pass_id uuid; v_who json;
  v_phone text := regexp_replace(coalesce(p_client_phone,''), '\D', '', 'g');
  v_new_pass boolean := false; v_id uuid; v_price numeric; v_amount numeric := 0; v_list numeric; v_disc int := 0;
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
                                 amount, list_price, seats, channel, status, hold_expires_at, staff_id, resource_id)
      values (v_p.id, v_s.id, v_pass_id, trim(p_client_name), v_phone, p_starts_at, v_end, v_amount, v_list, v_seats, v_channel,
              case when p_confirm then 'confirmed' else 'held' end, case when p_confirm then null else v_exp end,
              nullif(v_who->>'staff_id', '')::uuid, nullif(v_who->>'resource_id', '')::uuid)
      returning id into v_id;
  exception when exclusion_violation then raise exception 'slot_taken';
  end;
  if p_confirm and v_new_pass then update public.passes set status = 'active' where id = v_pass_id; end if;
  return json_build_object('booking_id', v_id, 'status', case when p_confirm then 'confirmed' else 'held' end,
    'hold_expires_at', case when p_confirm then null else v_exp end,
    'starts_at', p_starts_at, 'ends_at', v_end, 'amount', v_amount, 'list_price', v_list, 'discount_pct', v_disc,
    'currency', v_p.currency, 'new_pass', v_new_pass, 'seats', v_seats, 'staff_id', v_who->>'staff_id',
    'staff_name', (select name from public.staff where id = nullif(v_who->>'staff_id', '')::uuid),
    'credits_left', case when v_pass_id is null then null else v_pass.credits_total - v_pass.credits_used end);
end $function$;
create or replace function public.book_slot(p_handle text, p_service_id uuid, p_starts_at timestamptz, p_client_name text, p_client_phone text,
  p_channel text default 'web', p_seats integer default 1, p_staff_id uuid default null)
returns json language sql security definer set search_path = '' as $$
  select public.hold_slot(p_handle, p_service_id, p_starts_at, p_client_name, p_client_phone, p_channel, p_seats, 10, true, p_staff_id);
$$;
revoke all on function public.hold_slot(text, uuid, timestamptz, text, text, text, integer, integer, boolean, uuid) from public;
revoke all on function public.book_slot(text, uuid, timestamptz, text, text, text, integer, uuid) from public;
grant execute on function public.hold_slot(text, uuid, timestamptz, text, text, text, integer, integer, boolean, uuid) to anon, authenticated, service_role;
grant execute on function public.book_slot(text, uuid, timestamptz, text, text, text, integer, uuid) to anon, authenticated, service_role;

-- Moving a booking keeps the same person when they're free, otherwise any suitable free person.
create or replace function public.reschedule_booking(p_id uuid, p_new_start timestamptz)
returns json language plpgsql security definer set search_path = '' as $function$
declare v_b public.bookings; v_p public.providers; v_s public.services; v_end timestamptz; v_who json;
begin
  select * into v_b from public.bookings where id = p_id;
  if not found then raise exception 'booking_not_active'; end if;
  select * into v_p from public.providers where id = v_b.provider_id for update;
  select * into v_b from public.bookings where id = p_id;
  if v_b.status <> 'confirmed' then raise exception 'booking_not_active'; end if;
  if now() > v_b.starts_at - make_interval(hours => v_p.cutoff_hours) then raise exception 'past_cutoff'; end if;
  perform public._release_expired(v_p.id);
  select * into v_s from public.services where id = v_b.service_id;
  v_end := public._check_slot(v_b.provider_id, v_b.service_id, p_new_start, v_b.id, v_b.seats);
  begin v_who := public._assign(v_p, v_s, p_new_start, v_end, v_b.id, v_b.staff_id);
  exception when others then v_who := public._assign(v_p, v_s, p_new_start, v_end, v_b.id, null); end;
  begin
    update public.bookings set starts_at = p_new_start, ends_at = v_end,
      staff_id = nullif(v_who->>'staff_id', '')::uuid, resource_id = nullif(v_who->>'resource_id', '')::uuid where id = p_id;
  exception when exclusion_violation then raise exception 'slot_taken';
  end;
  return json_build_object('starts_at', p_new_start, 'ends_at', v_end, 'staff_id', v_who->>'staff_id');
end $function$;

-- What the booking page needs: busy times (now with who and where) and the bookable team.
drop function if exists public.get_occupancy(text, timestamptz, timestamptz);
create or replace function public.get_occupancy(p_handle text, p_from timestamptz, p_to timestamptz)
returns table(starts_at timestamptz, ends_at timestamptz, service_id uuid, exclusive boolean, seats integer, staff_id uuid, resource_id uuid)
language sql stable security definer set search_path = '' as $$
  select b.starts_at, b.ends_at, b.service_id, b.exclusive, b.seats, b.staff_id, b.resource_id
  from public.bookings b join public.providers p on p.id = b.provider_id
  where p.handle = lower(p_handle) and b.status not in ('cancelled','released')
    and not (b.status = 'held' and b.hold_expires_at < now())
    and b.starts_at < p_to and b.ends_at > p_from;
$$;
grant execute on function public.get_occupancy(text, timestamptz, timestamptz) to anon, authenticated;

create or replace function public.get_team(p_handle text)
returns json language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('id', st.id, 'name', st.name, 'title', st.title, 'color', st.color, 'service_ids', st.service_ids,
    'hours', (select coalesce(json_agg(json_build_object('weekday', a.weekday, 'start_time', a.start_time, 'end_time', a.end_time)), '[]'::json) from public.availability a where a.staff_id = st.id))
    order by st.sort, st.created_at), '[]'::json)
  from public.staff st join public.providers p on p.id = st.provider_id
  where p.handle = lower(p_handle) and st.active and st.bookable;
$$;
grant execute on function public.get_team(text) to anon, authenticated;

-- A team member signs in with the email they were invited with: link them, and tell the app which businesses they belong to.
create or replace function public.team_claim()
returns json language plpgsql security definer set search_path = '' as $$
declare v_email text := lower((select email from auth.users where id = (select auth.uid())));
begin
  if (select auth.uid()) is null then return '[]'::json; end if;
  update public.staff set user_id = (select auth.uid()) where user_id is null and active and lower(email) = v_email and v_email is not null;
  return (select coalesce(json_agg(json_build_object('provider_id', s.provider_id, 'staff_id', s.id, 'role', s.role, 'name', s.name, 'business', p.display_name, 'handle', p.handle)), '[]'::json)
    from public.staff s join public.providers p on p.id = s.provider_id where s.user_id = (select auth.uid()) and s.active and s.role <> 'owner');
end $$;
grant execute on function public.team_claim() to authenticated;

-- The pass says who you're seeing.
create or replace function public.get_pass(p_id uuid)
returns json language sql stable security definer set search_path = '' as $function$
  select json_build_object(
    'id', b.id, 'starts_at', b.starts_at, 'ends_at', b.ends_at, 'status', b.status, 'hold_expires_at', b.hold_expires_at,
    'amount', b.amount, 'list_price', b.list_price, 'paid', b.paid, 'seats', b.seats, 'channel', b.channel,
    'deposit', b.deposit, 'prepaid', b.prepaid, 'payment_status', b.payment_status, 'address', b.address, 'topic', b.topic,
    'staff_name', st.name, 'room_name', r.name,
    'client_first', split_part(b.client_name, ' ', 1),
    'service', json_build_object('id', s.id, 'name', s.name, 'duration_min', s.duration_min, 'sessions', s.sessions, 'mode', s.mode,
      'meet_url', s.meet_url, 'capacity', s.capacity, 'kind', s.kind),
    'provider', json_build_object('handle', p.handle, 'display_name', p.display_name, 'whatsapp', p.whatsapp, 'timezone', p.timezone,
      'currency', p.currency, 'location', p.location, 'maps_url', p.maps_url, 'cutoff_hours', p.cutoff_hours,
      'payment_mode', p.payment_mode, 'payment_link', p.payment_link, 'buffer_min', p.buffer_min, 'id', p.id, 'travel_min', p.travel_min,
      'pay_policy', p.pay_policy, 'tax_name', p.tax_name, 'tax_rate', p.tax_rate, 'tax_id', p.tax_id, 'prices_include_tax', p.prices_include_tax, 'deposit_pct', p.deposit_pct, 'noshow_fee_pct', p.noshow_fee_pct, 'gateway', p.gateway, 'upi_id', p.upi_id),
    'credits', case when ps.id is null then null else json_build_object('total', ps.credits_total, 'used', ps.credits_used) end)
  from public.bookings b
  join public.services s on s.id = b.service_id
  join public.providers p on p.id = b.provider_id
  left join public.passes ps on ps.id = b.pass_id
  left join public.staff st on st.id = b.staff_id
  left join public.resources r on r.id = b.resource_id
  where b.id = p_id;
$function$;
