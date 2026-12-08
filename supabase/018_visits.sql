-- 018 · Visits: teachers, cleaners, nurses and artists who go to the client.
--   services.days      limit a service to some weekdays (null = every open day)
--   providers.travel_min  time kept free around a home visit to get there and back
--   bookings.address   where to go (home visits) · bookings.topic  what the session covers

alter table public.providers add column if not exists travel_min int not null default 0 check (travel_min between 0 and 240);
alter table public.services  add column if not exists days smallint[];
alter table public.bookings  add column if not exists address text check (char_length(address) <= 400);
alter table public.bookings  add column if not exists topic text check (char_length(topic) <= 200);

-- Gap kept between two bookings: the usual buffer, plus travel when either one is a visit.
create or replace function public._gap(p_p public.providers, p_mode_a text, p_mode_b text)
returns interval language sql immutable set search_path = '' as $$
  select make_interval(mins => p_p.buffer_min + case when p_mode_a = 'home' or p_mode_b = 'home' then p_p.travel_min else 0 end);
$$;

create or replace function public.get_open_slots(p_handle text, p_service_id uuid default null, p_from date default null, p_days integer default 7)
returns table(service_id uuid, service_name text, starts_at timestamptz, ends_at timestamptz, seats_left integer, price numeric, list_price numeric, currency text)
language plpgsql stable security definer set search_path = '' as $function$
declare v_p public.providers; s record; a record; d date; t time; v_start timestamptz; v_end timestamptz; v_left int; v_taken int; v_days int := greatest(1, least(coalesce(p_days, 7), 31));
begin
  select * into v_p from public.providers where handle = lower(p_handle);
  if not found then return; end if;
  d := coalesce(p_from, (now() at time zone v_p.timezone)::date);
  for i in 0 .. v_days - 1 loop
    for s in select * from public.services x where x.provider_id = v_p.id and x.active and (p_service_id is null or x.id = p_service_id)
               and (x.days is null or extract(dow from d + i)::smallint = any(x.days)) order by x.sort loop
      for a in select * from public.availability y where y.provider_id = v_p.id and (y.service_id is null or y.service_id = s.id)
                 and y.weekday = extract(dow from d + i)::int order by y.start_time loop
        t := a.start_time;
        while t + make_interval(mins => s.duration_min) <= a.end_time and t + make_interval(mins => s.duration_min) > t loop
          v_start := ((d + i) + t) at time zone v_p.timezone;
          v_end := v_start + make_interval(mins => s.duration_min);
          if v_start > now() + interval '15 minutes' then
            if exists (select 1 from public.bookings b join public.services bs on bs.id = b.service_id
                       where b.provider_id = v_p.id and b.status not in ('cancelled','released')
                         and not (b.status = 'held' and b.hold_expires_at < now())
                         and tstzrange(b.starts_at - public._gap(v_p, s.mode, bs.mode), b.ends_at + public._gap(v_p, s.mode, bs.mode), '[)') && tstzrange(v_start, v_end, '[)')
                         and not (s.capacity > 1 and b.service_id = s.id and b.starts_at = v_start)) then
              v_left := 0;
            elsif s.capacity = 1 then
              v_left := 1;
            else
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

create or replace function public._check_slot(p_provider uuid, p_service uuid, p_start timestamptz, p_exclude uuid, p_seats integer default 1)
returns timestamptz language plpgsql stable security definer set search_path = '' as $function$
declare v_p public.providers; v_s public.services; v_end timestamptz; v_local timestamp; v_taken int;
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
    where a.provider_id = p_provider and (a.service_id is null or a.service_id = p_service)
      and a.weekday = extract(dow from v_local)::int and v_local::time >= a.start_time
      and (v_end at time zone v_p.timezone)::time <= a.end_time
      and (v_end at time zone v_p.timezone)::date = v_local::date
  ) then raise exception 'outside_hours'; end if;
  if exists (select 1 from public.bookings b join public.services bs on bs.id = b.service_id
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

-- The client adds where to come, right after booking (the booking id is the pass capability, as for get_pass).
create or replace function public.set_booking_place(p_id uuid, p_address text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.bookings b set address = nullif(left(trim(p_address), 400), '')
   where b.id = p_id and b.status in ('held','confirmed') and b.starts_at > now()
     and exists (select 1 from public.services s where s.id = b.service_id and s.mode = 'home');
  if not found then raise exception 'not_allowed'; end if;
end $$;
revoke all on function public.set_booking_place(uuid, text) from public;
grant execute on function public.set_booking_place(uuid, text) to anon, authenticated;

-- The pass now carries the address and topic too.
create or replace function public.get_pass(p_id uuid)
returns json language sql stable security definer set search_path = '' as $function$
  select json_build_object(
    'id', b.id, 'starts_at', b.starts_at, 'ends_at', b.ends_at, 'status', b.status, 'hold_expires_at', b.hold_expires_at,
    'amount', b.amount, 'list_price', b.list_price, 'paid', b.paid, 'seats', b.seats, 'channel', b.channel,
    'deposit', b.deposit, 'prepaid', b.prepaid, 'payment_status', b.payment_status, 'address', b.address, 'topic', b.topic,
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
  where b.id = p_id;
$function$;
