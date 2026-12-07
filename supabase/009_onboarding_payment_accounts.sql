-- Slot 009: professional onboarding — country, channels, connected payment accounts
alter table public.providers
  add column if not exists country  text check (country is null or country ~ '^[A-Z]{2}$'),
  add column if not exists channels text[] not null default '{}';

-- One row per payment provider a business connects.
-- status: active (ready to take money) · pending (finishing the provider's own sign-up) · requested (Slot activates this provider for them)
create table if not exists public.payment_accounts (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  gateway     text not null check (gateway ~ '^[a-z0-9_]{2,24}$'),
  status      text not null default 'requested' check (status in ('active','pending','requested','disabled')),
  account_ref text,               -- e.g. Stripe acct_…, Razorpay linked account id (server only)
  details     jsonb not null default '{}'::jsonb,  -- e.g. {"upi_id": "...", "link": "..."}
  is_primary  boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (provider_id, gateway)
);
create index if not exists payment_accounts_provider_idx on public.payment_accounts(provider_id);
alter table public.payment_accounts enable row level security;
drop policy if exists "pay accounts owner read" on public.payment_accounts;
drop policy if exists "pay accounts owner insert" on public.payment_accounts;
drop policy if exists "pay accounts owner update" on public.payment_accounts;
drop policy if exists "pay accounts owner delete" on public.payment_accounts;
create policy "pay accounts owner read"   on public.payment_accounts for select to authenticated using ((select auth.uid()) = provider_id);
create policy "pay accounts owner insert" on public.payment_accounts for insert to authenticated with check ((select auth.uid()) = provider_id);
create policy "pay accounts owner update" on public.payment_accounts for update to authenticated using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);
create policy "pay accounts owner delete" on public.payment_accounts for delete to authenticated using ((select auth.uid()) = provider_id);

-- Owners can never mark a gateway account as active themselves: only UPI IDs and payment links are
-- active on entry; Stripe/Razorpay become active only when the server confirms it with the provider.
create or replace function public._payment_account_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.role()) = 'service_role' then new.updated_at := now(); return new; end if;
  if tg_op = 'UPDATE' then
    new.account_ref := old.account_ref;               -- server-owned
    if new.gateway <> old.gateway then raise exception 'gateway_immutable'; end if;
  else
    new.account_ref := null;
  end if;
  if new.gateway = 'upi' then
    if coalesce(new.details->>'upi_id','') !~ '^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,64}$' then raise exception 'upi_invalid'; end if;
    new.status := case when new.status = 'disabled' then 'disabled' else 'active' end;
  elsif new.gateway = 'link' then
    if coalesce(new.details->>'link','') !~ '^https://[^\s]{4,500}$' then raise exception 'link_invalid'; end if;
    new.status := case when new.status = 'disabled' then 'disabled' else 'active' end;
  elsif new.gateway = 'cash' then
    new.status := case when new.status = 'disabled' then 'disabled' else 'active' end;
  else
    new.status := case when new.status = 'disabled' then 'disabled'
                       when tg_op = 'UPDATE' then old.status else 'requested' end;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists payment_account_guard on public.payment_accounts;
create trigger payment_account_guard before insert or update on public.payment_accounts
  for each row execute function public._payment_account_guard();

-- Slot's own fee on online payments (basis points, 200 = 2%). Set by the platform, not by businesses.
insert into private.settings(key, value) values ('platform_fee_bps', '0') on conflict (key) do nothing;
