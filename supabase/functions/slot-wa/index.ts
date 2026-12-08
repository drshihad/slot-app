// ---------- Slot WhatsApp receptionist server ----------
//  GET  /slot-wa                 Meta webhook verification (hub.verify_token)
//  POST /slot-wa                 Meta WhatsApp Cloud API messages (signed with META_APP_SECRET)
//  POST /slot-wa/flow            WhatsApp Flow data endpoint: the booking form inside WhatsApp (encrypted by Meta)
//  GET  /slot-wa/flow-key        Slot's public key for the booking form (public by design)
//  POST /slot-wa/simulate        {handle, text, sid}  — the owner's test chat; never books anything
//  POST /slot-wa/simulate-flow   {handle, req, lang}  — the test chat's booking form; never books anything
//  POST /slot-wa/connect         {code, waba_id, phone_number_id, mode}  — finish Meta Embedded Signup for the signed-in owner
//  POST /slot-wa/provision       — (re)create the in-WhatsApp booking form on the owner's number
//  POST /slot-wa/disconnect      — stop using the owner's WhatsApp number
// Secrets (add when the Meta app is approved): META_APP_ID, META_APP_SECRET; optional WHATSAPP_TOKEN for Slot's own shared number
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { slotBrain, slotFlow, SLOT_FLOW } from "./brain.js";
const SITE = Deno.env.get("SLOT_SITE_URL") ?? "https://slot-app-iscl.netlify.app";
const SELF = `${Deno.env.get("SUPABASE_URL")}/functions/v1/slot-wa`;
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const pad = (n: number) => String(n).padStart(2, "0");
const LOC: Record<string, string> = { en: "en", ar: "ar-AE-u-nu-latn", hi: "hi-IN", ml: "ml-IN" };
const digits = (s: string) => String(s ?? "").replace(/\D/g, "");
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function hmacHex(secret: string, body: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(body)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- Context: what the assistant can see and do for one business and one customer ----------
async function contextFor(p: any, who: { name?: string; phone?: string }, dryRun: boolean, flow = false) {
  const { data: services } = await admin.from("services").select("id,name,price,duration_min").eq("provider_id", p.id).eq("active", true).order("sort");
  const tz = p.timezone, fmt = (o: Intl.DateTimeFormatOptions, l = "en") => new Intl.DateTimeFormat(LOC[l] ?? "en", { timeZone: tz, ...o });
  const parts = (d: Date) => Object.fromEntries(fmt({ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
  const keyOf = (d: Date) => { const x = parts(d); return `${x.year}-${x.month}-${x.day}`; };
  const today = keyOf(new Date());
  const addDays = (k: string, n: number) => { const [y, m, d] = k.split("-").map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; };
  const cache: Record<string, any[]> = {};
  const phone = digits(who.phone ?? ""), phones = [phone, "+" + phone];
  const passUrl = (id: string) => `${SITE}/p/${id}`;
  const svcName = (id: string) => (services ?? []).find((s: any) => s.id === id)?.name ?? "";
  // The customer's personal key: every link opens their own page on the business's booking site, already signed in.
  const token = !dryRun && phone.length >= 8 ? ((await admin.rpc("home_link_for", { p_provider: p.id, p_phone: phone })).data as string | null) : null;
  const bookUrl = (o: Record<string, string> = {}) => { const q = new URLSearchParams(Object.entries({ ...(token ? { k: token } : {}), ...o }).filter(([, v]) => v)); const qs = q.toString(); return `${SITE}/${p.handle}${qs ? "?" + qs : ""}`; };
  const mine = async () => {
    if (dryRun || phone.length < 8) return null;
    const { data } = await admin.from("bookings").select("id,service_id,starts_at,status").eq("provider_id", p.id).in("client_phone", phones)
      .in("status", ["held", "confirmed"]).eq("is_block", false).gt("starts_at", new Date().toISOString()).order("starts_at").limit(1);
    const b = data?.[0]; return b ? { id: b.id, service_id: b.service_id, service_name: svcName(b.service_id), starts_at: b.starts_at, day: keyOf(new Date(b.starts_at)) } : null;
  };
  return {
    biz: p.display_name, link: `${SITE}/${p.handle}?ref=wa`, loc: p.location, map: p.maps_url, name: who.name, flow,
    home: token ? `${SITE}/m/${token}` : bookUrl(), bookUrl, passUrl: passUrl,
    usual: async () => {
      if (dryRun || phone.length < 8) return null;
      const { data } = await admin.from("bookings").select("service_id,starts_at").eq("provider_id", p.id).in("client_phone", phones).in("status", ["confirmed", "completed"])
        .eq("is_block", false).lt("starts_at", new Date().toISOString()).order("starts_at", { ascending: false }).limit(10);
      if (!data?.length) return null;
      const n: Record<string, number> = {}; data.forEach((b: any) => { n[b.service_id] = (n[b.service_id] ?? 0) + 1; });
      const top = Object.keys(n).sort((a, z) => n[z] - n[a])[0], last = data.find((b: any) => b.service_id === top)!;
      return { service_id: top, starts_at: last.starts_at, day: keyOf(new Date(last.starts_at)) };
    },
    services: services ?? [], today, addDays,
    weekdayOf: (k: string) => new Date(k + "T12:00:00Z").getUTCDay(),
    dayName: (k: string, l: string) => new Intl.DateTimeFormat(LOC[l] ?? "en", { timeZone: "UTC", weekday: "long", day: "numeric", month: "short" }).format(new Date(k + "T12:00:00Z")),
    hour: (iso: string) => Number(parts(new Date(iso)).hour),
    time: (iso: string) => fmt({ hour: "numeric", minute: "2-digit" }).format(new Date(iso)),
    money: (n: number) => { try { return new Intl.NumberFormat("en", { style: "currency", currency: p.currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n); } catch { return `${p.currency} ${n}`; } },
    slotsFor: async (k: string) => {
      if (!cache[k]) { const { data } = await admin.rpc("get_open_slots", { p_handle: p.handle, p_service_id: null, p_from: k, p_days: 1 });
        cache[k] = (data ?? []).filter((s: any) => new Date(s.starts_at).getTime() > Date.now() + 15 * 60e3 && keyOf(new Date(s.starts_at)) === k); }
      return cache[k];
    },
    openDays: async (svc: string | null) => {
      const { data } = await admin.rpc("get_open_slots", { p_handle: p.handle, p_service_id: svc, p_from: today, p_days: 31 });
      return [...new Set((data ?? []).filter((s: any) => new Date(s.starts_at).getTime() > Date.now() + 15 * 60e3).map((s: any) => keyOf(new Date(s.starts_at))))];
    },
    book: async (s: any) => {
      const prepay = p.pay_policy !== "venue" && Number(s.price) > 0;
      if (dryRun) return { id: "test", pass: `${SITE}/p/(test-booking)`, held: prepay, deposit: p.pay_policy === "full" ? Number(s.price) : Math.round(Number(s.price) * p.deposit_pct) / 100 };
      const { data, error } = await admin.rpc("hold_slot", { p_handle: p.handle, p_service_id: s.service_id, p_starts_at: s.starts_at, p_client_name: s.name || who.name || "WhatsApp guest",
        p_client_phone: phone || who.phone, p_channel: "whatsapp", p_seats: 1, p_hold_minutes: 15, p_confirm: !prepay });
      if (error) throw new Error(error.message);
      const { data: b } = await admin.from("bookings").select("deposit").eq("id", data.booking_id).single();
      return { id: data.booking_id, pass: passUrl(data.booking_id), held: prepay, deposit: Number(b?.deposit ?? 0) };
    },
    upcoming: mine,
    move: async (id: string, s: any) => {
      if (dryRun) return { pass: passUrl("(test-booking)") };
      const { data: b } = await admin.from("bookings").select("id").eq("id", id).eq("provider_id", p.id).in("client_phone", phones).maybeSingle();
      if (!b) throw new Error("not_yours");
      const { error } = await admin.rpc("reschedule_booking", { p_id: id, p_new_start: s.starts_at }); if (error) throw new Error(error.message);
      return { pass: passUrl(id) };
    },
    cancel: async (id: string) => {
      if (dryRun) return;
      const { data: b } = await admin.from("bookings").select("starts_at").eq("id", id).eq("provider_id", p.id).in("client_phone", phones).in("status", ["held", "confirmed"]).maybeSingle();
      if (!b || Date.now() > new Date(b.starts_at).getTime() - Number(p.cutoff_hours ?? 0) * 3600e3) throw new Error("past_cutoff");
      const { error } = await admin.from("bookings").update({ status: "cancelled" }).eq("id", id); if (error) throw new Error(error.message);
    },
    bookingInfo: async (id: string) => {
      if (dryRun || !/^[0-9a-f-]{36}$/i.test(id)) return null;
      const { data: b } = await admin.from("bookings").select("id,service_id,starts_at,status,deposit").eq("id", id).eq("provider_id", p.id).maybeSingle();
      return b ? { service_name: svcName(b.service_id), starts_at: b.starts_at, day: keyOf(new Date(b.starts_at)), held: b.status === "held", deposit: Number(b.deposit ?? 0), pass: passUrl(b.id) } : null;
    },
    optIn: async (name: string) => { if (!dryRun && phone.length >= 8) await admin.rpc("join_list", { p_handle: p.handle, p_name: name || who.name || "", p_phone: phone, p_source: "whatsapp" }); },
  };
}

async function converse(p: any, key: string, who: { name?: string; phone?: string }, text: string, dryRun: boolean, flow: boolean) {
  const { data: sess } = await admin.from("wa_sessions").select("state").eq("key", key).maybeSingle();
  // "Talk to us": a person from the business is handling this chat, so the assistant stays quiet (taps still work).
  if (!dryRun && Number(sess?.state?.human) > Date.now() && !text.startsWith("@")) return null;
  const ctx = await contextFor(p, who, dryRun, flow);
  // deno-lint-ignore no-explicit-any
  const out = await (slotBrain as any)(ctx, text, sess?.state ?? null);
  await admin.from("wa_sessions").upsert({ key, provider_id: p.id, state: out.state, updated_at: new Date().toISOString() });
  return { ...out, booked: !!out.state?.last && out.state.last !== sess?.state?.last } as { text: string; ui: any; state: any; booked: boolean };
}

// ---------- Meta Graph API ----------
const GRAPH = "https://graph.facebook.com/v21.0";
async function graph(path: string, token: string, init: RequestInit = {}) {
  const r = await fetch(`${GRAPH}/${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...(init.headers ?? {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error?.error_user_msg ?? j?.error?.message ?? `meta_${r.status}`);
  return j;
}
async function tokenFor(phoneId: string) {
  const { data: own } = await admin.rpc("wa_token", { p_phone_id: phoneId });
  return (own as string | null) ?? Deno.env.get("WHATSAPP_TOKEN") ?? null;
}
async function ownerOf(req: Request) {
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data } = await admin.auth.getUser(jwt); return data?.user ?? null;
}

// ---------- Encryption for the in-WhatsApp booking form ----------
// Meta encrypts every form request with Slot's public key; we answer with the same AES key and a flipped IV.
let KEY: { priv: CryptoKey; pubPem: string } | null = null;
const pem = (label: string, der: ArrayBuffer) => `-----BEGIN ${label}-----\n${b64(new Uint8Array(der)).match(/.{1,64}/g)!.join("\n")}\n-----END ${label}-----\n`;
async function flowKey() {
  if (KEY) return KEY;
  let { data: stored } = await admin.rpc("wa_flow_key");
  if (!stored) { // first use: make Slot's key pair here, on the server
    const kp = await crypto.subtle.generateKey({ name: "RSA-OAEP", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["encrypt", "decrypt"]);
    await admin.rpc("wa_flow_key_set", { p_value: pem("PRIVATE KEY", await crypto.subtle.exportKey("pkcs8", kp.privateKey)) });
    ({ data: stored } = await admin.rpc("wa_flow_key"));
  }
  const der = unb64(String(stored).replace(/-----[^-]+-----|\s/g, ""));
  const priv = await crypto.subtle.importKey("pkcs8", der, { name: "RSA-OAEP", hash: "SHA-256" }, true, ["decrypt"]);
  const jwk = await crypto.subtle.exportKey("jwk", priv);
  const pub = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RSA-OAEP-256", ext: true }, { name: "RSA-OAEP", hash: "SHA-256" }, true, ["encrypt"]);
  KEY = { priv, pubPem: pem("PUBLIC KEY", await crypto.subtle.exportKey("spki", pub)) };
  return KEY;
}
async function flowToken(providerId: string, phone: string) { return `${providerId}.${phone}.${(await hmacHex(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, `flow:${providerId}:${phone}`)).slice(0, 20)}`; }
async function readFlowToken(t: string) {
  const [pid, phone, sig] = String(t ?? "").split(".");
  if (!pid || !phone || !sig) return null;
  return (await flowToken(pid, phone)) === t ? { pid, phone } : null;
}
async function flowEndpoint(req: Request) {
  const raw = await req.text(), secret = Deno.env.get("META_APP_SECRET");
  if (secret) { const sig = (req.headers.get("x-hub-signature-256") ?? "").replace(/^sha256=/, ""); if (sig !== await hmacHex(secret, raw)) return new Response("bad signature", { status: 432 }); }
  const body = JSON.parse(raw), { priv } = await flowKey();
  let aesRaw: ArrayBuffer, iv: Uint8Array, msg: any;
  try {
    aesRaw = await crypto.subtle.decrypt({ name: "RSA-OAEP" }, priv, unb64(body.encrypted_aes_key));
    iv = unb64(body.initial_vector);
    const aes = await crypto.subtle.importKey("raw", aesRaw, "AES-GCM", false, ["decrypt"]);
    msg = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, aes, unb64(body.encrypted_flow_data))));
  } catch { return new Response("decryption failed", { status: 421 }); } // Meta then refreshes our public key
  const reply = async (out: unknown) => {
    const aes = await crypto.subtle.importKey("raw", aesRaw, "AES-GCM", false, ["encrypt"]);
    const flipped = iv.map((b) => ~b & 0xff);
    return new Response(b64(new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: flipped }, aes, enc.encode(JSON.stringify(out))))), { headers: { "Content-Type": "text/plain" } });
  };
  if (msg.action === "ping") return reply({ data: { status: "active" } });
  if (msg.data?.error) return reply({ data: { acknowledged: true } });
  const who = await readFlowToken(msg.flow_token);
  if (!who) return new Response("invalid flow token", { status: 427 });
  const { data: p } = await admin.from("providers").select("*").eq("id", who.pid).maybeSingle();
  if (!p) return new Response("invalid flow token", { status: 427 });
  const { data: sess } = await admin.from("wa_sessions").select("state").eq("key", `wa:${who.phone}`).maybeSingle();
  const ctx = await contextFor(p, { phone: who.phone, name: sess?.state?.name }, false, true);
  // deno-lint-ignore no-explicit-any
  return reply(await (slotFlow as any)(ctx, { action: msg.action, screen: msg.screen, data: msg.data, lang: sess?.state?.lang ?? "en" }));
}

// Create the booking form in the business's own WhatsApp account and point it at Slot.
async function provisionFlow(providerId: string, wabaId: string, phoneId: string, token: string) {
  try {
    const { pubPem } = await flowKey();
    const fd = new FormData(); fd.append("business_public_key", pubPem);
    await graph(`${phoneId}/whatsapp_business_encryption`, token, { method: "POST", body: fd });
    const made = await graph(`${wabaId}/flows`, token, { method: "POST", body: JSON.stringify({ name: `Slot booking ${new Date().toISOString().slice(0, 10)}`,
      categories: ["APPOINTMENT_BOOKING"], flow_json: JSON.stringify(SLOT_FLOW), endpoint_uri: `${SELF}/flow`, publish: true }) });
    const errs = (made.validation_errors ?? []).map((e: any) => e.message).join("; ");
    await admin.from("whatsapp_accounts").update({ flow_id: made.id, flow_status: errs ? "draft" : "published", flow_error: errs || null }).eq("provider_id", providerId);
    return { ok: !errs, flow_id: made.id, error: errs || null };
  } catch (e) {
    await admin.from("whatsapp_accounts").update({ flow_status: "error", flow_error: (e as Error).message.slice(0, 300) }).eq("provider_id", providerId);
    return { ok: false, error: (e as Error).message };
  }
}

async function connect(req: Request) {
  const user = await ownerOf(req); if (!user) return json({ error: "sign_in_required" }, 401);
  const appId = Deno.env.get("META_APP_ID"), secret = Deno.env.get("META_APP_SECRET");
  if (!appId || !secret) return json({ error: "meta_not_configured" }, 503);
  const b = await req.json(), mode = b.mode === "cloud" ? "cloud" : "coexist";
  const phoneId = String(b.phone_number_id ?? ""), wabaId = String(b.waba_id ?? "");
  if (!/^\d{5,25}$/.test(phoneId) || !/^\d{5,25}$/.test(wabaId) || !b.code) return json({ error: "missing_signup_data" }, 400);
  const fail = async (msg: string) => { await admin.from("whatsapp_accounts").upsert({ provider_id: user.id, mode, status: "error", error: msg.slice(0, 300) }); return json({ error: msg }, 400); };
  try {
    // 1. Exchange the one-time code for a business token (server to server).
    const t = await fetch(`${GRAPH}/oauth/access_token?client_id=${appId}&client_secret=${secret}&code=${encodeURIComponent(b.code)}`).then((r) => r.json());
    if (!t.access_token) return fail(t?.error?.message ?? "token_exchange_failed");
    const token = t.access_token as string;
    // 2. Receive this WhatsApp account's messages.
    await graph(`${wabaId}/subscribed_apps`, token, { method: "POST" });
    // 3. A brand-new number must be registered for Cloud API; a WhatsApp Business app number (coexistence) already is.
    let pin: string | null = null;
    if (mode === "cloud") { pin = String(Math.floor(100000 + Math.random() * 900000));
      await graph(`${phoneId}/register`, token, { method: "POST", body: JSON.stringify({ messaging_product: "whatsapp", pin }) }); }
    const info = await graph(`${phoneId}?fields=display_phone_number,verified_name,quality_rating`, token);
    await admin.rpc("wa_store_token", { p_provider: user.id, p_phone_id: phoneId, p_waba: wabaId, p_token: token, p_pin: pin });
    await admin.from("providers").update({ wa_phone_id: phoneId }).eq("id", user.id);
    const row = { provider_id: user.id, mode, status: "active", waba_id: wabaId, phone_number_id: phoneId, display_phone: info.display_phone_number ?? null,
      verified_name: info.verified_name ?? null, quality: info.quality_rating ?? null, error: null, connected_at: new Date().toISOString() };
    await admin.from("whatsapp_accounts").upsert(row);
    // 4. The booking form that opens inside WhatsApp. If Meta refuses it, customers still book with buttons and lists.
    const flow = await provisionFlow(user.id, wabaId, phoneId, token);
    return json({ ok: true, account: row, flow });
  } catch (e) { return fail((e as Error).message); }
}
async function provision(req: Request) {
  const user = await ownerOf(req); if (!user) return json({ error: "sign_in_required" }, 401);
  const { data: a } = await admin.from("whatsapp_accounts").select("*").eq("provider_id", user.id).maybeSingle();
  if (!a || a.status !== "active") return json({ error: "whatsapp_not_connected" }, 400);
  const token = await tokenFor(a.phone_number_id); if (!token) return json({ error: "whatsapp_not_connected" }, 400);
  return json(await provisionFlow(user.id, a.waba_id, a.phone_number_id, token));
}
async function disconnect(req: Request) {
  const user = await ownerOf(req); if (!user) return json({ error: "sign_in_required" }, 401);
  await admin.from("providers").update({ wa_phone_id: null }).eq("id", user.id);
  await admin.from("whatsapp_accounts").update({ status: "disconnected", phone_number_id: null }).eq("provider_id", user.id);
  return json({ ok: true });
}

// ---------- Sending: turn the assistant's reply into a real WhatsApp message ----------
function toMeta(out: { text: string; ui: any }, flow: { id?: string; token?: string }) {
  const u = out.ui;
  if (!u) return { type: "text", text: { body: out.text.slice(0, 4000), preview_url: true } };
  const body = { text: u.body }, footer = u.footer ? { footer: { text: u.footer } } : {};
  if (u.type === "buttons") return { type: "interactive", interactive: { type: "button", body, ...footer, action: { buttons: u.buttons.map((b: any) => ({ type: "reply", reply: { id: b.id, title: b.title } })) } } };
  if (u.type === "list") return { type: "interactive", interactive: { type: "list", body, action: { button: u.button, sections: u.sections } } };
  if (u.type === "cta") return { type: "interactive", interactive: { type: "cta_url", body, ...footer, action: { name: "cta_url", parameters: { display_text: u.button, url: u.url } } } };
  if (u.type === "flow" && flow.id) return { type: "interactive", interactive: { type: "flow", body, action: { name: "flow", parameters: {
    flow_message_version: "3", flow_id: flow.id, flow_token: flow.token, flow_cta: u.button, flow_action: "data_exchange" } } } };
  return { type: "text", text: { body: out.text.slice(0, 4000), preview_url: true } };
}
async function send(phoneId: string, to: string, msg: unknown, token: string) {
  const r = await fetch(`${GRAPH}/${phoneId}/messages`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, ...(msg as object) }) });
  return r.ok;
}
async function reply(phoneId: string, to: string, out: { text: string; ui: any }, flow: { id?: string; token?: string }) {
  const token = await tokenFor(phoneId); if (!token) return false;
  if (await send(phoneId, to, toMeta(out, flow), token)) return true;
  return send(phoneId, to, { type: "text", text: { body: out.text.slice(0, 4000), preview_url: true } }, token); // buttons refused: plain text still works
}
// Blue ticks + "typing…" while the assistant thinks.
async function seen(phoneId: string, id: string) {
  const token = await tokenFor(phoneId); if (!token || !id) return;
  await fetch(`${GRAPH}/${phoneId}/messages`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", status: "read", message_id: id, typing_indicator: { type: "text" } }) }).catch(() => null);
}
// What the customer sent, as the assistant reads it: typed text, or the id of a button / list row / finished form.
function inputOf(m: any): string | null {
  if (m.type === "text") return m.text?.body ?? "";
  if (m.type === "interactive") {
    const i = m.interactive ?? {};
    if (i.button_reply) return i.button_reply.id;
    if (i.list_reply) return i.list_reply.id;
    if (i.nfm_reply) { try { const r = JSON.parse(i.nfm_reply.response_json ?? "{}"); return r.booking_id ? `@done:${r.booking_id}` : "@menu"; } catch { return "@menu"; } }
  }
  if (m.type === "button") return m.button?.payload?.startsWith?.("@") ? m.button.payload : m.button?.text ?? "";
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const url = new URL(req.url), path = url.pathname.split("/").filter(Boolean), sub = path[path.indexOf("slot-wa") + 1] ?? "";
  try {
    if (req.method === "GET" && sub === "flow-key") return new Response((await flowKey()).pubPem, { headers: { ...CORS, "Content-Type": "text/plain" } });
    if (req.method === "GET") {
      const { data: cfg } = await admin.rpc("wa_config");
      if (url.searchParams.get("hub.mode") === "subscribe" && url.searchParams.get("hub.verify_token") === cfg?.wa_verify_token)
        return new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 });
      return json({ name: "Slot WhatsApp receptionist", ready: !!Deno.env.get("WHATSAPP_TOKEN"), connect: !!(Deno.env.get("META_APP_ID") && Deno.env.get("META_APP_SECRET")), flows: true });
    }
    if (sub === "flow") return await flowEndpoint(req);
    if (sub === "connect") return await connect(req);
    if (sub === "provision") return await provision(req);
    if (sub === "disconnect") return await disconnect(req);
    if (sub === "simulate" || sub === "simulate-flow") {
      const b = await req.json();
      const { data: p } = await admin.from("providers").select("*").eq("handle", String(b.handle ?? "").toLowerCase()).maybeSingle();
      if (!p) return json({ error: "provider_not_found" }, 404);
      if (sub === "simulate-flow") { const ctx = await contextFor(p, { name: "Test", phone: "000" }, true, true);
        // deno-lint-ignore no-explicit-any
        return json(await (slotFlow as any)(ctx, { ...(b.req ?? {}), lang: b.lang })); }
      const sid = String(b.sid ?? "").replace(/[^\w-]/g, "").slice(0, 40) || "x";
      const out = await converse(p, `sim:${p.id}:${sid}`, { name: "Test", phone: "000" }, String(b.text ?? ""), true, true);
      return json({ reply: out?.text ?? "", ui: out?.ui ?? null, lang: out?.state?.lang ?? "en" });
    }
    // Real WhatsApp traffic from Meta: check the signature first.
    const raw = await req.text(), secret = Deno.env.get("META_APP_SECRET");
    if (!secret) return json({ error: "not_configured" }, 503);
    const sig = (req.headers.get("x-hub-signature-256") ?? "").replace(/^sha256=/, "");
    if (sig !== await hmacHex(secret, raw)) return json({ error: "bad_signature" }, 401);
    const body = JSON.parse(raw);
    for (const entry of body.entry ?? []) for (const ch of entry.changes ?? []) {
      const val = ch.value ?? {}, phoneId = val.metadata?.phone_number_id;
      // Coexistence: the owner typed a reply in the WhatsApp Business app, so the assistant steps back from that chat for 12 hours.
      for (const e of val.message_echoes ?? []) {
        if (!e.to) continue;
        await admin.from("wa_sessions").upsert({ key: `hold:${phoneId}:${e.to}`, state: { until: Date.now() + 12 * 3600e3 }, updated_at: new Date().toISOString() });
      }
      // Delivery receipts for messages Slot sent (confirmations, reminders): flags numbers that aren't on WhatsApp.
      for (const st of val.statuses ?? []) if (st.id && st.status) await admin.rpc("wa_status", { p_id: st.id, p_status: st.status, p_code: st.errors?.[0]?.code ?? null });
      for (const m of val.messages ?? []) {
        const { data: hold } = await admin.from("wa_sessions").select("state").eq("key", `hold:${phoneId}:${m.from}`).maybeSingle();
        if (hold && Number(hold.state?.until) > Date.now()) continue;
        const input = inputOf(m); if (input === null) continue;
        const name = (val.contacts ?? []).find((c: any) => c.wa_id === m.from)?.profile?.name;
        let { data: p } = await admin.from("providers").select("*").eq("wa_phone_id", phoneId).maybeSingle();
        if (!p) { // shared Slot number: the first message carries the business handle (from the wa.me link)
          const h = (input.match(/(?:slot[^\s]*\/|#)([a-z0-9-]{3,30})/i) ?? [])[1];
          const { data: s } = await admin.from("wa_sessions").select("provider_id").eq("key", `wa:${m.from}`).maybeSingle();
          ({ data: p } = h ? await admin.from("providers").select("*").eq("handle", h.toLowerCase()).maybeSingle() : s?.provider_id ? await admin.from("providers").select("*").eq("id", s.provider_id).maybeSingle() : { data: null });
        }
        if (!p || p.wa_assistant === false) continue;
        await seen(phoneId, m.id);
        const { data: acct } = await admin.from("whatsapp_accounts").select("flow_id,flow_status").eq("provider_id", p.id).maybeSingle();
        const flowId = acct?.flow_status === "published" && p.wa_phone_id === phoneId && p.channels?.wa_form === true ? acct.flow_id : null;
        const out = await converse(p, `wa:${m.from}`, { name, phone: m.from }, input, false, !!flowId);
        if (!out) continue;
        if (out.booked) await admin.rpc("track", { p_handle: p.handle, p_session: `wa${String(m.from).slice(-8)}${Date.now().toString(36)}`, p_channel: "whatsapp-chat", p_event: "book", p_ms: null });
        if (name) await admin.from("wa_sessions").update({ state: { ...out.state, name } }).eq("key", `wa:${m.from}`);
        await reply(phoneId, m.from, out, { id: flowId ?? undefined, token: flowId ? await flowToken(p.id, digits(m.from)) : undefined });
      }
    }
    return json({ ok: true });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
});
