-- Slot core schema: providers, services, weekly hours, packages (passes), bookings.
-- Double-booking is impossible at the database level (exclusion constraint).

create schema if not exists extensions;
create extension if not exists btree_gist schema extensions;

-- ---------- Tables ----------
create table public.providers (
  id            uuid primary key references auth.users(id) on delete cascade,
  handle        text unique not null check (handle ~ '^[a-z0-9][a-z0-9-]{2,29}$'),
  display_name  text not null,
  tagline       text,
  whatsapp      text,                       -- digits with country code, e.g. 971501234567
  currency      text not null default 'AED',
  timezone      text not null default 'Asia/Dubai',
  buffer_min    int  not null default 0 check (buffer_min between 0 and 120),
  payment_mode  text not null default 'venue' check (payment_mode in ('venue','link')),
  payment_link  text,                       -- Stripe/UPI/Telr payment link until split payouts are live
  skin          text not null default 'general' check (skin in ('general','tutor','clinic','salon')),
  created_at    timestamptz not null default now()
);

create table public.services (
  id            uuid primary key default gen_random_uuid(),
  provider_id   uuid not null references public.providers(id) on delete cascade,
  name          text not null,
  duration_min  int  not null check (duration_min between 5 and 480),
  price         numeric(12,2) not null default 0 check (price >= 0),
  sessions      int  not null default 1 check (sessions between 1 and 100), -- >1 = package
  active        boolean not null default true,
  sort          int not null default 0,
  created_at    timestamptz not null default now()
);

create table public.availability (
  id            uuid primary key default gen_random_uuid(),
  provider_id   uuid not null references public.providers(id) on delete cascade,
  weekday       int  not null check (weekday between 0 and 6),   -- 0 = Sunday
  start_time    time not null,
  end_time      time not null,
  check (end_time > start_time)
);

create table public.passes (
  id            uuid primary key default gen_random_uuid(),
  provider_id   uuid not null references public.providers(id) on delete cascade,
  service_id    uuid not null references public.services(id) on delete cascade,
  client_phone  text not null,
  client_name   text not null,
  credits_total int  not null,
  credits_used  int  not null default 0,
  amount        numeric(12,2) not null default 0,
  created_at    timestamptz not null default now(),
  check (credits_used <= credits_total)
);

create table public.bookings (
  id            uuid primary key default gen_random_uuid(),
  provider_id   uuid not null references public.providers(id) on delete cascade,
  service_id    uuid not null references public.services(id) on delete restrict,
  pass_id       uuid references public.passes(id) on delete set null,
  client_name   text not null,
  client_phone  text not null,
  starts_at     timestamptz not null,
  ends_at       timestamptz not null,
  status        text not null default 'confirmed'
                check (status in ('confirmed','completed','cancelled','no_show')),
  amount        numeric(12,2) not null default 0,   -- cash due for this booking (0 if paid by pass credit)
  paid          boolean not null default false,
  note          text,
  created_at    timestamptz not null default now(),
  check (ends_at > starts_at),
  constraint no_double_booking exclude using gist (
    provider_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status <> 'cancelled')
);

create index on public.services (provider_id);
create index on public.availability (provider_id);
create index on public.bookings (provider_id, starts_at);
create index on public.bookings (service_id);
create index on public.bookings (pass_id);
create index on public.passes (provider_id, client_phone);
create index on public.passes (service_id);

-- ---------- Row-level security ----------
alter table public.providers    enable row level security;
alter table public.services     enable row level security;
alter table public.availability enable row level security;
alter table public.passes       enable row level security;
alter table public.bookings     enable row level security;

-- Public storefront data is readable by anyone; only the owner can change it.
create policy "providers public read"  on public.providers for select using (true);
create policy "providers owner insert" on public.providers for insert with check ((select auth.uid()) = id);
create policy "providers owner update" on public.providers for update using ((select auth.uid()) = id);

create policy "services public read"   on public.services for select using (true);
create policy "services owner write"   on public.services for all
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);

create policy "hours public read"      on public.availability for select using (true);
create policy "hours owner write"      on public.availability for all
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);

-- Client data (bookings, passes) is private to the provider. Clients book via book_slot().
create policy "bookings owner all"     on public.bookings for all
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);
create policy "passes owner all"       on public.passes for all
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);

-- ---------- Public functions ----------
-- Busy time ranges only (no client names) so the booking page can grey out taken slots.
create or replace function public.get_busy(p_handle text, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select b.starts_at, b.ends_at
  from public.bookings b
  join public.providers p on p.id = b.provider_id
  where p.handle = lower(p_handle)
    and b.status <> 'cancelled'
    and b.starts_at < p_to and b.ends_at > p_from;
$$;

-- Atomic booking. Validates hours, prevents overlap, handles package credits.
create or replace function public.book_slot(
  p_handle text, p_service_id uuid, p_starts_at timestamptz,
  p_client_name text, p_client_phone text
) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_p     public.providers;
  v_s     public.services;
  v_end   timestamptz;
  v_local timestamp;
  v_pass  public.passes;
  v_amount numeric := 0;
  v_pass_id uuid;
  v_phone text := regexp_replace(coalesce(p_client_phone,''), '\D', '', 'g');
  v_new_pass boolean := false;
  v_booking_id uuid;
begin
  if length(trim(coalesce(p_client_name,''))) < 2 then raise exception 'name_required'; end if;
  if length(v_phone) < 8 then raise exception 'phone_required'; end if;

  select * into v_p from public.providers where handle = lower(p_handle);
  if not found then raise exception 'provider_not_found'; end if;

  select * into v_s from public.services where id = p_service_id and provider_id = v_p.id and active;
  if not found then raise exception 'service_not_found'; end if;

  if p_starts_at < now() then raise exception 'slot_in_past'; end if;
  if p_starts_at > now() + interval '90 days' then raise exception 'too_far_ahead'; end if;

  v_end   := p_starts_at + make_interval(mins => v_s.duration_min);
  v_local := p_starts_at at time zone v_p.timezone;

  if not exists (
    select 1 from public.availability a
    where a.provider_id = v_p.id
      and a.weekday = extract(dow from v_local)::int
      and v_local::time >= a.start_time
      and (v_end at time zone v_p.timezone)::time <= a.end_time
      and (v_end at time zone v_p.timezone)::date = v_local::date
  ) then raise exception 'outside_hours'; end if;

  -- Buffer: reject if another booking is within buffer_min of this one.
  if v_p.buffer_min > 0 and exists (
    select 1 from public.bookings b
    where b.provider_id = v_p.id and b.status <> 'cancelled'
      and tstzrange(b.starts_at - make_interval(mins => v_p.buffer_min),
                    b.ends_at   + make_interval(mins => v_p.buffer_min), '[)')
          && tstzrange(p_starts_at, v_end, '[)')
  ) then raise exception 'slot_taken'; end if;

  if v_s.sessions > 1 then
    select * into v_pass from public.passes
      where provider_id = v_p.id and service_id = v_s.id and client_phone = v_phone
        and credits_used < credits_total
      order by created_at limit 1 for update;
    if not found then
      insert into public.passes (provider_id, service_id, client_phone, client_name, credits_total, amount)
        values (v_p.id, v_s.id, v_phone, trim(p_client_name), v_s.sessions, v_s.price)
        returning * into v_pass;
      v_amount := v_s.price;
      v_new_pass := true;
    end if;
    update public.passes set credits_used = credits_used + 1 where id = v_pass.id
      returning * into v_pass;
    v_pass_id := v_pass.id;
  else
    v_amount := v_s.price;
  end if;

  begin
    insert into public.bookings (provider_id, service_id, pass_id, client_name, client_phone,
                                 starts_at, ends_at, amount)
      values (v_p.id, v_s.id, v_pass_id, trim(p_client_name), v_phone, p_starts_at, v_end, v_amount)
      returning id into v_booking_id;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;

  return json_build_object(
    'booking_id', v_booking_id,
    'starts_at', p_starts_at, 'ends_at', v_end,
    'amount', v_amount, 'currency', v_p.currency,
    'new_pass', v_new_pass,
    'credits_left', case when v_pass_id is null then null else v_pass.credits_total - v_pass.credits_used end
  );
end $$;

revoke all on function public.book_slot(text, uuid, timestamptz, text, text) from public;
revoke all on function public.get_busy(text, timestamptz, timestamptz) from public;
grant execute on function public.book_slot(text, uuid, timestamptz, text, text) to anon, authenticated;
grant execute on function public.get_busy(text, timestamptz, timestamptz) to anon, authenticated;
