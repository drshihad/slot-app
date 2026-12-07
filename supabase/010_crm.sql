-- Slot 010: WhatsApp-first CRM — client profiles, consent, messages, campaigns, tap-to-check-in
alter table public.providers add column if not exists crm jsonb not null default '{}'::jsonb;  -- autopilot switches

create table if not exists public.clients (
  id              uuid primary key default gen_random_uuid(),
  provider_id     uuid not null references public.providers(id) on delete cascade,
  phone           text not null check (phone ~ '^[0-9]{8,15}$'),
  name            text check (name is null or length(name) <= 80),
  tags            text[] not null default '{}',
  note            text check (note is null or length(note) <= 2000),
  birthday        date,
  consent_marketing boolean not null default false,
  consent_at      timestamptz,
  consent_source  text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (provider_id, phone)
);
create index if not exists clients_provider_idx on public.clients(provider_id);
alter table public.clients enable row level security;
drop policy if exists "clients owner all" on public.clients;
create policy "clients owner all" on public.clients for all to authenticated
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);

create table if not exists public.campaigns (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  name        text not null check (length(name) <= 80),
  segment     text not null,
  body        text not null check (length(body) <= 1000),
  created_at  timestamptz not null default now()
);
create index if not exists campaigns_provider_idx on public.campaigns(provider_id);
alter table public.campaigns enable row level security;
drop policy if exists "campaigns owner all" on public.campaigns;
create policy "campaigns owner all" on public.campaigns for all to authenticated
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);

-- Every message sent to a client (by hand, by autopilot or by campaign) — used to measure what turns into bookings.
create table if not exists public.crm_messages (
  id           uuid primary key default gen_random_uuid(),
  provider_id  uuid not null references public.providers(id) on delete cascade,
  client_phone text not null,
  kind         text not null check (kind ~ '^[a-z_]{2,24}$'),
  campaign_id  uuid references public.campaigns(id) on delete set null,
  channel      text not null default 'whatsapp',
  sent_at      timestamptz not null default now()
);
create index if not exists crm_messages_provider_idx on public.crm_messages(provider_id, sent_at desc);
create index if not exists crm_messages_campaign_idx on public.crm_messages(campaign_id);
alter table public.crm_messages enable row level security;
drop policy if exists "crm messages owner all" on public.crm_messages;
create policy "crm messages owner all" on public.crm_messages for all to authenticated
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);

-- Public: a customer joins the business's WhatsApp list (explicit consent, recorded with its source).
create or replace function public.join_list(p_handle text, p_name text, p_phone text, p_source text default 'web') returns json
language plpgsql security definer set search_path = '' as $$
declare v_p uuid; v_phone text := regexp_replace(coalesce(p_phone,''), '\D', '', 'g');
begin
  if length(v_phone) < 8 or length(v_phone) > 15 then raise exception 'phone_required'; end if;
  select id into v_p from public.providers where handle = lower(p_handle);
  if v_p is null then raise exception 'provider_not_found'; end if;
  insert into public.clients(provider_id, phone, name, consent_marketing, consent_at, consent_source)
    values (v_p, v_phone, nullif(left(trim(coalesce(p_name,'')), 80), ''), true, now(), left(coalesce(p_source,'web'), 20))
  on conflict (provider_id, phone) do update set consent_marketing = true, consent_at = now(), consent_source = excluded.consent_source,
    name = coalesce(public.clients.name, excluded.name), updated_at = now();
  return json_build_object('ok', true);
end $$;
grant execute on function public.join_list(text, text, text, text) to anon, authenticated;

-- Public: tap-to-check-in. Finds the caller's booking only close to its start time (1 h before to 2 h after).
create or replace function public.checkin_lookup(p_handle text, p_phone text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('booking_id', b.id, 'starts_at', b.starts_at)
  from public.bookings b join public.providers p on p.id = b.provider_id
  where p.handle = lower(p_handle) and b.client_phone = regexp_replace(coalesce(p_phone,''), '\D', '', 'g')
    and length(regexp_replace(coalesce(p_phone,''), '\D', '', 'g')) >= 8
    and b.status = 'confirmed' and not b.is_block
    and b.starts_at between now() - interval '2 hours' and now() + interval '1 hour'
  order by b.starts_at limit 1;
$$;
grant execute on function public.checkin_lookup(text, text) to anon, authenticated;
