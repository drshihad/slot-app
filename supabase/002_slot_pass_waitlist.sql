-- Slot v2: Slot Pass, self-serve reschedule, waitlist, per-service hours, more archetypes.

alter table public.providers
  add column if not exists location     text,
  add column if not exists maps_url     text,
  add column if not exists review_url   text,
  add column if not exists cutoff_hours int not null default 4 check (cutoff_hours between 0 and 168);
alter table public.providers drop constraint if exists providers_skin_check;
alter table public.providers add constraint providers_skin_check
  check (skin in ('general','tutor','clinic','salon','studio','consultant'));

alter table public.services
  add column if not exists mode     text not null default 'venue' check (mode in ('venue','online','home')),
  add column if not exists meet_url text;

-- Hours can belong to one service (null = all services).
alter table public.availability
  add column if not exists service_id uuid references public.services(id) on delete cascade;
create index if not exists availability_service_idx on public.availability (service_id);

create table if not exists public.waitlist (
  id           uuid primary key default gen_random_uuid(),
  provider_id  uuid not null references public.providers(id) on delete cascade,
  service_id   uuid references public.services(id) on delete cascade,
  day          date not null,
  client_name  text not null,
  client_phone text not null,
  created_at   timestamptz not null default now()
);
create index if not exists waitlist_provider_day_idx on public.waitlist (provider_id, day);
create index if not exists waitlist_service_idx on public.waitlist (service_id);
alter table public.waitlist enable row level security;
create policy "waitlist owner all" on public.waitlist for all
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);

-- Shared slot validation (hours + buffer). Overlap itself is enforced by the exclusion constraint.
create or replace function public._check_slot(p_provider uuid, p_service uuid, p_start timestamptz, p_exclude uuid)
returns timestamptz language plpgsql stable security definer set search_path = '' as $$
declare v_p public.providers; v_s public.services; v_end timestamptz; v_local timestamp;
begin
  select * into v_p from public.providers where id = p_provider;
  select * into v_s from public.services where id = p_service and provider_id = p_provider;
  if not found then raise exception 'service_not_found'; end if;
  if p_start < now() then raise exception 'slot_in_past'; end if;
  if p_start > now() + interval '90 days' then raise exception 'too_far_ahead'; end if;
  v_end := p_start + make_interval(mins => v_s.duration_min);
  v_local := p_start at time zone v_p.timezone;
  if not exists (
    select 1 from public.availability a
    where a.provider_id = p_provider
      and (a.service_id is null or a.service_id = p_service)
      and a.weekday = extract(dow from v_local)::int
      and v_local::time >= a.start_time
      and (v_end at time zone v_p.timezone)::time <= a.end_time
      and (v_end at time zone v_p.timezone)::date = v_local::date
  ) then raise exception 'outside_hours'; end if;
  if exists (
    select 1 from public.bookings b
    where b.provider_id = p_provider and b.status <> 'cancelled' and b.id is distinct from p_exclude
      and tstzrange(b.starts_at - make_interval(mins => v_p.buffer_min), b.ends_at + make_interval(mins => v_p.buffer_min), '[)')
          && tstzrange(p_start, v_end, '[)')
  ) then raise exception 'slot_taken'; end if;
  return v_end;
end $$;
revoke all on function public._check_slot(uuid, uuid, timestamptz, uuid) from public, anon, authenticated;

create or replace function public.book_slot(
  p_handle text, p_service_id uuid, p_starts_at timestamptz, p_client_name text, p_client_phone text
) returns json language plpgsql security definer set search_path = '' as $$
declare
  v_p public.providers; v_s public.services; v_end timestamptz;
  v_pass public.passes; v_amount numeric := 0; v_pass_id uuid;
  v_phone text := regexp_replace(coalesce(p_client_phone,''), '\D', '', 'g');
  v_new_pass boolean := false; v_booking_id uuid;
begin
  if length(trim(coalesce(p_client_name,''))) < 2 then raise exception 'name_required'; end if;
  if length(v_phone) < 8 then raise exception 'phone_required'; end if;
  select * into v_p from public.providers where handle = lower(p_handle);
  if not found then raise exception 'provider_not_found'; end if;
  select * into v_s from public.services where id = p_service_id and provider_id = v_p.id and active;
  if not found then raise exception 'service_not_found'; end if;
  v_end := public._check_slot(v_p.id, v_s.id, p_starts_at, null);
  if v_s.sessions > 1 then
    select * into v_pass from public.passes
      where provider_id = v_p.id and service_id = v_s.id and client_phone = v_phone and credits_used < credits_total
      order by created_at limit 1 for update;
    if not found then
      insert into public.passes (provider_id, service_id, client_phone, client_name, credits_total, amount)
        values (v_p.id, v_s.id, v_phone, trim(p_client_name), v_s.sessions, v_s.price) returning * into v_pass;
      v_amount := v_s.price; v_new_pass := true;
    end if;
    update public.passes set credits_used = credits_used + 1 where id = v_pass.id returning * into v_pass;
    v_pass_id := v_pass.id;
  else
    v_amount := v_s.price;
  end if;
  begin
    insert into public.bookings (provider_id, service_id, pass_id, client_name, client_phone, starts_at, ends_at, amount)
      values (v_p.id, v_s.id, v_pass_id, trim(p_client_name), v_phone, p_starts_at, v_end, v_amount)
      returning id into v_booking_id;
  exception when exclusion_violation then raise exception 'slot_taken';
  end;
  return json_build_object('booking_id', v_booking_id, 'starts_at', p_starts_at, 'ends_at', v_end,
    'amount', v_amount, 'currency', v_p.currency, 'new_pass', v_new_pass,
    'credits_left', case when v_pass_id is null then null else v_pass.credits_total - v_pass.credits_used end);
end $$;

-- The Slot Pass: anyone holding the booking's secret id can view it (it's in their WhatsApp message).
create or replace function public.get_pass(p_id uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', b.id, 'starts_at', b.starts_at, 'ends_at', b.ends_at, 'status', b.status,
    'amount', b.amount, 'paid', b.paid, 'client_first', split_part(b.client_name, ' ', 1),
    'service', json_build_object('id', s.id, 'name', s.name, 'duration_min', s.duration_min, 'sessions', s.sessions, 'mode', s.mode, 'meet_url', s.meet_url),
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

create or replace function public.reschedule_booking(p_id uuid, p_new_start timestamptz) returns json
language plpgsql security definer set search_path = '' as $$
declare v_b public.bookings; v_p public.providers; v_end timestamptz;
begin
  select * into v_b from public.bookings where id = p_id for update;
  if not found or v_b.status <> 'confirmed' then raise exception 'booking_not_active'; end if;
  select * into v_p from public.providers where id = v_b.provider_id;
  if now() > v_b.starts_at - make_interval(hours => v_p.cutoff_hours) then raise exception 'past_cutoff'; end if;
  v_end := public._check_slot(v_b.provider_id, v_b.service_id, p_new_start, v_b.id);
  begin
    update public.bookings set starts_at = p_new_start, ends_at = v_end where id = p_id;
  exception when exclusion_violation then raise exception 'slot_taken';
  end;
  return json_build_object('starts_at', p_new_start, 'ends_at', v_end);
end $$;

create or replace function public.join_waitlist(p_handle text, p_service_id uuid, p_day date, p_client_name text, p_client_phone text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_pid uuid; v_phone text := regexp_replace(coalesce(p_client_phone,''), '\D', '', 'g');
begin
  if length(trim(coalesce(p_client_name,''))) < 2 then raise exception 'name_required'; end if;
  if length(v_phone) < 8 then raise exception 'phone_required'; end if;
  select id into v_pid from public.providers where handle = lower(p_handle);
  if v_pid is null then raise exception 'provider_not_found'; end if;
  if exists (select 1 from public.waitlist where provider_id = v_pid and day = p_day and client_phone = v_phone) then return; end if;
  insert into public.waitlist (provider_id, service_id, day, client_name, client_phone)
    values (v_pid, p_service_id, p_day, trim(p_client_name), v_phone);
end $$;

revoke all on function public.get_pass(uuid) from public;
revoke all on function public.reschedule_booking(uuid, timestamptz) from public;
revoke all on function public.join_waitlist(text, uuid, date, text, text) from public;
grant execute on function public.get_pass(uuid) to anon, authenticated;
grant execute on function public.reschedule_booking(uuid, timestamptz) to anon, authenticated;
grant execute on function public.join_waitlist(text, uuid, date, text, text) to anon, authenticated;
