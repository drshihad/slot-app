-- 016: the customer's own page ("My <business>"), opened from WhatsApp with a personal link — no app, no login.
--      Also: gift cards (sold on the booking page, redeemed as wallet credit) and a simple booking funnel to measure web vs WhatsApp.

-- Personal links: one per customer per business. The token is the key; whoever holds the link sees that customer's page.
create table if not exists public.customer_links (
  token text primary key,
  provider_id uuid not null references public.providers(id) on delete cascade,
  phone text not null check (phone ~ '^[0-9]{8,15}$'),
  created_at timestamptz not null default now(),
  last_seen timestamptz,
  unique (provider_id, phone)
);
alter table public.customer_links enable row level security; -- no policies: only the functions below touch it

create or replace function public._home_token(p_provider uuid, p_phone text) returns text
language plpgsql security definer set search_path = '' as $$
declare v text; v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if v_phone !~ '^[0-9]{8,15}$' then return null; end if;
  select token into v from public.customer_links where provider_id = p_provider and phone = v_phone;
  if v is not null then return v; end if;
  v := translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_');
  insert into public.customer_links(token, provider_id, phone) values (v, p_provider, v_phone)
    on conflict (provider_id, phone) do nothing;
  select token into v from public.customer_links where provider_id = p_provider and phone = v_phone;
  return v;
end $$;
revoke all on function public._home_token(uuid, text) from public, anon, authenticated;

-- From a booking pass (the booking id is already the customer's secret): their personal link.
create or replace function public.home_link(p_booking_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare b record;
begin
  select provider_id, client_phone into b from public.bookings where id = p_booking_id and not is_block;
  if not found then return null; end if;
  return public._home_token(b.provider_id, b.client_phone);
end $$;
grant execute on function public.home_link(uuid) to anon, authenticated;

-- For the WhatsApp server: the link for a customer who messaged the business.
create or replace function public.home_link_for(p_provider uuid, p_phone text) returns text
language sql security definer set search_path = '' as $$ select public._home_token(p_provider, p_phone) $$;
revoke all on function public.home_link_for(uuid, text) from public, anon, authenticated;
grant execute on function public.home_link_for(uuid, text) to service_role;

-- Gift cards: bought on the booking page, paid to the business, redeemed into the recipient's wallet.
create table if not exists public.gift_cards (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  code text not null unique,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null,
  buyer_name text not null, buyer_phone text not null,
  to_name text not null, to_phone text,
  message text,
  status text not null default 'pending' check (status in ('pending','active','redeemed','void')),
  paid_at timestamptz, redeemed_at timestamptz, redeemed_phone text,
  created_at timestamptz not null default now()
);
create index if not exists gift_cards_provider_idx on public.gift_cards(provider_id, created_at desc);
alter table public.gift_cards enable row level security;
drop policy if exists "gift owner all" on public.gift_cards;
create policy "gift owner all" on public.gift_cards for all to authenticated
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);

create or replace function public.buy_gift(p_handle text, p_amount numeric, p_buyer_name text, p_buyer_phone text,
  p_to_name text, p_to_phone text, p_message text) returns json
language plpgsql security definer set search_path = '' as $$
declare p public.providers; v_code text; v_id uuid; g jsonb;
begin
  select * into p from public.providers where handle = lower(p_handle);
  if not found then raise exception 'provider_not_found'; end if;
  g := coalesce(p.club -> 'gifts', '{}'::jsonb);
  if coalesce((g->>'on')::boolean, false) is not true then raise exception 'gifts_off'; end if;
  if p_amount is null or p_amount < 1 or p_amount > 100000 then raise exception 'bad_amount'; end if;
  if length(trim(coalesce(p_buyer_name, ''))) < 2 or length(trim(coalesce(p_to_name, ''))) < 1 then raise exception 'name_required'; end if;
  if regexp_replace(coalesce(p_buyer_phone, ''), '\D', '', 'g') !~ '^[0-9]{8,15}$' then raise exception 'phone_required'; end if;
  -- a few gifts per buyer per hour is plenty; stops floods of fake gifts
  if (select count(*) from public.gift_cards where provider_id = p.id and buyer_phone = regexp_replace(p_buyer_phone, '\D', '', 'g') and created_at > now() - interval '1 hour') >= 5
    then raise exception 'too_many'; end if;
  loop
    v_code := (select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 31), 1), '')
               from (select extensions.gen_random_bytes(8) b) x, generate_series(0, 7) i);
    exit when not exists (select 1 from public.gift_cards where code = v_code);
  end loop;
  insert into public.gift_cards(provider_id, code, amount, currency, buyer_name, buyer_phone, to_name, to_phone, message)
    values (p.id, v_code, round(p_amount, 2), p.currency, left(trim(p_buyer_name), 80), regexp_replace(p_buyer_phone, '\D', '', 'g'),
            left(trim(p_to_name), 80), nullif(regexp_replace(coalesce(p_to_phone, ''), '\D', '', 'g'), ''), left(coalesce(p_message, ''), 240))
    returning id into v_id;
  return json_build_object('code', v_code, 'id', v_id);
end $$;
grant execute on function public.buy_gift(text, numeric, text, text, text, text, text) to anon, authenticated;

-- What the gift link shows (the code is the secret).
create or replace function public.get_gift(p_code text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('code', g.code, 'amount', g.amount, 'currency', g.currency, 'status', g.status, 'from', g.buyer_name,
    'to', g.to_name, 'message', g.message, 'created_at', g.created_at,
    'provider', json_build_object('handle', p.handle, 'display_name', p.display_name, 'whatsapp', p.whatsapp, 'club', p.club, 'skin', p.skin))
  from public.gift_cards g join public.providers p on p.id = g.provider_id where g.code = upper(p_code)
$$;
grant execute on function public.get_gift(text) to anon, authenticated;

-- The recipient turns an active gift into wallet credit on their own number.
create or replace function public.redeem_gift(p_code text, p_phone text) returns json
language plpgsql security definer set search_path = '' as $$
declare g public.gift_cards; v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if v_phone !~ '^[0-9]{8,15}$' then raise exception 'phone_required'; end if;
  select * into g from public.gift_cards where code = upper(p_code) for update;
  if not found then raise exception 'not_found'; end if;
  if g.status = 'pending' then raise exception 'gift_not_paid'; end if;
  if g.status <> 'active' then raise exception 'gift_used'; end if;
  update public.gift_cards set status = 'redeemed', redeemed_at = now(), redeemed_phone = v_phone where id = g.id;
  insert into public.club_ledger(provider_id, phone, unit, delta, kind, note)
    values (g.provider_id, v_phone, 'cash', g.amount, 'gift', 'Gift card ' || g.code || ' from ' || g.buyer_name);
  return json_build_object('ok', true, 'amount', g.amount, 'currency', g.currency, 'home', public._home_token(g.provider_id, v_phone));
end $$;
grant execute on function public.redeem_gift(text, text) to anon, authenticated;

-- Funnel: how fast and how often people book, by channel (web page vs WhatsApp).
create table if not exists public.funnel_events (
  id bigint generated always as identity primary key,
  provider_id uuid not null references public.providers(id) on delete cascade,
  session text not null, channel text not null, event text not null check (event in ('view','pick','book')),
  ms integer, created_at timestamptz not null default now()
);
create index if not exists funnel_provider_idx on public.funnel_events(provider_id, created_at desc);
alter table public.funnel_events enable row level security;
drop policy if exists "funnel owner read" on public.funnel_events;
create policy "funnel owner read" on public.funnel_events for select to authenticated using ((select auth.uid()) = provider_id);

create or replace function public.track(p_handle text, p_session text, p_channel text, p_event text, p_ms integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_p uuid;
begin
  if p_event not in ('view','pick','book') or length(coalesce(p_session, '')) not between 6 and 40 then return; end if;
  select id into v_p from public.providers where handle = lower(p_handle); if v_p is null then return; end if;
  if exists (select 1 from public.funnel_events where provider_id = v_p and session = p_session and event = p_event) then return; end if;
  insert into public.funnel_events(provider_id, session, channel, event, ms)
    values (v_p, p_session, left(coalesce(nullif(p_channel, ''), 'web'), 20), p_event, case when p_ms between 0 and 86400000 then p_ms end);
end $$;
grant execute on function public.track(text, text, text, text, integer) to anon, authenticated;

-- Everything the customer's page shows, in one call.
create or replace function public.my_home(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare l public.customer_links; p public.providers; v_name text; v_usual uuid; v_member json;
begin
  select * into l from public.customer_links where token = p_token;
  if not found then return null; end if;
  update public.customer_links set last_seen = now() where token = p_token and (last_seen is null or last_seen < now() - interval '5 minutes');
  select * into p from public.providers where id = l.provider_id;
  select coalesce(c.name, (select b.client_name from public.bookings b where b.provider_id = l.provider_id and b.client_phone = l.phone order by b.created_at desc limit 1))
    into v_name from (select 1) x left join public.clients c on c.provider_id = l.provider_id and c.phone = l.phone;
  select service_id into v_usual from (select service_id from public.bookings where provider_id = l.provider_id and client_phone = l.phone
    and status in ('confirmed','completed') and not is_block order by starts_at desc limit 10) r group by service_id order by count(*) desc limit 1;
  if coalesce((p.club->>'on')::boolean, false) then v_member := public._club_member(p.id, l.phone); end if;
  return json_build_object(
    'phone', l.phone, 'name', v_name, 'usual', v_usual, 'member', v_member,
    'provider', json_build_object('handle', p.handle, 'display_name', p.display_name, 'tagline', p.tagline, 'location', p.location, 'maps_url', p.maps_url,
      'whatsapp', p.whatsapp, 'currency', p.currency, 'timezone', p.timezone, 'skin', p.skin, 'club', p.club, 'cutoff_hours', p.cutoff_hours),
    'upcoming', coalesce((select json_agg(x order by x.starts_at) from (select b.id, b.starts_at, b.ends_at, b.status, b.amount, b.paid, b.payment_status, s.name service_name, s.duration_min
      from public.bookings b join public.services s on s.id = b.service_id where b.provider_id = l.provider_id and b.client_phone = l.phone and not b.is_block
      and b.status in ('held','confirmed') and b.ends_at > now() order by b.starts_at limit 5) x), '[]'::json),
    'past', coalesce((select json_agg(x order by x.starts_at desc) from (select b.id, b.starts_at, b.status, b.amount, s.name service_name, b.service_id
      from public.bookings b join public.services s on s.id = b.service_id where b.provider_id = l.provider_id and b.client_phone = l.phone and not b.is_block
      and b.status in ('confirmed','completed') and b.ends_at <= now() order by b.starts_at desc limit 8) x), '[]'::json),
    'visits', (select count(*) from public.bookings where provider_id = l.provider_id and client_phone = l.phone and status = 'completed'),
    'gifts', coalesce((select json_agg(json_build_object('code', code, 'amount', amount, 'status', status, 'to', to_name) order by created_at desc)
      from public.gift_cards where provider_id = l.provider_id and buyer_phone = l.phone), '[]'::json)
  );
end $$;
grant execute on function public.my_home(text) to anon, authenticated;
