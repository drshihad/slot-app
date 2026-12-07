-- Slot 011: Club — modular membership economy (points, tiers, rewards, stamps, plans, wallet, referrals)
alter table public.providers add column if not exists club jsonb not null default '{}'::jsonb;
alter table public.clients add column if not exists club_plan text check (club_plan is null or length(club_plan) <= 40),
  add column if not exists plan_until date;

create table if not exists public.club_ledger (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  phone       text not null check (phone ~ '^[0-9]{8,15}$'),
  delta       numeric(12,2) not null,
  unit        text not null default 'pts' check (unit in ('pts','cash','stamp')),
  kind        text not null check (kind ~ '^[a-z_]{2,24}$'),
  note        text check (note is null or length(note) <= 120),
  booking_id  uuid references public.bookings(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists club_ledger_pp on public.club_ledger(provider_id, phone);
alter table public.club_ledger enable row level security;
create policy club_ledger_owner on public.club_ledger for all to authenticated
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);

create table if not exists public.club_redemptions (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  phone       text not null,
  reward_id   text not null,
  title       text not null,
  cost        numeric(12,2) not null,
  unit        text not null default 'pts',
  code        text not null,
  status      text not null default 'ready' check (status in ('ready','used','cancelled')),
  created_at  timestamptz not null default now(),
  used_at     timestamptz
);
create index if not exists club_red_pp on public.club_redemptions(provider_id, status);
alter table public.club_redemptions enable row level security;
create policy club_red_owner on public.club_redemptions for all to authenticated
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);

-- Earn on completion: points per currency unit, off-peak multiplier, welcome bonus, a stamp.
create or replace function public._club_on_complete() returns trigger language plpgsql security definer set search_path = '' as $$
declare c jsonb; v_tz text; v_local timestamp; v_pts numeric := 0; v_mult numeric := 1;
begin
  if new.status <> 'completed' or old.status = 'completed' or coalesce(new.is_block, false) or new.client_phone !~ '^[0-9]{8,15}$' then return new; end if;
  select club, timezone into c, v_tz from public.providers where id = new.provider_id;
  if coalesce((c->>'on')::boolean, false) is not true then return new; end if;
  if exists (select 1 from public.club_ledger where booking_id = new.id and kind in ('earn','stamp')) then return new; end if;
  if coalesce((c#>>'{points,on}')::boolean, false) then
    v_local := new.starts_at at time zone v_tz;
    if coalesce((c#>>'{offpeak,on}')::boolean, false)
       and (c#>'{offpeak,days}') @> to_jsonb(extract(dow from v_local)::int)
       and (extract(hour from v_local) * 60 + extract(minute from v_local)) < coalesce((c#>>'{offpeak,before}')::int, 960) then
      v_mult := greatest(1, least(5, coalesce((c#>>'{offpeak,mult}')::numeric, 2)));
    end if;
    v_pts := floor(coalesce(new.amount, 0) * least(100, greatest(0, coalesce((c#>>'{points,rate}')::numeric, 1))) * v_mult);
    if not exists (select 1 from public.club_ledger where provider_id = new.provider_id and phone = new.client_phone and kind = 'welcome')
       and coalesce((c#>>'{points,welcome}')::numeric, 0) > 0 then
      insert into public.club_ledger(provider_id, phone, delta, kind, note) values (new.provider_id, new.client_phone, least(100000, (c#>>'{points,welcome}')::numeric), 'welcome', 'Welcome to the club');
    end if;
    if v_pts > 0 then
      insert into public.club_ledger(provider_id, phone, delta, kind, note, booking_id)
      values (new.provider_id, new.client_phone, v_pts, 'earn', case when v_mult > 1 then v_mult || '× off-peak' else null end, new.id);
    end if;
  end if;
  if coalesce((c#>>'{stamps,on}')::boolean, false) then
    insert into public.club_ledger(provider_id, phone, delta, unit, kind, booking_id) values (new.provider_id, new.client_phone, 1, 'stamp', 'stamp', new.id);
  end if;
  return new;
end $$;
revoke all on function public._club_on_complete() from public, anon, authenticated;
drop trigger if exists club_on_complete on public.bookings;
create trigger club_on_complete after update of status on public.bookings for each row execute function public._club_on_complete();

-- Member state for one person (used by the two public functions below).
create or replace function public._club_member(p_provider uuid, p_phone text) returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'points', coalesce((select sum(delta) from public.club_ledger where provider_id = p_provider and phone = p_phone and unit = 'pts'), 0),
    'tier_points', coalesce((select sum(delta) from public.club_ledger where provider_id = p_provider and phone = p_phone and unit = 'pts' and delta > 0 and created_at > now() - interval '365 days'), 0),
    'cash', coalesce((select sum(delta) from public.club_ledger where provider_id = p_provider and phone = p_phone and unit = 'cash'), 0),
    'stamps', coalesce((select sum(delta) from public.club_ledger where provider_id = p_provider and phone = p_phone and unit = 'stamp'), 0),
    'plan', (select club_plan from public.clients where provider_id = p_provider and phone = p_phone and (plan_until is null or plan_until >= current_date)),
    'plan_until', (select plan_until from public.clients where provider_id = p_provider and phone = p_phone),
    'claims', coalesce((select json_agg(json_build_object('id', r.id, 'title', r.title, 'code', r.code, 'created_at', r.created_at) order by r.created_at desc)
                        from public.club_redemptions r where r.provider_id = p_provider and r.phone = p_phone and r.status = 'ready'), '[]'::json),
    'history', coalesce((select json_agg(x) from (select delta, unit, kind, note, created_at from public.club_ledger where provider_id = p_provider and phone = p_phone order by created_at desc limit 12) x), '[]'::json))
$$;
revoke all on function public._club_member(uuid, text) from public, anon, authenticated;

-- Public: the member card behind a Slot Pass (the pass id is the secret).
create or replace function public.get_member(p_booking_id uuid) returns json language plpgsql stable security definer set search_path = '' as $$
declare b record; c jsonb;
begin
  select bk.provider_id, bk.client_phone, bk.client_name into b from public.bookings bk where bk.id = p_booking_id;
  if not found or b.client_phone !~ '^[0-9]{8,15}$' then return null; end if;
  select club into c from public.providers where id = b.provider_id;
  if coalesce((c->>'on')::boolean, false) is not true then return null; end if;
  return json_build_object('club', c, 'name', b.client_name, 'member', public._club_member(b.provider_id, b.client_phone));
end $$;
revoke all on function public.get_member(uuid) from public;
grant execute on function public.get_member(uuid) to anon, authenticated;

-- Public: burn points (or stamps) on a reward. Returns the code to show at the desk.
create or replace function public.redeem_reward(p_booking_id uuid, p_reward_id text) returns json language plpgsql security definer set search_path = '' as $$
declare b record; c jsonb; r jsonb; v_cost numeric; v_unit text; v_bal numeric; v_code text;
begin
  select bk.provider_id, bk.client_phone into b from public.bookings bk where bk.id = p_booking_id;
  if not found or b.client_phone !~ '^[0-9]{8,15}$' then raise exception 'not_found'; end if;
  select club into c from public.providers where id = b.provider_id;
  if coalesce((c->>'on')::boolean, false) is not true then raise exception 'club_off'; end if;
  perform pg_advisory_xact_lock(hashtext(b.provider_id::text || b.client_phone));
  if p_reward_id = 'stamp_card' then
    if not coalesce((c#>>'{stamps,on}')::boolean, false) then raise exception 'not_found'; end if;
    v_cost := greatest(2, coalesce((c#>>'{stamps,every}')::numeric, 6)); v_unit := 'stamp';
    r := jsonb_build_object('title', coalesce(c#>>'{stamps,reward}', 'Free visit'));
  else
    if not coalesce((c#>>'{rewards,on}')::boolean, false) then raise exception 'not_found'; end if;
    select x into r from jsonb_array_elements(c#>'{rewards,list}') x where x->>'id' = p_reward_id;
    if r is null then raise exception 'not_found'; end if;
    v_cost := greatest(1, (r->>'cost')::numeric); v_unit := 'pts';
  end if;
  select coalesce(sum(delta), 0) into v_bal from public.club_ledger where provider_id = b.provider_id and phone = b.client_phone and unit = v_unit;
  if v_bal < v_cost then raise exception 'not_enough_points'; end if;
  v_code := upper(substr(translate(encode(extensions.gen_random_bytes(6), 'base64'), '+/=0O1Il', 'XYZ'), 1, 6));
  insert into public.club_ledger(provider_id, phone, delta, unit, kind, note) values (b.provider_id, b.client_phone, -v_cost, v_unit, 'burn', left(r->>'title', 120));
  insert into public.club_redemptions(provider_id, phone, reward_id, title, cost, unit, code) values (b.provider_id, b.client_phone, p_reward_id, left(r->>'title', 120), v_cost, v_unit, v_code);
  return json_build_object('code', v_code, 'title', r->>'title');
end $$;
revoke all on function public.redeem_reward(uuid, text) from public;
grant execute on function public.redeem_reward(uuid, text) to anon, authenticated;
