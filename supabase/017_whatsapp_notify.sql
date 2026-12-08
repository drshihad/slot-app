-- 017: WhatsApp confirmation (with the customer's personal link) after web bookings, moves and cancellations.
alter table public.whatsapp_accounts add column if not exists tpl_status text;
insert into private.settings(key, value) values ('notify_url', 'https://dsppfznvcvvqucbgegfi.supabase.co/functions/v1/slot-notify')
  on conflict (key) do update set value = excluded.value;
create or replace function public._wa_notify_event() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_url text; v_secret text;
begin
  if new.actor = 'provider' or new.type not in ('confirmed','cancelled','moved') or coalesce(new.channel, '') = 'whatsapp' then return new; end if;
  if not exists (select 1 from public.whatsapp_accounts where provider_id = new.provider_id and status = 'active') then return new; end if;
  select value into v_url from private.settings where key = 'notify_url';
  select value into v_secret from private.settings where key = 'push_hook_secret';
  perform net.http_post(url := v_url, body := jsonb_build_object('event_id', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', v_secret));
  return new;
exception when others then return new;  -- a message never blocks a booking
end $$;
drop trigger if exists wa_notify_event on public.booking_events;
create trigger wa_notify_event after insert on public.booking_events for each row execute function public._wa_notify_event();
