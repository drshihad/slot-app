// Slot WhatsApp notifier. Called by the database when a customer books, moves or cancels on the web page.
// Sends a WhatsApp message from the business's own number with a button that opens the customer's personal page.
// Business-started messages must use a template Meta has approved; Slot creates it on the business's account the first time.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SITE = Deno.env.get("SLOT_SITE_URL") ?? "https://slot-app-iscl.netlify.app";
const GRAPH = "https://graph.facebook.com/v21.0", TPL = "slot_booking_update_v1";
const WORD: Record<string, string> = { confirmed: "confirmed", moved: "moved", cancelled: "cancelled" };
let secret: string | null = null;

async function graph(path: string, token: string, init: RequestInit = {}) {
  const r = await fetch(`${GRAPH}/${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j?.error?.message ?? `meta_${r.status}`); return j;
}
// The template lives on each business's WhatsApp account. Create it once; Meta usually approves utility templates within minutes.
async function templateReady(a: any, token: string) {
  if (a.tpl_status === "APPROVED") return true;
  const got = await graph(`${a.waba_id}/message_templates?name=${TPL}`, token).catch(() => ({ data: [] }));
  let status = got.data?.[0]?.status;
  if (!status) {
    const made = await graph(`${a.waba_id}/message_templates`, token, { method: "POST", body: JSON.stringify({
      name: TPL, language: "en", category: "UTILITY", components: [
        { type: "BODY", text: "Hi {{1}}, your booking at {{2}} is {{3}}.\n\n{{4}}\n{{5}}\n\nOpen your page to change it, see your points or book again.",
          example: { body_text: [["Sara", "Glow Studio", "confirmed", "Haircut", "Thu 12 Dec · 6:00 PM"]] } },
        { type: "BUTTONS", buttons: [{ type: "URL", text: "Open my page", url: `${SITE}/m/{{1}}`, example: ["AbCdEf123456"] }] }] }) }).catch((e) => ({ status: "ERROR: " + e.message }));
    status = made.status ?? "PENDING";
  }
  await admin.from("whatsapp_accounts").update({ tpl_status: String(status).slice(0, 120) }).eq("provider_id", a.provider_id);
  return status === "APPROVED";
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  if (!secret) { const { data } = await admin.rpc("push_config"); secret = data?.push_hook_secret ?? null; }
  if (!secret || (req.headers.get("x-hook-secret") ?? "") !== secret) return new Response("forbidden", { status: 403 });
  const { event_id } = await req.json().catch(() => ({}));
  const { data: ev } = await admin.from("booking_events").select("provider_id,booking_id,type,channel,actor").eq("id", event_id).maybeSingle();
  if (!ev || !WORD[ev.type] || ev.channel === "whatsapp") return Response.json({ sent: false, reason: "skip" }); // chat bookings are confirmed in the chat itself
  const { data: a } = await admin.from("whatsapp_accounts").select("*").eq("provider_id", ev.provider_id).maybeSingle();
  if (!a || a.status !== "active" || !a.phone_number_id || !a.waba_id) return Response.json({ sent: false, reason: "not_connected" });
  const { data: token } = await admin.rpc("wa_token", { p_phone_id: a.phone_number_id }); if (!token) return Response.json({ sent: false, reason: "no_token" });
  const { data: b } = await admin.from("bookings").select("client_name,client_phone,starts_at,service_id").eq("id", ev.booking_id).maybeSingle();
  if (!b || !/^\d{8,15}$/.test(b.client_phone ?? "")) return Response.json({ sent: false, reason: "no_phone" });
  const [{ data: p }, { data: s }] = await Promise.all([
    admin.from("providers").select("display_name,timezone").eq("id", ev.provider_id).single(),
    admin.from("services").select("name").eq("id", b.service_id).single()]);
  if (!(await templateReady(a, token))) return Response.json({ sent: false, reason: "template_pending" });
  const { data: home } = await admin.rpc("home_link_for", { p_provider: ev.provider_id, p_phone: b.client_phone });
  const when = new Intl.DateTimeFormat("en", { timeZone: p.timezone, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(b.starts_at));
  const t = (x: string) => ({ type: "text", text: String(x || "-").replace(/\s+/g, " ").slice(0, 60) });
  const r = await fetch(`${GRAPH}/${a.phone_number_id}/messages`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: b.client_phone, type: "template", template: { name: TPL, language: { code: "en" }, components: [
      { type: "body", parameters: [t(String(b.client_name).split(" ")[0]), t(p.display_name), t(WORD[ev.type]), t(s?.name ?? "Your visit"), t(when)] },
      { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: home }] }] } }) });
  return Response.json({ sent: r.ok });
});
