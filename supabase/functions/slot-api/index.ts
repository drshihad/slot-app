// Slot public booking API + MCP server ("bookable by AI assistants").
// Same access as the public booking page: anyone can see open times and book; nobody can read client data.
//
//  MCP (Model Context Protocol, streamable HTTP):  POST /slot-api   with a JSON-RPC body
//  REST:  GET  /slot-api/providers/:handle
//         GET  /slot-api/providers/:handle/slots?service_id=&from=YYYY-MM-DD&days=7
//         POST /slot-api/providers/:handle/bookings   {service_id, starts_at, client_name, client_phone, seats?}
//         GET  /slot-api/bookings/:id
//  PAY:   GET  /slot-api/pay/config                       which gateways are switched on
//         POST /slot-api/pay/start   {booking_id, return_url}  returns where to send the client to pay
//         POST /slot-api/pay/webhook/stripe                Stripe → checkout.session.completed
//         POST /slot-api/pay/webhook/razorpay              Razorpay → payment_link.paid
//  CONNECT (signed-in business): POST /slot-api/connect/stripe {return_url} → Stripe's own sign-up for the business
//                                POST /slot-api/connect/stripe/refresh      → re-checks the account with Stripe
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = Deno.env.get("SLOT_SITE_URL") ?? "https://slot-app-iscl.netlify.app";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, mcp-session-id, mcp-protocol-version",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const env = (k: string) => Deno.env.get(k) ?? "";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// ---------- engine calls ----------
async function getProvider(handle: string) {
  const { data: p } = await db.from("providers").select("id,handle,display_name,tagline,location,currency,timezone,cutoff_hours,skin").eq("handle", handle.toLowerCase()).maybeSingle();
  if (!p) throw new Error("provider_not_found");
  const { data: services } = await db.from("services").select("id,name,duration_min,price,sessions,mode,kind,capacity,lastminute_pct,lastminute_hours")
    .eq("provider_id", p.id).eq("active", true).order("sort");
  const { id: _id, ...pub } = p;
  return { ...pub, booking_page: `${SITE}/${p.handle}`, services: services ?? [] };
}
async function findSlots(handle: string, service_id?: string, from?: string, days?: number) {
  const { data, error } = await db.rpc("get_open_slots", { p_handle: handle, p_service_id: service_id ?? null, p_from: from ?? null, p_days: Math.min(days ?? 7, 31) });
  if (error) throw new Error(error.message);
  return (data ?? []).slice(0, 200);
}
async function book(handle: string, a: Record<string, unknown>) {
  const { data, error } = await db.rpc("book_slot", {
    p_handle: handle, p_service_id: a.service_id, p_starts_at: a.starts_at, p_client_name: a.client_name, p_client_phone: a.client_phone,
    p_channel: (a.channel as string) === "api" ? "api" : "agent", p_seats: Number(a.seats ?? 1),
  });
  if (error) throw new Error(error.message);
  return { ...data, slot_pass: `${SITE}/p/${data.booking_id}` };
}
async function getBooking(id: string) {
  const { data, error } = await db.rpc("get_pass", { p_id: id });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("booking_not_found");
  return { ...data, slot_pass: `${SITE}/p/${id}` };
}
async function reschedule(id: string, starts_at: string) {
  const { data, error } = await db.rpc("reschedule_booking", { p_id: id, p_new_start: starts_at });
  if (error) throw new Error(error.message);
  return { ...data, slot_pass: `${SITE}/p/${id}` };
}


// ---------- payments ----------
// Keys live only in the server's secrets. Nothing here trusts the browser about money.
const ZERO_DECIMAL = new Set(["jpy", "krw", "vnd", "clp", "xof", "xaf", "ugx", "rwf"]);
const minor = (amount: number, cur: string) => ZERO_DECIMAL.has(cur.toLowerCase()) ? Math.round(amount) : Math.round(amount * 100);
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
async function hmac(secret: string, msg: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg)));
}
const safeEq = (a: string, b: string) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const gateways = () => ({ stripe: !!env("STRIPE_SECRET_KEY"), razorpay: !!(env("RAZORPAY_KEY_ID") && env("RAZORPAY_KEY_SECRET")) });
const safeReturn = (u: unknown, fallback: string) => {
  try { const x = new URL(String(u)), site = new URL(SITE).host;
    return (x.protocol === "https:" && (x.host === site || x.host.endsWith(".netlify.app"))) || x.hostname === "localhost" ? x.toString() : fallback;
  } catch { return fallback; }
};

async function payStart(bookingId: string, returnUrl: unknown) {
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) throw new Error("booking_not_found");
  const { data: b } = await admin.from("bookings").select("id,provider_id,service_id,status,hold_expires_at,amount,deposit,prepaid,payment_status,client_name,starts_at,is_block").eq("id", bookingId).maybeSingle();
  if (!b || b.is_block) throw new Error("booking_not_found");
  const { data: p } = await admin.from("providers").select("id,handle,display_name,currency,pay_policy,deposit_pct,gateway,upi_id,payment_link").eq("id", b.provider_id).single();
  const { data: s } = await admin.from("services").select("name").eq("id", b.service_id).single();
  if (b.status === "held" && new Date(b.hold_expires_at).getTime() < Date.now()) throw new Error("hold_expired");
  if (!["held", "confirmed"].includes(b.status)) throw new Error("not_payable");
  const total = Number(b.amount), already = Number(b.prepaid);
  // Pay the deposit while the slot is held; after that, whatever is left.
  let due = b.status === "held" ? Number(b.deposit) || total : total - already;
  due = Math.round(Math.max(0, Math.min(due, total - already)) * 100) / 100;
  if (due <= 0) return { mode: "none", amount: 0 };
  const passUrl = `${SITE}/p/${b.id}`, back = safeReturn(returnUrl, passUrl);
  const cur = String(p.currency || "AED").toLowerCase();
  const what = `${s?.name ?? "Booking"} · ${p.display_name}`;
  const g = gateways();
  const gw = p.gateway === "stripe" && g.stripe ? "stripe" : p.gateway === "razorpay" && g.razorpay && cur === "inr" ? "razorpay" : p.gateway === "upi" && p.upi_id && cur === "inr" ? "upi" : p.payment_link ? "link" : (g.stripe ? "stripe" : "");
  if (!gw) return { mode: "none", amount: due };
  const { data: pay, error } = await admin.from("payments").insert({ booking_id: b.id, provider_id: p.id, amount: due, currency: cur.toUpperCase(), gateway: gw }).select("id").single();
  if (error) throw new Error(error.message);
  let url = "";
  if (gw === "stripe") {
    // Money goes to the business's own Stripe account when it's connected; Slot keeps its fee automatically.
    const { data: acct } = await admin.from("payment_accounts").select("account_ref").eq("provider_id", p.id).eq("gateway", "stripe").eq("status", "active").maybeSingle();
    const { data: bps } = await admin.rpc("platform_fee_bps");
    const f = new URLSearchParams({
      mode: "payment", "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": cur, "line_items[0][price_data][unit_amount]": String(minor(due, cur)),
      "line_items[0][price_data][product_data][name]": what.slice(0, 120),
      success_url: back + (back.includes("?") ? "&" : "?") + "paid=1", cancel_url: back,
      client_reference_id: pay.id, "metadata[payment_id]": pay.id, "metadata[booking_id]": b.id,
      "payment_intent_data[metadata][payment_id]": pay.id,
      expires_at: String(Math.floor(Date.now() / 1000) + 31 * 60),
    });
    if (acct?.account_ref) {
      f.set("payment_intent_data[transfer_data][destination]", acct.account_ref);
      const fee = Math.floor(minor(due, cur) * Number(bps || 0) / 10000);
      if (fee > 0) f.set("payment_intent_data[application_fee_amount]", String(fee));
    }
    const r = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}`, "Content-Type": "application/x-www-form-urlencoded" }, body: f });
    const j = await r.json(); if (!r.ok) throw new Error("stripe: " + (j?.error?.message ?? r.status));
    url = j.url; await admin.from("payments").update({ gateway_ref: j.id, checkout_url: url }).eq("id", pay.id);
  } else if (gw === "razorpay") {
    const r = await fetch("https://api.razorpay.com/v1/payment_links", { method: "POST",
      headers: { Authorization: "Basic " + btoa(`${env("RAZORPAY_KEY_ID")}:${env("RAZORPAY_KEY_SECRET")}`), "Content-Type": "application/json" },
      body: JSON.stringify({ amount: minor(due, cur), currency: "INR", description: what.slice(0, 200), reference_id: pay.id, callback_url: back, callback_method: "get",
        notes: { payment_id: pay.id, booking_id: b.id }, expire_by: Math.floor(Date.now() / 1000) + 20 * 60 }) });
    const j = await r.json(); if (!r.ok) throw new Error("razorpay: " + (j?.error?.description ?? r.status));
    url = j.short_url; await admin.from("payments").update({ gateway_ref: j.id, checkout_url: url }).eq("id", pay.id);
  } else if (gw === "upi") {
    url = `upi://pay?${new URLSearchParams({ pa: p.upi_id, pn: p.display_name.slice(0, 40), am: due.toFixed(2), cu: "INR", tn: `Slot ${what}`.slice(0, 50), tr: pay.id.replace(/-/g, "").slice(0, 30) })}`;
  } else url = p.payment_link;
  return { mode: gw, url, amount: due, currency: cur.toUpperCase(), payment_id: pay.id, verified: gw === "stripe" || gw === "razorpay" };
}

async function stripeWebhook(req: Request) {
  const raw = await req.text(), sig = req.headers.get("stripe-signature") ?? "";
  const secrets = [env("STRIPE_WEBHOOK_SECRET"), env("STRIPE_CONNECT_WEBHOOK_SECRET")].filter(Boolean);
  if (!secrets.length) return json({ error: "not_configured" }, 503);
  const parts = Object.fromEntries(sig.split(",").map((x) => x.split("=") as [string, string]));
  const t = Number(parts.t); if (!t || Math.abs(Date.now() / 1000 - t) > 300) return json({ error: "stale" }, 400);
  const v1s = sig.split(",").filter((x) => x.startsWith("v1=")).map((x) => x.slice(3));
  let ok = false;
  for (const secret of secrets) { const expect = await hmac(secret, `${t}.${raw}`); if (v1s.some((v) => safeEq(v, expect))) ok = true; }
  if (!ok) return json({ error: "bad_signature" }, 400);
  const ev = JSON.parse(raw);
  if (ev.type === "account.updated") { await setStripeStatus(ev.data.object.id, ev.data.object); return json({ ok: true }); }
  if (ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") {
    const o = ev.data.object; if (o.payment_status !== "paid") return json({ ok: true, waiting: true });
    const pid = o.metadata?.payment_id ?? o.client_reference_id;
    const { data, error } = await admin.rpc("mark_payment_paid", { p_payment_id: pid, p_ref: o.payment_intent ?? o.id });
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true, result: data });
  }
  return json({ ok: true, ignored: ev.type });
}
async function razorpayWebhook(req: Request) {
  const raw = await req.text(), sig = req.headers.get("x-razorpay-signature") ?? "", secret = env("RAZORPAY_WEBHOOK_SECRET");
  if (!secret) return json({ error: "not_configured" }, 503);
  if (!safeEq(sig, await hmac(secret, raw))) return json({ error: "bad_signature" }, 400);
  const ev = JSON.parse(raw);
  if (ev.event === "payment_link.paid") {
    const link = ev.payload?.payment_link?.entity, payment = ev.payload?.payment?.entity;
    const { data, error } = await admin.rpc("mark_payment_paid", { p_payment_id: link?.reference_id ?? link?.notes?.payment_id, p_ref: payment?.id ?? link?.id });
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true, result: data });
  }
  return json({ ok: true, ignored: ev.event });
}


// ---------- connect: each business links its own payment account ----------
async function userFrom(req: Request) {
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!tok) return null;
  const { data } = await admin.auth.getUser(tok);
  return data?.user ?? null;
}
async function setStripeStatus(acctId: string, a: any) {
  const status = a.charges_enabled ? "active" : "pending";
  const { data: row } = await admin.from("payment_accounts").update({ status, details: { charges_enabled: !!a.charges_enabled, payouts_enabled: !!a.payouts_enabled, due: (a.requirements?.currently_due ?? []).length } })
    .eq("gateway", "stripe").eq("account_ref", acctId).select("provider_id").maybeSingle();
  if (row && status === "active") await admin.from("providers").update({ gateway: "stripe" }).eq("id", row.provider_id);
  return status;
}
async function connectStripe(req: Request, body: any) {
  const u = await userFrom(req); if (!u) throw new Error("not_signed_in");
  const { data: p } = await admin.from("providers").select("id,country,display_name,handle").eq("id", u.id).maybeSingle();
  if (!p) throw new Error("provider_not_found");
  const { data: acc } = await admin.from("payment_accounts").select("account_ref,status").eq("provider_id", p.id).eq("gateway", "stripe").maybeSingle();
  if (!env("STRIPE_SECRET_KEY")) {
    await admin.from("payment_accounts").upsert({ provider_id: p.id, gateway: "stripe", status: "requested", details: { waiting_for: "slot_platform" } }, { onConflict: "provider_id,gateway" });
    return { mode: "queued" };
  }
  const H = { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}`, "Content-Type": "application/x-www-form-urlencoded" };
  let acct = acc?.account_ref;
  if (!acct) {
    const r = await fetch("https://api.stripe.com/v1/accounts", { method: "POST", headers: H, body: new URLSearchParams({
      type: "express", country: p.country || "AE", email: u.email ?? "", "business_profile[name]": p.display_name ?? "", "business_profile[url]": `${SITE}/${p.handle}`,
      "capabilities[card_payments][requested]": "true", "capabilities[transfers][requested]": "true", "metadata[slot_provider]": p.id }) });
    const j = await r.json(); if (!r.ok) throw new Error("stripe: " + (j?.error?.message ?? r.status));
    acct = j.id;
    await admin.from("payment_accounts").upsert({ provider_id: p.id, gateway: "stripe", status: "pending", account_ref: acct }, { onConflict: "provider_id,gateway" });
  }
  const back = safeReturn(body?.return_url, `${SITE}/app`);
  const r2 = await fetch("https://api.stripe.com/v1/account_links", { method: "POST", headers: H, body: new URLSearchParams({
    account: acct!, type: "account_onboarding", refresh_url: back, return_url: back + (back.includes("?") ? "&" : "?") + "connected=stripe" }) });
  const l = await r2.json(); if (!r2.ok) throw new Error("stripe: " + (l?.error?.message ?? r2.status));
  return { mode: "redirect", url: l.url };
}
async function refreshStripe(req: Request) {
  const u = await userFrom(req); if (!u) throw new Error("not_signed_in");
  const { data: acc } = await admin.from("payment_accounts").select("account_ref,status").eq("provider_id", u.id).eq("gateway", "stripe").maybeSingle();
  if (!acc?.account_ref || !env("STRIPE_SECRET_KEY")) return { status: acc?.status ?? "none" };
  const r = await fetch(`https://api.stripe.com/v1/accounts/${acc.account_ref}`, { headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}` } });
  const a = await r.json(); if (!r.ok) throw new Error("stripe: " + (a?.error?.message ?? r.status));
  return { status: await setStripeStatus(acc.account_ref, a) };
}

// ---------- MCP ----------
const TOOLS = [
  { name: "get_provider", description: "Look up a service provider on Slot by their booking handle (the part after the slash in their booking link). Returns their profile and the services they sell, with prices, durations, group sizes and packages.",
    inputSchema: { type: "object", properties: { handle: { type: "string", description: "Booking handle, e.g. 'dr-ananya'" } }, required: ["handle"] } },
  { name: "find_open_slots", description: "List bookable times for a provider. Times are ISO 8601 with offset. Includes seats left for group classes and the current price (last-minute discounts applied).",
    inputSchema: { type: "object", properties: {
      handle: { type: "string" }, service_id: { type: "string", description: "Optional: only this service" },
      from: { type: "string", description: "Optional start date YYYY-MM-DD in the provider's time zone" }, days: { type: "integer", minimum: 1, maximum: 31, default: 7 } }, required: ["handle"] } },
  { name: "book_slot", description: "Book a time for a person. Only call this after the person has confirmed the provider, service, time and the name and WhatsApp number to book under. Returns a Slot Pass link to share with them.",
    inputSchema: { type: "object", properties: {
      handle: { type: "string" }, service_id: { type: "string" }, starts_at: { type: "string", description: "Exact starts_at from find_open_slots" },
      client_name: { type: "string" }, client_phone: { type: "string", description: "WhatsApp number with country code" }, seats: { type: "integer", minimum: 1, maximum: 10, default: 1 } },
      required: ["handle", "service_id", "starts_at", "client_name", "client_phone"] } },
  { name: "get_booking", description: "Get the status of a booking (its Slot Pass) by booking id.",
    inputSchema: { type: "object", properties: { booking_id: { type: "string" } }, required: ["booking_id"] } },
  { name: "reschedule_booking", description: "Move an existing booking to another open time, if the provider's reschedule window allows it. Confirm the new time with the person first.",
    inputSchema: { type: "object", properties: { booking_id: { type: "string" }, starts_at: { type: "string" } }, required: ["booking_id", "starts_at"] } },
];
async function callTool(name: string, a: Record<string, any>) {
  switch (name) {
    case "get_provider": return await getProvider(a.handle);
    case "find_open_slots": return await findSlots(a.handle, a.service_id, a.from, a.days);
    case "book_slot": return await book(a.handle, a);
    case "get_booking": return await getBooking(a.booking_id);
    case "reschedule_booking": return await reschedule(a.booking_id, a.starts_at);
    default: throw new Error(`unknown_tool: ${name}`);
  }
}
async function mcp(msg: any) {
  const { id, method, params } = msg ?? {};
  if (id === undefined || id === null) return null; // notification
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id, result });
  switch (method) {
    case "initialize":
      return ok({ protocolVersion: params?.protocolVersion ?? "2025-06-18", capabilities: { tools: {} },
        serverInfo: { name: "slot", version: "1.0.0" },
        instructions: "Slot lets you find and book time with independent providers (clinics, tutors, coaches, salons, studios). Use get_provider, then find_open_slots, confirm details with the person, then book_slot and share the Slot Pass link." });
    case "ping": return ok({});
    case "tools/list": return ok({ tools: TOOLS });
    case "tools/call":
      try {
        const result = await callTool(params?.name, params?.arguments ?? {});
        return ok({ content: [{ type: "text", text: JSON.stringify(result, null, 2) }], structuredContent: Array.isArray(result) ? { items: result } : result });
      } catch (e) {
        return ok({ content: [{ type: "text", text: `Error: ${(e as Error).message}` }], isError: true });
      }
    default: return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const url = new URL(req.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const i = parts.indexOf("slot-api");
  const path = i >= 0 ? parts.slice(i + 1) : parts;
  try {
    if (req.method === "POST" && path.length === 0) {
      const body = await req.json();
      if (Array.isArray(body)) { const out = (await Promise.all(body.map(mcp))).filter(Boolean); return out.length ? json(out) : new Response(null, { status: 202, headers: CORS }); }
      const out = await mcp(body);
      return out ? json(out) : new Response(null, { status: 202, headers: CORS });
    }
    if (req.method === "GET" && path.length === 0)
      return json({ name: "Slot API", mcp: "POST this URL with JSON-RPC (Model Context Protocol)", rest: ["GET /providers/:handle", "GET /providers/:handle/slots", "POST /providers/:handle/bookings", "GET /bookings/:id"], docs: `${SITE}/developers` });
    if (path[0] === "providers" && path[1]) {
      const h = path[1];
      if (req.method === "GET" && path.length === 2) return json(await getProvider(h));
      if (req.method === "GET" && path[2] === "slots") return json(await findSlots(h, url.searchParams.get("service_id") ?? undefined, url.searchParams.get("from") ?? undefined, Number(url.searchParams.get("days") ?? 7)));
      if (req.method === "POST" && path[2] === "bookings") return json(await book(h, { ...(await req.json()), channel: "api" }), 201);
    }
    if (path[0] === "bookings" && path[1] && req.method === "GET") return json(await getBooking(path[1]));
    if (path[0] === "connect" && path[1] === "stripe" && req.method === "POST") {
      if (path[2] === "refresh") return json(await refreshStripe(req));
      return json(await connectStripe(req, await req.json().catch(() => ({}))));
    }
    if (path[0] === "pay") {
      if (req.method === "GET" && path[1] === "config") return json(gateways());
      if (req.method === "POST" && path[1] === "start") { const b = await req.json(); return json(await payStart(String(b.booking_id ?? ""), b.return_url)); }
      if (req.method === "POST" && path[1] === "webhook" && path[2] === "stripe") return await stripeWebhook(req);
      if (req.method === "POST" && path[1] === "webhook" && path[2] === "razorpay") return await razorpayWebhook(req);
    }
    return json({ error: "not_found" }, 404);
  } catch (e) {
    const m = (e as Error).message;
    return json({ error: m }, /not_found/.test(m) ? 404 : /not_signed_in/.test(m) ? 401 : 400);
  }
});
