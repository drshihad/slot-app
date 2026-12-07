// Slot push sender. Called by the database (booking_events trigger) with a shared secret.
// Sends a Web Push to every device where the business turned on alerts.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CH: Record<string, string> = { web: "web", whatsapp: "WhatsApp", instagram: "Instagram", google: "Google", linkedin: "LinkedIn", facebook: "Facebook", tiktok: "TikTok", walkin: "walk-in", api: "API", agent: "AI assistant", other: "" };
const TXT: Record<string, Record<string, string>> = {
  en: { confirmed: "New booking", paid: "Payment received", cancelled: "Cancelled", moved: "Rescheduled", via: "via" },
  ar: { confirmed: "حجز جديد", paid: "تم استلام الدفع", cancelled: "تم الإلغاء", moved: "تم تغيير الموعد", via: "عبر" },
  hi: { confirmed: "नई बुकिंग", paid: "भुगतान मिला", cancelled: "रद्द", moved: "समय बदला", via: "से" },
  ml: { confirmed: "പുതിയ ബുക്കിംഗ്", paid: "പണം ലഭിച്ചു", cancelled: "റദ്ദാക്കി", moved: "സമയം മാറ്റി", via: "വഴി" },
};
let cfg: Record<string, string> | null = null;

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  if (!cfg) { const { data } = await admin.rpc("push_config"); cfg = data; webpush.setVapidDetails("mailto:hello@slot.app", cfg!.vapid_public, cfg!.vapid_private); }
  if ((req.headers.get("x-hook-secret") ?? "") !== cfg!.push_hook_secret) return new Response("forbidden", { status: 403 });
  const { event_id } = await req.json().catch(() => ({}));
  const { data: ev } = await admin.from("booking_events").select("id,provider_id,booking_id,type,channel,data").eq("id", event_id).maybeSingle();
  if (!ev) return Response.json({ sent: 0, reason: "no_event" });
  const [{ data: p }, { data: subs }] = await Promise.all([
    admin.from("providers").select("timezone,currency").eq("id", ev.provider_id).single(),
    admin.from("push_subscriptions").select("id,endpoint,p256dh,auth,lang").eq("provider_id", ev.provider_id),
  ]);
  let sent = 0;
  for (const s of subs ?? []) {
    const L = TXT[s.lang ?? "en"] ?? TXT.en, d = ev.data ?? {};
    const when = d.starts_at ? new Intl.DateTimeFormat(s.lang === "ar" ? "ar-AE-u-nu-latn" : s.lang ?? "en", { timeZone: p?.timezone ?? "UTC", weekday: "short", hour: "numeric", minute: "2-digit" }).format(new Date(d.starts_at)) : "";
    const amt = ev.type === "paid" && d.amount ? ` · ${p?.currency ?? ""} ${d.amount}` : "";
    const title = `${L[ev.type] ?? "Slot"}${CH[ev.channel] && ev.type === "confirmed" ? ` ${L.via} ${CH[ev.channel]}` : ""}`;
    const body = [d.client, when].filter(Boolean).join(" · ") + amt;
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title, body, url: "/app", tag: `slot-${ev.booking_id}` }), { TTL: 3600, urgency: "high" });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("id", s.id); // device unsubscribed
    }
  }
  return Response.json({ sent });
});
