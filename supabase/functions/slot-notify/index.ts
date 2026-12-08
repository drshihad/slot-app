// Slot WhatsApp notifier. Sends business-started WhatsApp messages from the business's own number:
//  · when a customer books, moves or cancels on the web page (called by the booking_events trigger)
//  · reminders the day before and 2 hours before (called every 10 minutes by the slot-reminders job)
// Business-started messages must use templates Meta has approved; Slot creates them on the business's account the first time.
// Templates are UTILITY only: no offers or "Powered by Slot" lines, so Meta keeps them in the cheaper utility category.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SITE = Deno.env.get("SLOT_SITE_URL") ?? "https://slot-app-iscl.netlify.app";
const GRAPH = "https://graph.facebook.com/v21.0";
const MAPS = "https://www.google.com/maps/search/?api=1&query=";
const WORD: Record<string, string> = { confirmed: "confirmed", moved: "moved", cancelled: "cancelled" };
let secret: string | null = null;

const pageBtn = { type: "URL", text: "Open my page", url: `${SITE}/m/{{1}}`, example: ["AbCdEf123456"] };
const mapBtn = { type: "URL", text: "Directions", url: `${MAPS}{{1}}`, example: ["Jumeirah%201%20Dubai"] };
const UPDATE_BODY = { type: "BODY", text: "Hi {{1}}, your booking at {{2}} is {{3}}.\n\n{{4}}\n{{5}}\n\nOpen your page to change it, see your points or book again.",
  example: { body_text: [["Sara", "Glow Studio", "confirmed", "Haircut", "Thu 12 Dec · 6:00 PM"]] } };
const REMIND_BODY = { type: "BODY", text: "Hi {{1}}, a reminder of your {{2}} with {{3}} {{4}}.\n\n{{5}}\n\nNeed to change it? Open your page.",
  example: { body_text: [["Sara", "Haircut", "Glow Studio", "tomorrow at 6:00 PM", "See you soon!"]] } };
const TEMPLATES: Record<string, any[]> = {
  slot_booking_update_v1: [UPDATE_BODY, { type: "BUTTONS", buttons: [pageBtn] }],
  slot_booking_map_v1: [UPDATE_BODY, { type: "BUTTONS", buttons: [pageBtn, mapBtn] }],
  slot_reminder_v1: [REMIND_BODY, { type: "BUTTONS", buttons: [pageBtn] }],
  slot_reminder_map_v1: [REMIND_BODY, { type: "BUTTONS", buttons: [pageBtn, mapBtn] }],
};

async function graph(path: string, token: string, init: RequestInit = {}) {
  const r = await fetch(`${GRAPH}/${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j?.error?.message ?? `meta_${r.status}`); return j;
}
// Each template lives on the business's WhatsApp account. Create it once; Meta usually approves utility templates within minutes.
async function templateReady(a: any, token: string, name: string) {
  const tpls = { ...(a.tpls ?? {}) };
  if (name === "slot_booking_update_v1" && a.tpl_status === "APPROVED") tpls[name] = "APPROVED";
  if (tpls[name] === "APPROVED") return true;
  const got = await graph(`${a.waba_id}/message_templates?name=${name}`, token).catch(() => ({ data: [] }));
  let status = got.data?.[0]?.status;
  if (!status) {
    const made = await graph(`${a.waba_id}/message_templates`, token, { method: "POST", body: JSON.stringify({ name, language: "en", category: "UTILITY", components: TEMPLATES[name] }) })
      .catch((e) => ({ status: "ERROR: " + e.message }));
    status = made.status ?? "PENDING";
  }
  tpls[name] = String(status).slice(0, 120); a.tpls = tpls;
  await admin.from("whatsapp_accounts").update({ tpls, ...(name === "slot_booking_update_v1" ? { tpl_status: tpls[name] } : {}) }).eq("provider_id", a.provider_id);
  return status === "APPROVED";
}

const t = (x: string) => ({ type: "text", text: String(x || "-").replace(/\s+/g, " ").trim().slice(0, 60) || "-" });

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  if (!secret) { const { data } = await admin.rpc("push_config"); secret = data?.push_hook_secret ?? null; }
  if (!secret || (req.headers.get("x-hook-secret") ?? "") !== secret) return new Response("forbidden", { status: 403 });
  const body = await req.json().catch(() => ({}));

  // What to send: a booking update (from an event) or a reminder.
  let bookingId: string, providerId: string, kind: "update" | "day" | "soon", word = "";
  if (body.reminder) {
    const { data: rb } = await admin.from("bookings").select("id,provider_id,status").eq("id", body.reminder).maybeSingle();
    if (!rb || rb.status !== "confirmed") return Response.json({ sent: false, reason: "not_confirmed" });
    bookingId = rb.id; providerId = rb.provider_id; kind = body.when === "soon" ? "soon" : "day";
  } else {
    const { data: ev } = await admin.from("booking_events").select("provider_id,booking_id,type,channel,actor").eq("id", body.event_id).maybeSingle();
    if (!ev || !WORD[ev.type] || ev.channel === "whatsapp") return Response.json({ sent: false, reason: "skip" }); // chat bookings are confirmed in the chat itself
    bookingId = ev.booking_id; providerId = ev.provider_id; kind = "update"; word = WORD[ev.type];
  }

  const { data: a } = await admin.from("whatsapp_accounts").select("*").eq("provider_id", providerId).maybeSingle();
  if (!a || a.status !== "active" || !a.phone_number_id || !a.waba_id) return Response.json({ sent: false, reason: "not_connected" });
  const { data: token } = await admin.rpc("wa_token", { p_phone_id: a.phone_number_id }); if (!token) return Response.json({ sent: false, reason: "no_token" });
  const { data: b } = await admin.from("bookings").select("client_name,client_phone,starts_at,service_id,address,topic").eq("id", bookingId).maybeSingle();
  if (!b || !/^\d{8,15}$/.test(b.client_phone ?? "")) return Response.json({ sent: false, reason: "no_phone" });
  const [{ data: p }, { data: s }] = await Promise.all([
    admin.from("providers").select("display_name,timezone,location").eq("id", providerId).single(),
    admin.from("services").select("name,mode").eq("id", b.service_id).single()]);

  // Directions only when the client travels to the business.
  const place = s?.mode !== "home" && s?.mode !== "online" && p?.location ? String(p.location).trim() : "";
  const name = kind === "update" ? (place && word !== "cancelled" ? "slot_booking_map_v1" : "slot_booking_update_v1") : (place ? "slot_reminder_map_v1" : "slot_reminder_v1");
  if (!(await templateReady(a, token, name))) return Response.json({ sent: false, reason: "template_pending", template: name });

  const { data: home } = await admin.rpc("home_link_for", { p_provider: providerId, p_phone: b.client_phone });
  const tz = p.timezone, start = new Date(b.starts_at);
  const when = new Intl.DateTimeFormat("en", { timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(start);
  const time = new Intl.DateTimeFormat("en", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(start);
  const first = String(b.client_name).split(" ")[0];
  const params = kind === "update"
    ? [t(first), t(p.display_name), t(word), t(s?.name ?? "Your visit"), t(when)]
    : [t(first), t(s?.name ?? "visit"), t(p.display_name), t(kind === "soon" ? `today at ${time}` : `tomorrow at ${time}`),
       t(b.topic ? `Topic: ${b.topic}` : s?.mode === "home" ? (b.address ? `At: ${String(b.address).replace(/https:\/\/\S+/g, "").trim() || "your pinned location"}` : "Please share your address on your page.") : s?.mode === "online" ? "Your video link is on your page." : "See you soon!")];
  const buttons: any[] = [{ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: home }] }];
  if (name.includes("_map_")) buttons.push({ type: "button", sub_type: "url", index: "1", parameters: [{ type: "text", text: encodeURIComponent(place).slice(0, 200) }] });

  const r = await fetch(`${GRAPH}/${a.phone_number_id}/messages`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: b.client_phone, type: "template", template: { name, language: { code: "en" }, components: [{ type: "body", parameters: params }, ...buttons] } }) });
  const j = await r.json().catch(() => ({}));
  const id = j?.messages?.[0]?.id;
  if (id) await admin.from("wa_outbox").insert({ wa_message_id: id, provider_id: providerId, booking_id: bookingId, kind: kind === "update" ? `update_${word}` : `remind_${kind}` });
  else if (j?.error?.code === 131026) await admin.from("bookings").update({ wa_unreachable: true }).eq("id", bookingId);
  return Response.json({ sent: r.ok, template: name });
});
