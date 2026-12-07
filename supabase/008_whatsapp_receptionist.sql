-- Slot 008: WhatsApp receptionist (conversation memory + per-business WhatsApp number)
alter table public.providers
  add column if not exists wa_phone_id text unique,
  add column if not exists wa_assistant boolean not null default true;
create table if not exists public.wa_sessions (
  key text primary key,
  provider_id uuid references public.providers(id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists wa_sessions_provider_idx on public.wa_sessions(provider_id);
alter table public.wa_sessions enable row level security;
insert into private.settings(key, value) values ('wa_verify_token', encode(gen_random_bytes(16), 'hex')) on conflict (key) do nothing;
create or replace function public.wa_config() returns json
language sql stable security definer set search_path = '' as $$
  select json_object_agg(key, value) from private.settings where key in ('wa_verify_token');
$$;
revoke execute on function public.wa_config() from public, anon, authenticated;
grant execute on function public.wa_config() to service_role;
