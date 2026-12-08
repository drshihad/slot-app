-- 022 · Money: payment lines (split payments), checking them, and invoices that follow each country's rules.
--   booking_payments  every amount received for a booking: cash, card, UPI, transfer, online, wallet, gift card…
--                     status: received (counted) · pending (customer says they paid; to check) · verified (checked against the bank) · rejected
--                     A booking's prepaid / paid follow its lines. Older writers (online checkout, "mark paid") are mirrored into lines.
--   invoices          one per booking (+ credit notes), gapless numbers per business and year, never edited once issued.

create table if not exists public.booking_payments (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  method text not null check (method in ('cash', 'card', 'upi', 'transfer', 'online', 'wallet', 'gift', 'pass', 'other')),
  status text not null default 'received' check (status in ('received', 'pending', 'verified', 'rejected')),
  source text not null default 'desk' check (source in ('desk', 'customer', 'gateway', 'legacy', 'system')),
  ref text check (char_length(ref) <= 120),
  bank_ref text check (char_length(bank_ref) <= 200),
  received_at timestamptz not null default now(),
  verified_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists booking_payments_booking on public.booking_payments(booking_id);
create index if not exists booking_payments_day on public.booking_payments(provider_id, received_at);
alter table public.booking_payments enable row level security;
drop policy if exists bp_team on public.booking_payments;
create policy bp_team on public.booking_payments for all using (public.team_role(provider_id) in ('owner', 'manager'))
  with check (public.team_role(provider_id) in ('owner', 'manager'));
drop policy if exists bp_staff on public.booking_payments;
create policy bp_staff on public.booking_payments for select using (public.team_role(provider_id) = 'staff'
  and exists (select 1 from public.bookings b where b.id = booking_id and b.staff_id = public.team_staff_id(b.provider_id)));
drop policy if exists bp_staff_add on public.booking_payments;
create policy bp_staff_add on public.booking_payments for insert with check (public.team_role(provider_id) = 'staff'
  and exists (select 1 from public.bookings b where b.id = booking_id and b.staff_id = public.team_staff_id(b.provider_id)));

-- Lines → booking totals.
create or replace function public._payment_line_sync()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_b uuid := coalesce(new.booking_id, old.booking_id); v_sum numeric; v_pending boolean; v_methods text[];
begin
  if coalesce(current_setting('slot.ledger_mirror', true), '') = '1' then return null; end if;
  select coalesce(sum(amount) filter (where status in ('received', 'verified')), 0), bool_or(status = 'pending'),
         array_agg(distinct method) filter (where status in ('received', 'verified'))
    into v_sum, v_pending, v_methods from public.booking_payments where booking_id = v_b;
  perform set_config('slot.ledger_sync', '1', true);
  update public.bookings b set prepaid = v_sum, paid = v_sum >= b.amount - 0.005 and b.amount > 0 or b.amount <= 0,
    payment_status = case when v_sum >= b.amount - 0.005 and b.amount > 0 then 'paid' when coalesce(v_pending, false) then 'verify'
                          when b.payment_status in ('verify', 'paid') then case when v_sum > 0 then 'pending' else 'none' end else b.payment_status end,
    pay_method = case when coalesce(array_length(v_methods, 1), 0) = 0 then b.pay_method when array_length(v_methods, 1) > 1 then 'other'
                      else case v_methods[1] when 'upi' then 'transfer' when 'wallet' then 'other' when 'gift' then 'other' when 'pass' then 'other' else v_methods[1] end end
   where b.id = v_b;
  perform set_config('slot.ledger_sync', '', true);
  return null;
end $$;
drop trigger if exists payment_line_sync on public.booking_payments;
create trigger payment_line_sync after insert or update or delete on public.booking_payments for each row execute function public._payment_line_sync();

-- Older writers (online checkout webhook, "mark paid", deposit verified) → a matching line, so every amount is in the ledger.
create or replace function public._payment_mirror()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_counted numeric; v_target numeric; v_method text;
begin
  if coalesce(current_setting('slot.ledger_sync', true), '') = '1' or new.is_block then return new; end if;
  if new.prepaid is not distinct from old.prepaid and new.paid is not distinct from old.paid then return new; end if;
  select coalesce(sum(amount), 0) into v_counted from public.booking_payments where booking_id = new.id and status in ('received', 'verified');
  v_target := case when new.paid then greatest(coalesce(new.prepaid, 0), coalesce(new.amount, 0)) else coalesce(new.prepaid, 0) end;
  if v_target > v_counted + 0.005 then
    v_method := case when coalesce(new.note, '') like '%pay:%' or (new.prepaid > coalesce(old.prepaid, 0) and new.pay_method is null) then 'online' else coalesce(new.pay_method, 'other') end;
    perform set_config('slot.ledger_mirror', '1', true);
    insert into public.booking_payments (provider_id, booking_id, amount, method, status, source, created_by)
      values (new.provider_id, new.id, round(v_target - v_counted, 2), v_method, case when v_method = 'online' then 'verified' else 'received' end,
              case when v_method = 'online' then 'gateway' else 'desk' end, null);
    perform set_config('slot.ledger_mirror', '', true);
  end if;
  return new;
end $$;
drop trigger if exists payment_mirror on public.bookings;
create trigger payment_mirror after update of prepaid, paid on public.bookings for each row execute function public._payment_mirror();

-- History: one line for what each booking already shows as paid.
do $$ begin
  perform set_config('slot.ledger_mirror', '1', true);
  insert into public.booking_payments (provider_id, booking_id, amount, method, status, source, received_at, created_by)
  select b.provider_id, b.id, round(case when b.paid then greatest(b.prepaid, b.amount) else b.prepaid end, 2),
         case b.pay_method when 'cash' then 'cash' when 'card' then 'card' when 'transfer' then 'transfer' when 'online' then 'online' else 'other' end,
         'received', 'legacy', coalesce(b.starts_at, b.created_at), null
    from public.bookings b
   where not b.is_block and (b.paid or b.prepaid > 0) and (case when b.paid then greatest(b.prepaid, b.amount) else b.prepaid end) > 0
     and not exists (select 1 from public.booking_payments x where x.booking_id = b.id);
  perform set_config('slot.ledger_mirror', '', true);
end $$;

-- The customer says they paid (part of) it by transfer or UPI: a line to check, never counted until the business confirms it.
create or replace function public.report_payment(p_id uuid, p_amount numeric, p_method text default 'transfer', p_ref text default null)
returns json language plpgsql security definer set search_path = '' as $$
declare v_b public.bookings; v_open numeric; v_pending numeric; v_n int;
begin
  select * into v_b from public.bookings where id = p_id;
  if not found or v_b.status not in ('confirmed', 'completed') or v_b.is_block then raise exception 'booking_not_active'; end if;
  select coalesce(sum(amount) filter (where status = 'pending'), 0), count(*) filter (where status = 'pending') into v_pending, v_n from public.booking_payments where booking_id = p_id;
  v_open := v_b.amount - v_b.prepaid - v_pending;
  if v_n >= 5 then raise exception 'too_many_pending'; end if;
  if coalesce(p_amount, 0) <= 0 or p_amount > v_open + 0.005 then raise exception 'amount_invalid'; end if;
  insert into public.booking_payments (provider_id, booking_id, amount, method, status, source, ref, created_by)
    values (v_b.provider_id, p_id, round(p_amount, 2), case when p_method in ('transfer', 'upi', 'card', 'cash', 'other') then p_method else 'transfer' end,
            'pending', 'customer', left(nullif(trim(p_ref), ''), 120), null);
  return json_build_object('ok', true, 'left', round(v_open - p_amount, 2));
end $$;
grant execute on function public.report_payment(uuid, numeric, text, text) to anon, authenticated;

-- "I've paid" on the checkout page now also records the line to check.
create or replace function public.claim_payment(p_id uuid, p_method text default 'transfer')
returns json language plpgsql security definer set search_path = '' as $function$
declare v_b public.bookings; v_due numeric;
begin
  perform public.confirm_booking(p_id, null);
  select * into v_b from public.bookings where id = p_id;
  v_due := case when v_b.deposit > 0 then v_b.deposit - v_b.prepaid else 0 end;
  if v_due > 0 and not exists (select 1 from public.booking_payments where booking_id = p_id and status = 'pending') then
    insert into public.booking_payments (provider_id, booking_id, amount, method, status, source, created_by)
      values (v_b.provider_id, p_id, round(v_due, 2), case when p_method in ('cash','card','transfer','upi','online','other') then p_method else 'transfer' end, 'pending', 'customer', null);
  end if;
  update public.bookings set payment_status = case when deposit > 0 and payment_status in ('none','pending') then 'verify' else payment_status end,
         pay_method = coalesce(pay_method, case when p_method in ('cash','card','transfer','online','other') then p_method else 'transfer' end)
   where id = p_id returning * into v_b;
  return json_build_object('status', v_b.status, 'payment_status', v_b.payment_status);
end $function$;

-- ---------- invoices ----------
create table if not exists public.invoice_counters (
  provider_id uuid not null references public.providers(id) on delete cascade,
  series text not null, last int not null default 0,
  primary key (provider_id, series)
);
alter table public.invoice_counters enable row level security;

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  kind text not null check (kind in ('tax_invoice', 'simplified', 'receipt', 'bill_of_supply', 'credit_note')),
  title text not null,
  series text not null, seq int not null, number text not null,
  token text not null unique default encode(extensions.gen_random_bytes(12), 'hex'),
  issued_at timestamptz not null default now(),
  currency text not null,
  subtotal numeric(12,2) not null, tax_total numeric(12,2) not null, total numeric(12,2) not null,
  paid_total numeric(12,2) not null default 0,
  tax jsonb, lines jsonb not null, payments jsonb, seller jsonb not null, buyer jsonb,
  qr text, credit_of uuid references public.invoices(id), reason text,
  created_at timestamptz not null default now(),
  unique (provider_id, series, seq)
);
create index if not exists invoices_booking on public.invoices(booking_id);
alter table public.invoices enable row level security;
drop policy if exists invoices_team on public.invoices;
create policy invoices_team on public.invoices for select using (public.team_role(provider_id) in ('owner', 'manager'));

-- Saudi simplified tax invoice QR (ZATCA phase 1): TLV of seller, VAT number, time, total, VAT — base64.
create or replace function public._zatca_qr(p_seller text, p_vat text, p_at timestamptz, p_total numeric, p_tax numeric)
returns text language plpgsql immutable set search_path = '' as $$
declare v bytea := ''::bytea; f text[]; i int; b bytea;
begin
  f := array[p_seller, coalesce(p_vat, ''), to_char(p_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), to_char(p_total, 'FM999999990.00'), to_char(p_tax, 'FM999999990.00')];
  for i in 1 .. 5 loop
    b := convert_to(f[i], 'UTF8');
    v := v || decode(lpad(to_hex(i), 2, '0'), 'hex') || decode(lpad(to_hex(least(255, length(b))), 2, '0'), 'hex') || substring(b from 1 for 255);
  end loop;
  return replace(encode(v, 'base64'), E'\n', '');
end $$;

create or replace function public._next_number(p_provider uuid, p_series text)
returns int language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  insert into public.invoice_counters (provider_id, series, last) values (p_provider, p_series, 1)
    on conflict (provider_id, series) do update set last = public.invoice_counters.last + 1 returning last into v;
  return v;
end $$;

-- Issue (or return) the invoice for a booking, in the form the business's country expects.
create or replace function public.issue_invoice(p_booking uuid, p_buyer jsonb default null)
returns json language plpgsql security definer set search_path = '' as $$
declare v_b public.bookings; v_p public.providers; v_s public.services; v_inv public.invoices; v_role text; v_cc text; v_kind text; v_title text;
  v_rate numeric; v_incl boolean; v_net numeric; v_tax numeric; v_total numeric; v_series text; v_seq int; v_split boolean := false; v_registered boolean; v_buyer_tax text;
begin
  select * into v_b from public.bookings where id = p_booking;
  if not found or v_b.is_block then raise exception 'booking_not_found'; end if;
  v_role := public.team_role(v_b.provider_id);
  if v_role is null or (v_role = 'staff' and v_b.staff_id is distinct from public.team_staff_id(v_b.provider_id)) then raise exception 'not_allowed'; end if;
  select * into v_inv from public.invoices where booking_id = p_booking and kind <> 'credit_note' order by issued_at limit 1;
  if found then return json_build_object('id', v_inv.id, 'token', v_inv.token, 'number', v_inv.number, 'existing', true); end if;
  if v_b.status not in ('confirmed', 'completed') then raise exception 'booking_not_active'; end if;
  select * into v_p from public.providers where id = v_b.provider_id for update;
  select * into v_s from public.services where id = v_b.service_id;
  v_cc := upper(coalesce(v_p.country, ''));
  v_rate := coalesce(v_p.tax_rate, 0); v_incl := coalesce(v_p.prices_include_tax, true);
  v_registered := nullif(trim(coalesce(v_p.tax_id, '')), '') is not null and v_rate > 0;
  v_buyer_tax := nullif(trim(coalesce(p_buyer ->> 'tax_id', '')), '');
  if not v_registered then v_rate := 0; end if;
  if v_incl then v_total := v_b.amount; v_net := round(v_total / (1 + v_rate / 100.0), 2); v_tax := v_total - v_net;
  else v_net := v_b.amount; v_tax := round(v_net * v_rate / 100.0, 2); v_total := v_net + v_tax; end if;
  -- the document each country expects
  if v_cc = 'IN' then
    if v_registered then v_kind := 'tax_invoice'; v_title := 'Tax Invoice'; v_split := true; else v_kind := 'bill_of_supply'; v_title := 'Bill of Supply'; end if;
  elsif v_cc = 'SA' then
    if v_registered and v_buyer_tax is not null then v_kind := 'tax_invoice'; v_title := 'Tax Invoice · فاتورة ضريبية';
    elsif v_registered then v_kind := 'simplified'; v_title := 'Simplified Tax Invoice · فاتورة ضريبية مبسطة'; else v_kind := 'receipt'; v_title := 'Receipt · إيصال'; end if;
  elsif v_cc in ('AE', 'QA', 'KW', 'OM', 'BH') then
    if v_registered and v_buyer_tax is not null then v_kind := 'tax_invoice'; v_title := 'Tax Invoice';
    elsif v_registered then v_kind := 'simplified'; v_title := 'Tax Invoice'; else v_kind := 'receipt'; v_title := 'Receipt'; end if;
  elsif v_cc = 'GB' then
    if v_registered then v_kind := 'tax_invoice'; v_title := 'VAT Invoice'; else v_kind := 'receipt'; v_title := 'Receipt'; end if;
  else
    if v_registered then v_kind := 'tax_invoice'; v_title := 'Tax Invoice'; else v_kind := 'receipt'; v_title := 'Receipt'; end if;
  end if;
  v_series := case when v_kind = 'receipt' then 'RCP' when v_kind = 'bill_of_supply' then 'BOS' else 'INV' end || '-' || to_char(now() at time zone v_p.timezone, 'YYYY');
  v_seq := public._next_number(v_p.id, v_series);
  insert into public.invoices (provider_id, booking_id, kind, title, series, seq, number, currency, subtotal, tax_total, total, paid_total, tax, lines, payments, seller, buyer, qr)
  values (v_p.id, p_booking, v_kind, v_title, v_series, v_seq, v_series || '-' || lpad(v_seq::text, 5, '0'), v_p.currency, v_net, v_tax, v_total, least(v_total, v_b.prepaid),
    jsonb_build_object('name', coalesce(v_p.tax_name, 'VAT'), 'rate', v_rate, 'inclusive', v_incl, 'split', v_split),
    jsonb_build_array(jsonb_build_object('name', coalesce(v_s.name, 'Service'), 'qty', v_b.seats,
      'when', to_char(v_b.starts_at at time zone v_p.timezone, 'DD Mon YYYY, HH24:MI'), 'net', v_net, 'tax', v_tax, 'total', v_total,
      'list', case when v_b.list_price > v_b.amount then v_b.list_price else null end)),
    (select coalesce(jsonb_agg(jsonb_build_object('method', x.method, 'amount', x.amount, 'at', x.received_at) order by x.received_at), '[]'::jsonb)
       from public.booking_payments x where x.booking_id = p_booking and x.status in ('received', 'verified')),
    jsonb_build_object('name', v_p.display_name, 'address', v_p.location, 'tax_id', nullif(trim(coalesce(v_p.tax_id, '')), ''), 'tax_name', v_p.tax_name, 'phone', v_p.whatsapp, 'handle', v_p.handle, 'country', v_cc),
    jsonb_build_object('name', coalesce(nullif(trim(p_buyer ->> 'name'), ''), v_b.client_name), 'phone', v_b.client_phone, 'tax_id', v_buyer_tax,
      'address', nullif(trim(coalesce(p_buyer ->> 'address', '')), '')),
    case when v_cc = 'SA' and v_registered then public._zatca_qr(v_p.display_name, v_p.tax_id, now(), v_total, v_tax) else null end)
  returning * into v_inv;
  return json_build_object('id', v_inv.id, 'token', v_inv.token, 'number', v_inv.number, 'existing', false);
end $$;
grant execute on function public.issue_invoice(uuid, jsonb) to authenticated;

-- Corrections never edit an invoice: a credit note references it.
create or replace function public.issue_credit_note(p_invoice uuid, p_amount numeric, p_reason text default null)
returns json language plpgsql security definer set search_path = '' as $$
declare v_i public.invoices; v_p public.providers; v_cn public.invoices; v_used numeric; v_rate numeric; v_net numeric; v_tax numeric; v_series text; v_seq int;
begin
  select * into v_i from public.invoices where id = p_invoice and kind <> 'credit_note';
  if not found then raise exception 'invoice_not_found'; end if;
  if public.team_role(v_i.provider_id) not in ('owner', 'manager') then raise exception 'not_allowed'; end if;
  select coalesce(sum(total), 0) into v_used from public.invoices where credit_of = p_invoice;
  if coalesce(p_amount, 0) <= 0 or p_amount > v_i.total - v_used + 0.005 then raise exception 'amount_invalid'; end if;
  select * into v_p from public.providers where id = v_i.provider_id for update;
  v_rate := coalesce((v_i.tax ->> 'rate')::numeric, 0);
  v_net := round(p_amount / (1 + v_rate / 100.0), 2); v_tax := p_amount - v_net;
  v_series := 'CN-' || to_char(now() at time zone v_p.timezone, 'YYYY');
  v_seq := public._next_number(v_p.id, v_series);
  insert into public.invoices (provider_id, booking_id, kind, title, series, seq, number, currency, subtotal, tax_total, total, paid_total, tax, lines, seller, buyer, credit_of, reason, qr)
  values (v_p.id, v_i.booking_id, 'credit_note', case when upper(coalesce(v_p.country, '')) = 'SA' then 'Credit Note · إشعار دائن' else 'Credit Note' end,
    v_series, v_seq, v_series || '-' || lpad(v_seq::text, 5, '0'), v_i.currency, v_net, v_tax, p_amount, 0, v_i.tax,
    jsonb_build_array(jsonb_build_object('name', 'Credit for ' || v_i.number, 'qty', 1, 'net', v_net, 'tax', v_tax, 'total', p_amount)),
    v_i.seller, v_i.buyer, v_i.id, left(nullif(trim(p_reason), ''), 300),
    case when v_i.qr is not null then public._zatca_qr(v_i.seller ->> 'name', v_i.seller ->> 'tax_id', now(), p_amount, v_tax) else null end)
  returning * into v_cn;
  return json_build_object('id', v_cn.id, 'token', v_cn.token, 'number', v_cn.number);
end $$;
grant execute on function public.issue_credit_note(uuid, numeric, text) to authenticated;

-- The invoice page (the token in the link is the secret).
create or replace function public.get_invoice(p_token text)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('id', i.id, 'kind', i.kind, 'title', i.title, 'number', i.number, 'issued_at', i.issued_at, 'currency', i.currency,
    'subtotal', i.subtotal, 'tax_total', i.tax_total, 'total', i.total, 'paid_total', i.paid_total, 'tax', i.tax, 'lines', i.lines, 'payments', i.payments,
    'seller', i.seller, 'buyer', i.buyer, 'qr', i.qr, 'reason', i.reason, 'timezone', p.timezone, 'skin', p.skin,
    'credit_of', (select number from public.invoices c where c.id = i.credit_of),
    'credits', (select coalesce(json_agg(json_build_object('number', c.number, 'total', c.total, 'token', c.token)), '[]'::json) from public.invoices c where c.credit_of = i.id))
  from public.invoices i join public.providers p on p.id = i.provider_id
  where i.token = p_token;
$$;
grant execute on function public.get_invoice(text) to anon, authenticated;

-- The pass links to its invoice once issued (the booking id is the pass capability).
create or replace function public.pass_invoice(p_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select token from public.invoices where booking_id = p_id and kind <> 'credit_note' order by issued_at limit 1;
$$;
grant execute on function public.pass_invoice(uuid) to anon, authenticated;
