-- 015: booking inside WhatsApp (WhatsApp Flows) + "talk to a person" handoff
alter table public.whatsapp_accounts
  add column if not exists flow_id text,
  add column if not exists flow_status text,
  add column if not exists flow_error text;

-- Slot's encryption key for WhatsApp Flows. Created by the server on first use; never leaves the server.
create or replace function public.wa_flow_key() returns text
language sql stable security definer set search_path = '' as $$ select value from private.settings where key = 'wa_flow_key' $$;
create or replace function public.wa_flow_key_set(p_value text) returns void
language sql security definer set search_path = '' as $$
  insert into private.settings(key, value) values ('wa_flow_key', p_value) on conflict (key) do nothing $$;
revoke all on function public.wa_flow_key() from public, anon, authenticated;
revoke all on function public.wa_flow_key_set(text) from public, anon, authenticated;
grant execute on function public.wa_flow_key() to service_role;
grant execute on function public.wa_flow_key_set(text) to service_role;
