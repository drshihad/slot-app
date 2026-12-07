// ---------- Slot WhatsApp receptionist server ----------
//  GET  /slot-wa                 Meta webhook verification (hub.verify_token)
//  POST /slot-wa                 Meta WhatsApp Cloud API messages (signed with META_APP_SECRET)
//  POST /slot-wa/simulate        {handle, text, sid}  — the owner's test chat; never books anything
//  POST /slot-wa/connect         {code, waba_id, phone_number_id, mode}  — finish Meta Embedded Signup for the signed-in owner
//  POST /slot-wa/disconnect      — stop using the owner's WhatsApp number
// Secrets (add when the Meta app is approved): META_APP_ID, META_APP_SECRET; optional WHATSAPP_TOKEN for Slot's own shared number
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { slotBrain } from "./brain.js";
const SITE = Deno.env.get("SLOT_SITE_URL") ?? "https://slot-app-iscl.netlify.app";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const pad = (n: number) => String(n).padStart(2, "0");
const LOC: Record<string, string> = { en: "en", ar: "ar-AE-u-nu-latn", hi: "hi-IN", ml: "ml-IN" };

async function hmacHex(secret: string, body: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(body)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function contextFor(p: any, who: { name?: string; phone?: string }, dryRun: boolean) {
  const { data: services } = await admin.from("services").select("id,name,price").eq("provider_id", p.id).eq("active", true).order("sort");
  const tz = p.timezone, fmt = (o: Intl.DateTimeFormatOptions, l = "en") => new Intl.DateTimeFormat(LOC[l] ?? "en", { timeZone: tz, ...o });
  const parts = (d: Date) => Object.fromEntries(fmt({ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
  const today = (() => { const x = parts(new Date()); return `${x.year}-${x.month}-${x.day}`; })();
  const addDays = (k: string, n: number) => { const [y, m, d] = k.split("-").map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; };
  const cache: Record<string, any[]> = {};
  return {
    biz: p.display_name, link: `${SITE}/${p.handle}?ref=wa`, loc: p.location, map: p.maps_url, name: who.name,
    services: services ?? [], today, addDays,
    weekdayOf: (k: string) => new Date(k + "T12:00:00Z").getUTCDay(),
    dayName: (k: string, l: string) => new Intl.DateTimeFormat(LOC[l] ?? "en", { timeZone: "UTC", weekday: "long", day: "numeric", month: "short" }).format(new Date(k + "T12:00:00Z")),
    hour: (iso: string) => Number(parts(new Date(iso)).hour),
    time: (iso: string) => fmt({ hour: "numeric", minute: "2-digit" }).format(new Date(iso)),
    money: (n: number) => { try { return new Intl.NumberFormat("en", { style: "currency", currency: p.currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n); } catch { return `${p.currency} ${n}`; } },
    slotsFor: async (k: string) => {
      if (!cache[k]) { const { data } = await admin.rpc("get_open_slots", { p_handle: p.handle, p_service_id: null, p_from: k, p_days: 1 });
        cache[k] = (data ?? []).filter((s: any) => new Date(s.starts_at).getTime() > Date.now() + 15 * 60e3); }
      return cache[k];
    },
    book: async (s: any) => {
      if (dryRun) return { pass: `${SITE}/p/(test-booking)`, held: p.pay_policy !== "venue" && Number(s.price) > 0, deposit: p.pay_policy === "full" ? Number(s.price) : Math.round(Number(s.price) * p.deposit_pct) / 100 };
      const prepay = p.pay_policy !== "venue" && Number(s.price) > 0;
      const { data, error } = await admin.rpc("hold_slot", { p_handle: p.handle, p_service_id: s.service_id, p_starts_at: s.starts_at, p_client_name: who.name || "WhatsApp guest",
        p_client_phone: who.phone, p_channel: "whatsapp", p_seats: 1, p_hold_minutes: 15, p_confirm: !prepay });
      if (error) throw new Error(error.message);
      const { data: b } = await admin.from("bookings").select("deposit").eq("id", data.booking_id).single();
      return { pass: `${SITE}/p/${data.booking_id}`, held: prepay, deposit: Number(b?.deposit ?? 0) };
    },
  };
}

async function converse(p: any, key: string, who: { name?: string; phone?: string }, text: string, dryRun: boolean) {
  const { data: sess } = await admin.from("wa_sessions").select("state").eq("key", key).maybeSingle();
  const ctx = await contextFor(p, who, dryRun);
  // deno-lint-ignore no-explicit-any
  const out = await (slotBrain as any)(ctx, text, sess?.state ?? null);
  await admin.from("wa_sessions").upsert({ key, provider_id: p.id, state: out.state, updated_at: new Date().toISOString() });
  return out.text as string;
}

const GRAPH = "https://graph.facebook.com/v21.0";
async function graph(path: string, token: string, init: RequestInit = {}) {
  const r = await fetch(`${GRAPH}/${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers ?? {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error?.message ?? `meta_${r.status}`);
  return j;
}
async function ownerOf(req: Request) {
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data } = await admin.auth.getUser(jwt); return data?.user ?? null;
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
    return json({ ok: true, account: row });
  } catch (e) { return fail((e as Error).message); }
}
async function disconnect(req: Request) {
  const user = await ownerOf(req); if (!user) return json({ error: "sign_in_required" }, 401);
  await admin.from("providers").update({ wa_phone_id: null }).eq("id", user.id);
  await admin.from("whatsapp_accounts").update({ status: "disconnected", phone_number_id: null }).eq("provider_id", user.id);
  return json({ ok: true });
}

async function sendWhatsApp(phoneId: string, to: string, body: string) {
  const { data: own } = await admin.rpc("wa_token", { p_phone_id: phoneId });
  const token = (own as string | null) ?? Deno.env.get("WHATSAPP_TOKEN"); if (!token) return false;
  const r = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, { method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: body.slice(0, 4000), preview_url: true } }) });
  return r.ok;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const url = new URL(req.url), path = url.pathname.split("/").filter(Boolean), sub = path[path.indexOf("slot-wa") + 1] ?? "";
  try {
    if (req.method === "GET") {
      const { data: cfg } = await admin.rpc("wa_config");
      if (url.searchParams.get("hub.mode") === "subscribe" && url.searchParams.get("hub.verify_token") === cfg?.wa_verify_token)
        return new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 });
      return json({ name: "Slot WhatsApp receptionist", ready: !!Deno.env.get("WHATSAPP_TOKEN"), connect: !!(Deno.env.get("META_APP_ID") && Deno.env.get("META_APP_SECRET")) });
    }
    if (sub === "connect") return await connect(req);
    if (sub === "disconnect") return await disconnect(req);
    if (sub === "simulate") {
      const b = await req.json();
      const { data: p } = await admin.from("providers").select("*").eq("handle", String(b.handle ?? "").toLowerCase()).maybeSingle();
      if (!p) return json({ error: "provider_not_found" }, 404);
      const sid = String(b.sid ?? "").replace(/[^\w-]/g, "").slice(0, 40) || "x";
      return json({ reply: await converse(p, `sim:${p.id}:${sid}`, { name: "Test", phone: "000" }, String(b.text ?? ""), true) });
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
      for (const m of val.messages ?? []) {
        const { data: hold } = await admin.from("wa_sessions").select("state").eq("key", `hold:${phoneId}:${m.from}`).maybeSingle();
        if (hold && Number(hold.state?.until) > Date.now()) continue;
        if (m.type !== "text") continue;
        const name = (val.contacts ?? []).find((c: any) => c.wa_id === m.from)?.profile?.name;
        let { data: p } = await admin.from("providers").select("*").eq("wa_phone_id", phoneId).maybeSingle();
        if (!p) { // shared Slot number: the first message carries the business handle (from the wa.me link)
          const h = (m.text.body.match(/(?:slot[^\s]*\/|#)([a-z0-9-]{3,30})/i) ?? [])[1];
          const { data: s } = await admin.from("wa_sessions").select("provider_id").eq("key", `wa:${m.from}`).maybeSingle();
          ({ data: p } = h ? await admin.from("providers").select("*").eq("handle", h.toLowerCase()).maybeSingle() : s?.provider_id ? await admin.from("providers").select("*").eq("id", s.provider_id).maybeSingle() : { data: null });
        }
        if (!p || p.wa_assistant === false) continue;
        const reply = await converse(p, `wa:${m.from}`, { name, phone: m.from }, m.text.body, false);
        await sendWhatsApp(phoneId, m.from, reply);
      }
    }
    return json({ ok: true });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
});
