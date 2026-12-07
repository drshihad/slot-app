// Slot WhatsApp receptionist — the brain. Plain JavaScript so the same code runs on the server
// (real WhatsApp messages) and in the app (the owner's test chat).
// slotBrain(ctx, text, state) -> { text, state }
//   ctx: { biz, link, loc, map, name, services:[{id,name,price}], today, addDays(k,n), weekdayOf(k),
//          dayName(k, lang), hour(iso), time(iso), money(n), slotsFor(k) -> [{starts_at, service_id, service_name, price}], book(slot) -> {pass, held, deposit} }
const SLOT_T = {
  en: {
    hi: "Hi{n}! 👋 I'm {biz}'s booking assistant. I can show free times, prices and book you in.\n\nTry: \"free tomorrow evening?\"",
    slots: "Free {day}{part}:\n{list}\n\nReply with a number to book it — or see everything: {link}",
    none: "Nothing free {day}{part}. The next free day is {next}:\n{list}\n\nReply with a number to book it — or see everything: {link}",
    nonext: "Sorry, nothing is free in the next 2 weeks. Join the waitlist here: {link}",
    prices: "Prices at {biz}:\n{list}\n\nBook: {link}",
    where: "📍 {loc}{map}", nowhere: "{biz} will send you the address here shortly.",
    booked: "✅ Booked! {svc}, {day} at {time}.\nYour Slot Pass (save it): {pass}",
    held: "⏳ Held for you for 15 minutes: {svc}, {day} at {time}.\nPay the {dep} deposit to confirm it: {pass}",
    taken: "That time was just taken 😕 Here's what's still free:\n{list}",
    change: "To change or cancel, open your Slot Pass (the link from when you booked) — or tell me the new day you'd like.",
    fallback: "I can help you book with {biz} 🙂\nAsk \"free today?\", \"prices?\" or \"where are you?\" — or book here: {link}\n(A person will also read your message.)",
    stale: "Those times may have changed — here's what's free now:\n{list}",
    parts: { morning: " morning", afternoon: " afternoon", evening: " evening" }, today: "today", tomorrow: "tomorrow",
  },
  ar: {
    hi: "أهلاً{n}! 👋 أنا مساعد الحجز لدى {biz}. أستطيع عرض الأوقات المتاحة والأسعار وحجز موعدك.\n\nجرّب: \"متاح بكرة مساءً؟\"",
    slots: "المتاح {day}{part}:\n{list}\n\nأرسل الرقم للحجز — أو شاهد كل الأوقات: {link}",
    none: "لا يوجد وقت متاح {day}{part}. أقرب يوم متاح {next}:\n{list}\n\nأرسل الرقم للحجز — أو شاهد كل الأوقات: {link}",
    nonext: "عذراً، لا توجد مواعيد خلال الأسبوعين القادمين. انضم لقائمة الانتظار: {link}",
    prices: "الأسعار لدى {biz}:\n{list}\n\nللحجز: {link}",
    where: "📍 {loc}{map}", nowhere: "سيرسل لك {biz} العنوان هنا قريباً.",
    booked: "✅ تم الحجز! {svc}، {day} الساعة {time}.\nتذكرتك (احفظها): {pass}",
    held: "⏳ محجوز لك لمدة 15 دقيقة: {svc}، {day} الساعة {time}.\nادفع العربون {dep} للتأكيد: {pass}",
    taken: "تم حجز هذا الوقت للتو 😕 هذا ما زال متاحاً:\n{list}",
    change: "لتغيير الموعد أو إلغائه افتح تذكرتك (الرابط الذي وصلك عند الحجز) — أو أخبرني باليوم الجديد.",
    fallback: "يسعدني مساعدتك في الحجز لدى {biz} 🙂\nاسأل \"متاح اليوم؟\" أو \"الأسعار؟\" أو \"وين الموقع؟\" — أو احجز هنا: {link}\n(سيقرأ أحد الفريق رسالتك أيضاً.)",
    stale: "ربما تغيرت الأوقات — هذا المتاح الآن:\n{list}",
    parts: { morning: " صباحاً", afternoon: " بعد الظهر", evening: " مساءً" }, today: "اليوم", tomorrow: "غداً",
  },
  hi: {
    hi: "नमस्ते{n}! 👋 मैं {biz} का बुकिंग असिस्टेंट हूँ। खाली समय, कीमतें बता सकता हूँ और बुकिंग कर सकता हूँ।\n\nलिखें: \"कल शाम खाली है?\"",
    slots: "{day}{part} खाली समय:\n{list}\n\nबुक करने के लिए नंबर भेजें — या सब देखें: {link}",
    none: "{day}{part} कुछ खाली नहीं है। अगला खाली दिन {next}:\n{list}\n\nबुक करने के लिए नंबर भेजें — या सब देखें: {link}",
    nonext: "माफ़ कीजिए, अगले 2 हफ़्ते कुछ खाली नहीं है। वेटलिस्ट में जुड़ें: {link}",
    prices: "{biz} की कीमतें:\n{list}\n\nबुक करें: {link}",
    where: "📍 {loc}{map}", nowhere: "{biz} जल्द ही यहाँ पता भेजेंगे।",
    booked: "✅ बुकिंग हो गई! {svc}, {day} {time} बजे।\nआपका स्लॉट पास (सेव करें): {pass}",
    held: "⏳ 15 मिनट के लिए आपके लिए रोका गया: {svc}, {day} {time} बजे।\nपक्का करने के लिए {dep} एडवांस दें: {pass}",
    taken: "यह समय अभी-अभी बुक हो गया 😕 अभी भी खाली:\n{list}",
    change: "समय बदलने या रद्द करने के लिए अपना स्लॉट पास खोलें — या मुझे नया दिन बताएं।",
    fallback: "मैं {biz} के साथ बुकिंग में मदद कर सकता हूँ 🙂\nपूछें \"आज खाली है?\", \"कीमत?\" या \"कहाँ हैं?\" — या यहाँ बुक करें: {link}\n(आपका मैसेज कोई व्यक्ति भी पढ़ेगा।)",
    stale: "समय बदल गए होंगे — अभी खाली:\n{list}",
    parts: { morning: " सुबह", afternoon: " दोपहर", evening: " शाम" }, today: "आज", tomorrow: "कल",
  },
  ml: {
    hi: "നമസ്കാരം{n}! 👋 ഞാൻ {biz}-ന്റെ ബുക്കിംഗ് അസിസ്റ്റന്റ് ആണ്. ഒഴിവുള്ള സമയം, വില എന്നിവ പറയാനും ബുക്ക് ചെയ്യാനും കഴിയും.\n\nഎഴുതൂ: \"നാളെ വൈകുന്നേരം ഒഴിവുണ്ടോ?\"",
    slots: "{day}{part} ഒഴിവുള്ള സമയം:\n{list}\n\nബുക്ക് ചെയ്യാൻ നമ്പർ അയയ്ക്കുക — അല്ലെങ്കിൽ എല്ലാം കാണുക: {link}",
    none: "{day}{part} ഒഴിവില്ല. അടുത്ത ഒഴിവുള്ള ദിവസം {next}:\n{list}\n\nബുക്ക് ചെയ്യാൻ നമ്പർ അയയ്ക്കുക — അല്ലെങ്കിൽ എല്ലാം കാണുക: {link}",
    nonext: "ക്ഷമിക്കണം, അടുത്ത 2 ആഴ്ച ഒഴിവില്ല. വെയിറ്റ്‌ലിസ്റ്റിൽ ചേരൂ: {link}",
    prices: "{biz}-ലെ വിലകൾ:\n{list}\n\nബുക്ക് ചെയ്യൂ: {link}",
    where: "📍 {loc}{map}", nowhere: "{biz} ഉടൻ വിലാസം ഇവിടെ അയയ്ക്കും.",
    booked: "✅ ബുക്ക് ചെയ്തു! {svc}, {day} {time}.\nനിങ്ങളുടെ സ്ലോട്ട് പാസ്: {pass}",
    held: "⏳ 15 മിനിറ്റ് നിങ്ങൾക്കായി മാറ്റിവച്ചു: {svc}, {day} {time}.\nഉറപ്പിക്കാൻ {dep} അഡ്വാൻസ് നൽകൂ: {pass}",
    taken: "ആ സമയം ഇപ്പോൾ ബുക്കായി 😕 ഇനിയും ഒഴിവുള്ളവ:\n{list}",
    change: "സമയം മാറ്റാനോ റദ്ദാക്കാനോ നിങ്ങളുടെ സ്ലോട്ട് പാസ് തുറക്കൂ — അല്ലെങ്കിൽ പുതിയ ദിവസം പറയൂ.",
    fallback: "{biz}-ൽ ബുക്ക് ചെയ്യാൻ സഹായിക്കാം 🙂\nചോദിക്കൂ \"ഇന്ന് ഒഴിവുണ്ടോ?\", \"വില?\" അല്ലെങ്കിൽ \"എവിടെയാണ്?\" — അല്ലെങ്കിൽ ഇവിടെ ബുക്ക് ചെയ്യൂ: {link}\n(ഒരാൾ നിങ്ങളുടെ സന്ദേശം വായിക്കും.)",
    stale: "സമയങ്ങൾ മാറിയിരിക്കാം — ഇപ്പോൾ ഒഴിവുള്ളവ:\n{list}",
    parts: { morning: " രാവിലെ", afternoon: " ഉച്ചയ്ക്ക്", evening: " വൈകുന്നേരം" }, today: "ഇന്ന്", tomorrow: "നാളെ",
  },
};
const SLOT_RX = {
  greet: /^(hi|hii+|hello|hey|salam|assalam|marhaba|namaste|namaskar|good (morning|evening|afternoon))\b|السلام|مرحبا|اهلا|أهلا|हाय|नमस्ते|हेलो|നമസ്കാരം|ഹായ്/i,
  price: /price|cost|how much|rate|fee|charges?|menu|سعر|اسعار|أسعار|(?:^|\s)بكم|(?:^|\s)كم(?:\s|$|؟)|बिल|कीमत|कितना|रेट|फीस|വില|എത്ര|ചാർജ്/i,
  where: /where|address|location|map|direction|وين|أين|اين|موقع|عنوان|कहाँ|कहां|पता|लोकेशन|എവിടെ|വിലാസം|ലൊക്കേഷൻ/i,
  change: /cancel|reschedul|change|move|postpone|الغاء|إلغاء|تغيير|تأجيل|रद्द|बदल|कैंसल|റദ്ദ|മാറ്റ/i,
  avail: /free|availab|slot|book|appoint|time|open|when|today|tomorrow|tonight|morning|evening|afternoon|weekend|monday|tuesday|wednesday|thursday|friday|saturday|sunday|متاح|فاضي|موعد|حجز|احجز|اليوم|بكرة|بكره|غدا|غداً|الليلة|صباح|مساء|खाली|बुक|समय|टाइम|आज|कल|शाम|सुबह|ഒഴിവ്|ഒഴിവു|ബുക്ക്|സമയം|ഇന്ന്|നാളെ|വൈകുന്നേരം|രാവിലെ/i,
  today: /today|tonight|\bnow\b|اليوم|الليلة|الحين|आज|अभी|ഇന്ന്|ഇപ്പോൾ/i,
  tomorrow: /tomorrow|tmrw|tmr|بكرة|بكره|غدا|غداً|कल|നാളെ/i,
  morning: /morning|\bam\b|صباح|सुबह|രാവിലെ/i,
  afternoon: /afternoon|noon|lunch|ظهر|عصر|दोपहर|ഉച്ച/i,
  evening: /evening|night|tonight|after work|\bpm\b|مساء|ليل|الليلة|शाम|रात|വൈകുന്നേരം|രാത്രി/i,
};
const SLOT_WD = [
  /sun(day)?\b|الأحد|الاحد|रविवार|ഞായർ/i, /mon(day)?\b|الاثنين|الإثنين|सोमवार|തിങ്കൾ/i, /tue(s|sday)?\b|الثلاثاء|मंगलवार|ചൊവ്വ/i, /wed(nesday)?\b|الأربعاء|الاربعاء|बुधवार|ബുധൻ/i,
  /thu(rs|rsday)?\b|الخميس|गुरुवार|വ്യാഴം/i, /fri(day)?\b|الجمعة|शुक्रवार|വെള്ളി/i, /sat(urday)?\b|السبت|शनिवार|ശനി/i,
];
function slotLang(text) { return /[؀-ۿ]/.test(text) ? "ar" : /[ऀ-ॿ]/.test(text) ? "hi" : /[ഀ-ൿ]/.test(text) ? "ml" : "en"; }
function slotFill(s, v) { return s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? "")); }
async function slotBrain(ctx, text, state) {
  state = state || {};
  const raw = String(text || "").trim().slice(0, 500);
  const lang = /[a-z؀-ۿऀ-ॿഀ-ൿ]/i.test(raw) ? slotLang(raw) : (state.lang || "en");
  const L = SLOT_T[lang], v = { biz: ctx.biz, link: ctx.link, n: ctx.name ? " " + String(ctx.name).split(" ")[0] : "" };
  const norm = raw.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[०-९]/g, (d) => "०१२३४५६७८९".indexOf(d));
  const done = (t, extra) => ({ text: slotFill(t, v), state: { ...state, lang, ...(extra || {}) } });
  const svcFilter = (list) => { const words = norm.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3);
    const hit = ctx.services.find((s) => words.some((w) => s.name.toLowerCase().includes(w)));
    return hit ? list.filter((x) => x.service_id === hit.id) : list; };
  const dl = (k) => k === ctx.today ? L.today : k === ctx.addDays(ctx.today, 1) ? L.tomorrow : ctx.dayName(k, lang);
  const partOf = (iso) => { const h = ctx.hour(iso); return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"; };
  const listOf = (slots) => { const many = new Set(slots.map((s) => s.service_id)).size > 1;
    return slots.map((s, i) => `${i + 1}) ${ctx.time(s.starts_at)}${many ? ` · ${s.service_name}` : ""}${s.price ? ` · ${ctx.money(s.price)}` : ""}`).join("\n"); };
  // One line per time (the first service that fits), so customers see a spread of times.
  const offer = (slots) => slots.filter((x, i, all) => all.findIndex((y) => y.starts_at === x.starts_at) === i).slice(0, 6).map((s) => ({ starts_at: s.starts_at, service_id: s.service_id, service_name: s.service_name, price: s.price, day: s.day }));

  // 1) A number picks one of the times we just offered.
  const pick = norm.match(/^\s*(?:book\s*|#)?([1-9])\s*$/i);
  if (pick && state.offered && state.offered.length) {
    const s = state.offered[+pick[1] - 1];
    if (!s) return done(L.fallback);
    if (Date.now() - (state.at || 0) > 3 * 3600e3) { const again = offer(svcFilter(await ctx.slotsFor(s.day))); v.list = listOf(again); return done(again.length ? L.stale : L.nonext, { offered: again, at: Date.now() }); }
    try {
      const r = await ctx.book(s);
      Object.assign(v, { svc: s.service_name, day: dl(s.day), time: ctx.time(s.starts_at), pass: r.pass, dep: ctx.money(r.deposit || 0) });
      return done(r.held ? L.held : L.booked, { offered: [], last: r.pass });
    } catch (e) {
      const again = offer(svcFilter(await ctx.slotsFor(s.day)));
      v.list = listOf(again); return done(again.length ? L.taken : L.nonext, { offered: again, at: Date.now() });
    }
  }
  if (SLOT_RX.change.test(norm)) return done(L.change);
  if (SLOT_RX.where.test(norm)) { v.loc = ctx.loc || ""; v.map = ctx.map ? `\n${ctx.map}` : ""; return done(ctx.loc || ctx.map ? L.where : L.nowhere); }
  if (SLOT_RX.price.test(norm)) { v.list = ctx.services.map((s) => `• ${s.name}: ${s.price ? ctx.money(s.price) : "—"}`).join("\n"); return done(L.prices); }

  // 2) Availability: which day, which part of the day.
  let day = null;
  if (SLOT_RX.tomorrow.test(norm)) day = ctx.addDays(ctx.today, 1);
  else if (SLOT_RX.today.test(norm)) day = ctx.today;
  else { const wd = SLOT_WD.findIndex((rx) => rx.test(norm)); if (wd >= 0) for (let i = 0; i < 7; i++) { const k = ctx.addDays(ctx.today, i); if (ctx.weekdayOf(k) === wd) { day = k; break; } } }
  const part = SLOT_RX.morning.test(norm) ? "morning" : SLOT_RX.evening.test(norm) ? "evening" : SLOT_RX.afternoon.test(norm) ? "afternoon" : null;
  if (day || part || SLOT_RX.avail.test(norm)) {
    const want = day || ctx.today;
    const pickFrom = async (k) => svcFilter((await ctx.slotsFor(k)).filter((s) => !part || partOf(s.starts_at) === part)).map((s) => ({ ...s, day: k }));
    let slots = await pickFrom(want);
    v.day = dl(want); v.part = part ? L.parts[part] : "";
    if (slots.length) { const o = offer(slots); v.list = listOf(o); return done(L.slots, { offered: o, at: Date.now() }); }
    for (let i = 1; i <= 14; i++) { const k = ctx.addDays(want, i); slots = await pickFrom(k); if (slots.length) { const o = offer(slots); v.next = dl(k); v.list = listOf(o); return done(L.none, { offered: o, at: Date.now() }); } }
    return done(L.nonext);
  }
  if (SLOT_RX.greet.test(norm) || !state.lang) return done(L.hi);
  return done(L.fallback);
}
export { slotBrain, slotLang };
