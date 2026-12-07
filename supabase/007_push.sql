-- Slot 007: push notifications (keys are stored privately, readable only by the server)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.settings (key text primary key, value text not null);
insert into private.settings(key, value) values
  ('vapid_public', 'BOU1010gr_YVfBeudcSTm7rEdIMvPk4A0t0hiVIAEr4iTQLih3sUhZHB5lc9VVV0G995pjOHkfUkrGzB21BzKr4'), ('vapid_private', '<VAPID_PRIVATE_KEY>'),
  ('push_hook_secret', '<RANDOM_HOOK_SECRET>'), ('push_url', 'https://dsppfznvcvvqucbgegfi.supabase.co/functions/v1/slot-push')
on conflict (key) do update set value = excluded.value;

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null, auth text not null,
  lang text, created_at timestamptz not null default now()
);
create index if not exists push_subs_provider_idx on public.push_subscriptions(provider_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists "push owner all" on public.push_subscriptions;
create policy "push owner all" on public.push_subscriptions for all to authenticated
  using ((select auth.uid()) = provider_id) with check ((select auth.uid()) = provider_id);

create or replace function public.push_config() returns json
language sql stable security definer set search_path = '' as $$
  select json_object_agg(key, value) from private.settings where key in ('vapid_public','vapid_private','push_hook_secret');
$$;
revoke execute on function public.push_config() from public, anon, authenticated;
grant execute on function public.push_config() to service_role;

-- Every client-side event (new booking, payment, cancel, move) pings the push sender.
create or replace function public._push_event() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_url text; v_secret text;
begin
  if new.actor = 'provider' or new.type not in ('confirmed','paid','cancelled','moved') then return new; end if;
  if not exists (select 1 from public.push_subscriptions where provider_id = new.provider_id) then return new; end if;
  select value into v_url from private.settings where key = 'push_url';
  select value into v_secret from private.settings where key = 'push_hook_secret';
  perform net.http_post(url := v_url, body := jsonb_build_object('event_id', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', v_secret));
  return new;
exception when others then return new;  -- never block a booking because a notification failed
end $$;
drop trigger if exists push_event on public.booking_events;
create trigger push_event after insert on public.booking_events for each row execute function public._push_event();
