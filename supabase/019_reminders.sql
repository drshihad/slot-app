-- 019 · Automatic WhatsApp reminders (day before + 2 hours before) and delivery tracking.
-- Runs only for businesses whose WhatsApp is connected; until Meta approval it simply finds nothing to do.

alter table public.whatsapp_accounts add column if not exists tpls jsonb not null default '{}'::jsonb;
alter table public.bookings add column if not exists remind_day_at timestamptz;
alter table public.bookings add column if not exists remind_soon_at timestamptz;
alter table public.bookings add column if not exists wa_unreachable boolean not null default false;

-- Every business-started WhatsApp message Slot sends, so delivery receipts can be matched back to the booking.
create table if not exists public.wa_outbox (
  wa_message_id text primary key,
  provider_id uuid not null references public.providers(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  kind text not null,
  status text not null default 'sent',
  error_code int,
  created_at timestamptz not null default now()
);
create index if not exists wa_outbox_booking on public.wa_outbox(booking_id);
alter table public.wa_outbox enable row level security;
drop policy if exists wa_outbox_owner on public.wa_outbox;
create policy wa_outbox_owner on public.wa_outbox for select using (provider_id = (select auth.uid()));

-- Called by the WhatsApp webhook for each delivery receipt. 131026 = the number isn't on WhatsApp (or can't receive).
create or replace function public.wa_status(p_id text, p_status text, p_code int default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_booking uuid;
begin
  update public.wa_outbox set status = left(p_status, 20), error_code = coalesce(p_code, error_code)
   where wa_message_id = p_id returning booking_id into v_booking;
  if v_booking is not null and p_status = 'failed' and p_code in (131026, 131030) then
    update public.bookings set wa_unreachable = true where id = v_booking;
  elsif v_booking is not null and p_status in ('delivered', 'read') then
    update public.bookings set wa_unreachable = false where id = v_booking and wa_unreachable;
  end if;
end $$;
revoke all on function public.wa_status(text, text, int) from public, anon, authenticated;
grant execute on function public.wa_status(text, text, int) to service_role;

-- Every 10 minutes: find bookings due a reminder and hand each to the notifier.
create or replace function public._send_reminders()
returns int language plpgsql security definer set search_path = '' as $$
declare v_url text; v_secret text; r record; n int := 0;
begin
  select value into v_url from private.settings where key = 'notify_url';
  select value into v_secret from private.settings where key = 'push_hook_secret';
  if v_url is null then return 0; end if;
  for r in
    select b.id, case when b.starts_at <= now() + interval '150 minutes' then 'soon' else 'day' end as kind
      from public.bookings b
      join public.whatsapp_accounts w on w.provider_id = b.provider_id and w.status = 'active'
     where b.status = 'confirmed' and not coalesce(b.is_block, false) and b.client_phone ~ '^\d{8,15}$'
       and ((b.starts_at between now() + interval '20 hours' and now() + interval '26 hours' and b.remind_day_at is null and b.created_at < now() - interval '2 hours')
         or (b.starts_at between now() + interval '90 minutes' and now() + interval '150 minutes' and b.remind_soon_at is null and b.created_at < now() - interval '1 hour'))
     limit 200
  loop
    if r.kind = 'day' then update public.bookings set remind_day_at = now() where id = r.id;
    else update public.bookings set remind_soon_at = now() where id = r.id; end if;
    perform net.http_post(url := v_url, body := jsonb_build_object('reminder', r.id, 'when', r.kind),
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', v_secret));
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public._send_reminders() from public, anon, authenticated;

do $$ begin
  if exists (select 1 from cron.job where jobname = 'slot-reminders') then perform cron.unschedule('slot-reminders'); end if;
  perform cron.schedule('slot-reminders', '*/10 * * * *', 'select public._send_reminders()');
end $$;
