/* Slot — Time-to-Cash OS. Single-file PWA, no build step.
   DEMO mode (data in this browser) runs until config.js has Supabase keys. */
"use strict";

// ================= config & constants =================
const CFG = window.SLOT_CONFIG || {};
const DEMO = !(CFG.supabaseUrl && CFG.supabaseKey);
const HASH = !!window.SLOT_HASH; // hosted-preview mode: routes live in #name
// Customer pages talk to the database through this ~2 KB client; the full Supabase library loads only for owners (needOwner).
function sbLite(url, key) {
  const ref = (url.match(/https:\/\/([^.]+)\./) || [])[1], skey = `sb-${ref}-auth-token`;
  const stored = () => { try { const j = JSON.parse(localStorage.getItem(skey) || "null"); return j && (j.currentSession || j); } catch { return null; } };
  const token = () => { const s = stored(); return s && s.access_token && (!s.expires_at || s.expires_at * 1000 > Date.now() + 30000) ? s.access_token : null; };
  const hdr = (extra = {}) => ({ apikey: key, Authorization: "Bearer " + (token() || key), "Content-Type": "application/json", ...extra });
  const done = async (r, single) => { const txt = await r.text(); let body = null; try { body = txt ? JSON.parse(txt) : null; } catch { body = txt; }
    if (!r.ok) return { data: null, error: { message: (body && (body.message || body.error)) || r.statusText, code: body && body.code, details: body && body.details, hint: body && body.hint } };
    if (single === "maybe") return { data: Array.isArray(body) ? body[0] || null : body, error: null };
    if (single === "one") return Array.isArray(body) && body.length !== 1 ? { data: null, error: { message: "not_found" } } : { data: Array.isArray(body) ? body[0] : body, error: null };
    return { data: body, error: null }; };
  const enc = (v) => encodeURIComponent(Array.isArray(v) ? `(${v.map((x) => `"${String(x).replace(/"/g, '\\"')}"`).join(",")})` : String(v));
  function from(table) {
    const q = [], st = { method: "GET", body: null, sel: "*", single: null, prefer: [] };
    const b = {
      select(c = "*") { st.sel = c; if (st.method !== "GET") st.prefer.push("return=representation"); return b; },
      eq(c, v) { q.push(`${c}=eq.${enc(v)}`); return b; }, neq(c, v) { q.push(`${c}=neq.${enc(v)}`); return b; },
      gt(c, v) { q.push(`${c}=gt.${enc(v)}`); return b; }, gte(c, v) { q.push(`${c}=gte.${enc(v)}`); return b; },
      lt(c, v) { q.push(`${c}=lt.${enc(v)}`); return b; }, lte(c, v) { q.push(`${c}=lte.${enc(v)}`); return b; },
      in(c, v) { q.push(`${c}=in.${enc(v)}`); return b; }, is(c, v) { q.push(`${c}=is.${v === null ? "null" : v}`); return b; },
      order(c, o = {}) { q.push(`order=${c}.${o.ascending === false ? "desc" : "asc"}`); return b; }, limit(n) { q.push(`limit=${n}`); return b; },
      maybeSingle() { st.single = "maybe"; return b; }, single() { st.single = "one"; return b; },
      insert(row) { st.method = "POST"; st.body = row; return b; }, upsert(row) { st.method = "POST"; st.body = row; st.prefer.push("resolution=merge-duplicates"); return b; },
      update(row) { st.method = "PATCH"; st.body = row; return b; }, delete() { st.method = "DELETE"; return b; },
      then(ok, bad) { const qs = (st.method === "GET" || st.prefer.includes("return=representation") ? [`select=${encodeURIComponent(st.sel)}`] : []).concat(q).join("&");
        return fetch(`${url}/rest/v1/${table}${qs ? "?" + qs : ""}`, { method: st.method, headers: hdr(st.prefer.length ? { Prefer: st.prefer.join(",") } : {}), body: st.body == null ? undefined : JSON.stringify(st.body) })
          .then((r) => done(r, st.single), (e) => ({ data: null, error: { message: String(e) } })).then(ok, bad); } };
    return b;
  }
  return { lite: true, from,
    rpc: (fn, params = {}) => ({ then(ok, bad) { return fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers: hdr(), body: JSON.stringify(params) }).then((r) => done(r), (e) => ({ data: null, error: { message: String(e) } })).then(ok, bad); } }),
    auth: { getSession: async () => ({ data: { session: stored() } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => { try { localStorage.removeItem(skey); } catch {} } } };
}
let sb = DEMO ? null : sbLite(CFG.supabaseUrl, CFG.supabaseKey);
// The owner side (dashboard, onboarding, setup) and the full Supabase client load only when an owner needs them.
const loadScript = (src) => new Promise((ok, bad) => { const el = document.createElement("script"); el.src = src; el.onload = ok; el.onerror = () => bad(new Error("Couldn't load " + src + " — check your connection.")); document.head.appendChild(el); });
let ownerReady = null;
function needOwner() {
  if (typeof renderDashboard === "function" && (DEMO || !sb.lite)) return Promise.resolve();
  return ownerReady = ownerReady || (async () => {
    if (!DEMO) { if (!window.supabase) await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"); sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey); }
    if (typeof renderDashboard !== "function") { await Promise.all(["/parser.js", "/brain.js", "/playbooks.js"].map(loadScript)); await loadScript("/owner.js"); }
  })().catch((e) => { ownerReady = null; throw e; });
}
const $app = document.getElementById("app");
const RESERVED = new Set(["app","demo","login","admin","api","about","pricing","help","terms","privacy","icons","new","p","start","developers","embed"]);
const WEEKDAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
// ================= language & theme =================
const LANGS = { en: "English", ar: "العربية", hi: "हिन्दी", ml: "മലയാളം" };
const LANG = (() => { try { const s = localStorage.getItem("slot_lang"); if (s && LANGS[s]) return s; } catch {} const n = (navigator.language || "en").slice(0, 2); return LANGS[n] ? n : "en"; })();
const LOCALE = { en: undefined, ar: "ar-AE-u-nu-latn", hi: "hi-IN", ml: "ml-IN" }[LANG];
document.documentElement.lang = LANG; document.documentElement.dir = LANG === "ar" ? "rtl" : "ltr";
// Keys are the English text; missing keys fall back to English.
const I18N = {
  ar: {
    "Choose a service": "اختر الخدمة", "Pick a day": "اختر اليوم", "Pick a time": "اختر الوقت", "All": "الكل", "Morning": "صباحاً", "Afternoon": "بعد الظهر", "Evening": "مساءً",
    "Fully booked on {day}.": "محجوز بالكامل يوم {day}.", "Your name": "اسمك", "WhatsApp number": "رقم واتساب", "Join the waitlist": "انضم إلى قائمة الانتظار",
    "Tell me if a slot opens up": "أخبرني إذا توفر موعد", "Your details": "بياناتك", "Seats": "المقاعد", "Full name": "الاسم الكامل", "Free": "مجاناً", "min": "دقيقة",
    "Group of up to {n}": "مجموعة حتى {n}", "{n} sessions": "{n} جلسات", "Online": "عبر الإنترنت", "Home visit": "زيارة منزلية", "Save {x}": "وفّر {x}", "{p}% off last-minute": "خصم {p}% للحجز المتأخر",
    "{n} left": "متبقي {n}", "Times in {tz} time.": "الأوقات بتوقيت {tz}.", "Lock {when}": "احجز {when}", "{x} deposit": "عربون {x}", "& pay {x}": "وادفع {x}",
    "Locking your slot…": "جارٍ حجز موعدك…", "Pay at your appointment.": "الدفع عند الموعد.",
    "{dep} deposit now to hold it, {rest} at your visit. The deposit is kept if you don't show up.": "عربون {dep} الآن لتثبيت الموعد، و{rest} عند الزيارة. لا يُسترد العربون في حال عدم الحضور.",
    "You'll pay securely right after locking your slot. Cancel up to {h} h before for a refund.": "ستدفع بأمان بعد حجز موعدك مباشرة. يمكنك الإلغاء قبل {h} ساعات لاسترداد المبلغ.",
    " Missed visits are charged {p}% of the price.": " تُحتسب نسبة {p}% من السعر عند عدم الحضور.",
    "Slot held for you": "الموعد محجوز لك", "Hold expired": "انتهت مدة الحجز", "Confirming your payment": "جارٍ تأكيد الدفع",
    "Nobody else can take this time while you pay.": "لا يمكن لأحد حجز هذا الوقت أثناء الدفع.", "This time was released so others can book it.": "تم تحرير هذا الوقت ليتمكن الآخرون من حجزه.",
    "Your bank is talking to us — this takes a few seconds.": "نتواصل مع البنك — يستغرق ذلك بضع ثوانٍ.", "Deposit to hold it": "عربون لتثبيت الموعد", "To pay now": "المبلغ المطلوب الآن",
    "At your visit": "عند الزيارة", "Pay {x}": "ادفع {x}", "I've paid — confirm my slot": "دفعت — أكّد موعدي", "Cancel and release this time": "إلغاء وتحرير هذا الوقت",
    "Pick a time again": "اختر وقتاً آخر", "with {name}": "مع {name}", "Opening secure checkout…": "جارٍ فتح صفحة الدفع الآمنة…", "Encrypted": "مشفّر",
    "Paid & confirmed": "مدفوع ومؤكد", "Confirmed": "مؤكد", "Cancelled": "ملغى", "Completed": "مكتمل", "Package credit": "رصيد الباقة",
    "Confirmed · payment due": "مؤكد · الدفع مستحق", "Confirmed · deposit paid": "مؤكد · تم دفع العربون", "Confirmed · payment being checked": "مؤكد · جارٍ التحقق من الدفع",
    "Add to calendar": "أضف إلى التقويم", "Reschedule": "تغيير الموعد", "Directions": "الاتجاهات", "Join video call": "انضم إلى المكالمة", "Save / share this pass": "احفظ / شارك هذه التذكرة",
    "Book another time": "احجز وقتاً آخر", "You're booked, {name}!": "تم الحجز يا {name}!", "Save this pass — it's your ticket.": "احفظ هذه التذكرة — إنها تذكرة دخولك.",
    "Show this QR at check-in": "أظهر رمز QR عند الوصول", "Amount due": "المبلغ المستحق", "Paid": "مدفوع", "Price": "السعر", "Pass credit": "رصيد التذكرة", "Paid by": "الدفع عبر",
    "Pay {x} now": "ادفع {x} الآن", "I've paid": "لقد دفعت", "Message {name} on WhatsApp": "راسل {name} على واتساب", "Send my pass to {name}": "أرسل تذكرتي إلى {name}",
    "Paid {x} · at visit": "مدفوع {x} · الباقي عند الزيارة", "{name} is checking your payment. Your slot is confirmed.": "{name} يتحقق من دفعتك. موعدك مؤكد.",
    "Today": "اليوم", "Share": "مشاركة", "Cash-up": "الحساب", "Clients": "العملاء", "Students": "الطلاب", "Patients": "المرضى",
    "Good morning": "صباح الخير", "Good afternoon": "مساء الخير", "Good evening": "مساء الخير", "What do you need?": "ماذا تحتاج؟", "Block time": "حجب وقت",
    "Fill empty slots": "املأ المواعيد الفارغة", "Send reminders": "أرسل التذكيرات", "Swipe right → done & paid · swipe left → no-show · tap for more": "اسحب يميناً ← تم ومدفوع · اسحب يساراً ← لم يحضر · اضغط للمزيد",
    "Upcoming": "القادم", "Setup": "الإعدادات", "Cleared today": "المحصّل اليوم", "Booked via": "تم الحجز عبر",
  },
  hi: {
    "Choose a service": "सेवा चुनें", "Pick a day": "दिन चुनें", "Pick a time": "समय चुनें", "All": "सभी", "Morning": "सुबह", "Afternoon": "दोपहर", "Evening": "शाम",
    "Fully booked on {day}.": "{day} को पूरी तरह बुक है।", "Your name": "आपका नाम", "WhatsApp number": "व्हाट्सऐप नंबर", "Join the waitlist": "वेटलिस्ट में जुड़ें",
    "Tell me if a slot opens up": "स्लॉट खाली हो तो बताएं", "Your details": "आपकी जानकारी", "Seats": "सीटें", "Full name": "पूरा नाम", "Free": "मुफ़्त", "min": "मिनट",
    "Group of up to {n}": "{n} लोगों तक का ग्रुप", "{n} sessions": "{n} सेशन", "Online": "ऑनलाइन", "Home visit": "घर पर", "Save {x}": "{x} बचाएं", "{p}% off last-minute": "आख़िरी समय पर {p}% छूट",
    "{n} left": "{n} बाकी", "Times in {tz} time.": "समय {tz} के अनुसार।", "Lock {when}": "{when} पक्का करें", "{x} deposit": "{x} एडवांस", "& pay {x}": "और {x} भुगतान करें",
    "Locking your slot…": "आपका स्लॉट पक्का हो रहा है…", "Pay at your appointment.": "अपॉइंटमेंट पर भुगतान करें।",
    "{dep} deposit now to hold it, {rest} at your visit. The deposit is kept if you don't show up.": "अभी {dep} एडवांस देकर स्लॉट पक्का करें, बाकी {rest} आने पर। न आने पर एडवांस वापस नहीं होगा।",
    "You'll pay securely right after locking your slot. Cancel up to {h} h before for a refund.": "स्लॉट पक्का होते ही सुरक्षित भुगतान करें। {h} घंटे पहले तक रद्द करने पर पैसे वापस।",
    " Missed visits are charged {p}% of the price.": " न आने पर कीमत का {p}% लिया जाएगा।",
    "Slot held for you": "स्लॉट आपके लिए रोका गया है", "Hold expired": "होल्ड का समय खत्म", "Confirming your payment": "भुगतान की पुष्टि हो रही है",
    "Nobody else can take this time while you pay.": "भुगतान के दौरान कोई और यह समय नहीं ले सकता।", "This time was released so others can book it.": "यह समय छोड़ दिया गया ताकि दूसरे बुक कर सकें।",
    "Your bank is talking to us — this takes a few seconds.": "आपका बैंक हमसे जुड़ रहा है — कुछ सेकंड लगेंगे।", "Deposit to hold it": "पक्का करने के लिए एडवांस", "To pay now": "अभी भुगतान",
    "At your visit": "आने पर", "Pay {x}": "{x} भुगतान करें", "I've paid — confirm my slot": "मैंने भुगतान कर दिया — स्लॉट पक्का करें", "Cancel and release this time": "रद्द करें और समय छोड़ें",
    "Pick a time again": "फिर से समय चुनें", "with {name}": "{name} के साथ", "Opening secure checkout…": "सुरक्षित भुगतान खुल रहा है…", "Encrypted": "एन्क्रिप्टेड",
    "Paid & confirmed": "भुगतान हो गया और पक्का", "Confirmed": "पक्का", "Cancelled": "रद्द", "Completed": "पूरा हुआ", "Package credit": "पैकेज क्रेडिट",
    "Confirmed · payment due": "पक्का · भुगतान बाकी", "Confirmed · deposit paid": "पक्का · एडवांस जमा", "Confirmed · payment being checked": "पक्का · भुगतान जाँचा जा रहा है",
    "Add to calendar": "कैलेंडर में जोड़ें", "Reschedule": "समय बदलें", "Directions": "रास्ता", "Join video call": "वीडियो कॉल से जुड़ें", "Save / share this pass": "पास सेव / शेयर करें",
    "Book another time": "दूसरा समय बुक करें", "You're booked, {name}!": "आपकी बुकिंग हो गई, {name}!", "Save this pass — it's your ticket.": "यह पास सेव करें — यही आपका टिकट है।",
    "Show this QR at check-in": "पहुँचने पर यह QR दिखाएँ", "Amount due": "बकाया राशि", "Paid": "भुगतान हुआ", "Price": "कीमत", "Pass credit": "पास क्रेडिट", "Paid by": "भुगतान",
    "Pay {x} now": "अभी {x} भुगतान करें", "I've paid": "मैंने भुगतान कर दिया", "Message {name} on WhatsApp": "{name} को व्हाट्सऐप करें", "Send my pass to {name}": "मेरा पास {name} को भेजें",
    "Paid {x} · at visit": "{x} जमा · बाकी आने पर", "{name} is checking your payment. Your slot is confirmed.": "{name} आपका भुगतान जाँच रहे हैं। आपका स्लॉट पक्का है।",
    "Today": "आज", "Share": "शेयर", "Cash-up": "हिसाब", "Clients": "ग्राहक", "Students": "छात्र", "Patients": "मरीज़",
    "Good morning": "सुप्रभात", "Good afternoon": "नमस्ते", "Good evening": "शुभ संध्या", "What do you need?": "क्या करना है?", "Block time": "समय ब्लॉक करें",
    "Fill empty slots": "खाली स्लॉट भरें", "Send reminders": "रिमाइंडर भेजें", "Swipe right → done & paid · swipe left → no-show · tap for more": "दाएँ स्वाइप → पूरा व भुगतान · बाएँ स्वाइप → नहीं आए · और के लिए टैप",
    "Upcoming": "आने वाले", "Setup": "सेटअप", "Cleared today": "आज की कमाई", "Booked via": "बुकिंग",
  },
  ml: {
    "Choose a service": "സേവനം തിരഞ്ഞെടുക്കുക", "Pick a day": "ദിവസം തിരഞ്ഞെടുക്കുക", "Pick a time": "സമയം തിരഞ്ഞെടുക്കുക", "All": "എല്ലാം", "Morning": "രാവിലെ", "Afternoon": "ഉച്ചയ്ക്ക്", "Evening": "വൈകുന്നേരം",
    "Fully booked on {day}.": "{day} പൂർണമായും ബുക്ക് ചെയ്തു.", "Your name": "നിങ്ങളുടെ പേര്", "WhatsApp number": "വാട്ട്‌സ്ആപ്പ് നമ്പർ", "Join the waitlist": "വെയിറ്റ്‌ലിസ്റ്റിൽ ചേരുക",
    "Tell me if a slot opens up": "സ്ലോട്ട് ഒഴിഞ്ഞാൽ അറിയിക്കുക", "Your details": "നിങ്ങളുടെ വിവരങ്ങൾ", "Seats": "സീറ്റുകൾ", "Full name": "മുഴുവൻ പേര്", "Free": "സൗജന്യം", "min": "മിനിറ്റ്",
    "Group of up to {n}": "{n} പേർ വരെ ഗ്രൂപ്പ്", "{n} sessions": "{n} സെഷനുകൾ", "Online": "ഓൺലൈൻ", "Home visit": "വീട്ടിൽ", "Save {x}": "{x} ലാഭിക്കൂ", "{p}% off last-minute": "അവസാന നിമിഷം {p}% കിഴിവ്",
    "{n} left": "{n} ബാക്കി", "Times in {tz} time.": "സമയം {tz} പ്രകാരം.", "Lock {when}": "{when} ഉറപ്പിക്കുക", "{x} deposit": "{x} അഡ്വാൻസ്", "& pay {x}": "& {x} അടയ്ക്കുക",
    "Locking your slot…": "സ്ലോട്ട് ഉറപ്പിക്കുന്നു…", "Pay at your appointment.": "അപ്പോയിന്റ്‌മെന്റിൽ പണം നൽകുക.",
    "{dep} deposit now to hold it, {rest} at your visit. The deposit is kept if you don't show up.": "ഇപ്പോൾ {dep} അഡ്വാൻസ്, ബാക്കി {rest} വരുമ്പോൾ. വന്നില്ലെങ്കിൽ അഡ്വാൻസ് തിരികെ ലഭിക്കില്ല.",
    "You'll pay securely right after locking your slot. Cancel up to {h} h before for a refund.": "സ്ലോട്ട് ഉറപ്പിച്ച ഉടൻ സുരക്ഷിതമായി പണം നൽകാം. {h} മണിക്കൂർ മുമ്പ് വരെ റദ്ദാക്കിയാൽ പണം തിരികെ.",
    " Missed visits are charged {p}% of the price.": " വരാതിരുന്നാൽ വിലയുടെ {p}% ഈടാക്കും.",
    "Slot held for you": "സ്ലോട്ട് നിങ്ങൾക്കായി മാറ്റിവച്ചു", "Hold expired": "സമയം കഴിഞ്ഞു", "Confirming your payment": "പേയ്‌മെന്റ് സ്ഥിരീകരിക്കുന്നു",
    "Nobody else can take this time while you pay.": "പണം നൽകുമ്പോൾ മറ്റാർക്കും ഈ സമയം എടുക്കാനാവില്ല.", "This time was released so others can book it.": "മറ്റുള്ളവർക്ക് ബുക്ക് ചെയ്യാൻ ഈ സമയം ഒഴിവാക്കി.",
    "Your bank is talking to us — this takes a few seconds.": "ബാങ്കുമായി ബന്ധപ്പെടുന്നു — കുറച്ച് സെക്കൻഡുകൾ.", "Deposit to hold it": "ഉറപ്പിക്കാൻ അഡ്വാൻസ്", "To pay now": "ഇപ്പോൾ നൽകേണ്ടത്",
    "At your visit": "വരുമ്പോൾ", "Pay {x}": "{x} അടയ്ക്കുക", "I've paid — confirm my slot": "പണം നൽകി — സ്ലോട്ട് ഉറപ്പിക്കുക", "Cancel and release this time": "റദ്ദാക്കി സമയം ഒഴിവാക്കുക",
    "Pick a time again": "വീണ്ടും സമയം തിരഞ്ഞെടുക്കുക", "with {name}": "{name} കൂടെ", "Opening secure checkout…": "സുരക്ഷിത പേയ്‌മെന്റ് തുറക്കുന്നു…", "Encrypted": "എൻക്രിപ്റ്റഡ്",
    "Paid & confirmed": "പണമടച്ചു, ഉറപ്പായി", "Confirmed": "ഉറപ്പായി", "Cancelled": "റദ്ദാക്കി", "Completed": "പൂർത്തിയായി", "Package credit": "പാക്കേജ് ക്രെഡിറ്റ്",
    "Confirmed · payment due": "ഉറപ്പായി · പണം ബാക്കി", "Confirmed · deposit paid": "ഉറപ്പായി · അഡ്വാൻസ് നൽകി", "Confirmed · payment being checked": "ഉറപ്പായി · പേയ്‌മെന്റ് പരിശോധിക്കുന്നു",
    "Add to calendar": "കലണ്ടറിൽ ചേർക്കുക", "Reschedule": "സമയം മാറ്റുക", "Directions": "വഴി", "Join video call": "വീഡിയോ കോളിൽ ചേരുക", "Save / share this pass": "പാസ് സേവ് / ഷെയർ ചെയ്യുക",
    "Book another time": "മറ്റൊരു സമയം ബുക്ക് ചെയ്യുക", "You're booked, {name}!": "ബുക്കിംഗ് ഉറപ്പായി, {name}!", "Save this pass — it's your ticket.": "ഈ പാസ് സേവ് ചെയ്യുക — ഇതാണ് നിങ്ങളുടെ ടിക്കറ്റ്.",
    "Show this QR at check-in": "എത്തുമ്പോൾ ഈ QR കാണിക്കുക", "Amount due": "നൽകാനുള്ള തുക", "Paid": "നൽകി", "Price": "വില", "Pass credit": "പാസ് ക്രെഡിറ്റ്", "Paid by": "പണമടച്ചത്",
    "Pay {x} now": "ഇപ്പോൾ {x} അടയ്ക്കുക", "I've paid": "ഞാൻ പണം നൽകി", "Message {name} on WhatsApp": "{name}-ന് വാട്ട്‌സ്ആപ്പ് ചെയ്യുക", "Send my pass to {name}": "എന്റെ പാസ് {name}-ന് അയയ്ക്കുക",
    "Paid {x} · at visit": "{x} നൽകി · ബാക്കി വരുമ്പോൾ", "{name} is checking your payment. Your slot is confirmed.": "{name} പേയ്‌മെന്റ് പരിശോധിക്കുന്നു. സ്ലോട്ട് ഉറപ്പാണ്.",
    "Today": "ഇന്ന്", "Share": "ഷെയർ", "Cash-up": "കണക്ക്", "Clients": "ക്ലയന്റുകൾ", "Students": "വിദ്യാർത്ഥികൾ", "Patients": "രോഗികൾ",
    "Good morning": "സുപ്രഭാതം", "Good afternoon": "നമസ്കാരം", "Good evening": "ശുഭ സന്ധ്യ", "What do you need?": "എന്താണ് വേണ്ടത്?", "Block time": "സമയം ബ്ലോക്ക് ചെയ്യുക",
    "Fill empty slots": "ഒഴിഞ്ഞ സ്ലോട്ടുകൾ നിറയ്ക്കുക", "Send reminders": "റിമൈൻഡറുകൾ അയയ്ക്കുക", "Swipe right → done & paid · swipe left → no-show · tap for more": "വലത്തേക്ക് → പൂർത്തിയായി · ഇടത്തേക്ക് → വന്നില്ല · കൂടുതലിന് ടാപ്പ്",
    "Upcoming": "വരാനിരിക്കുന്നവ", "Setup": "ക്രമീകരണം", "Cleared today": "ഇന്നത്തെ വരുമാനം", "Booked via": "ബുക്ക് ചെയ്തത്",
  },
};
Object.assign(I18N.ar, { "points": "نقطة", "stamps": "أختام", "Member": "عضو", "points to": "نقطة للوصول إلى", "unlocks": "يفتح", "Show this code at the desk": "اعرض هذا الرمز عند الاستقبال", "Claim": "استلم", "to go": "متبقية", "Spend your points": "استخدم نقاطك", "Earn {m}× points when you book {days} before {time}.": "اكسب {m}× نقاط عند الحجز أيام {days} قبل {time}.", "Become a member": "كن عضواً", "month": "شهر", "Join": "انضم", "Wallet": "المحفظة", "Top up and get more": "اشحن واحصل على المزيد", "Invite a friend — you both get points": "ادعُ صديقاً — تحصلان كلاكما على نقاط", "Part of Slot Circle — points travel to partner businesses.": "جزء من Slot Circle — نقاطك تعمل لدى الشركاء.", "earn points on every visit": "اكسب نقاطاً مع كل زيارة", "every {n}th visit free": "الزيارة رقم {n} مجاناً", "members get more": "الأعضاء يحصلون على المزيد", "off-peak": "خارج الذروة" });
Object.assign(I18N.hi, { "points": "पॉइंट", "stamps": "स्टैम्प", "Member": "सदस्य", "points to": "पॉइंट और,", "unlocks": "में मिलेगा", "Show this code at the desk": "यह कोड काउंटर पर दिखाएँ", "Claim": "लें", "to go": "बाकी", "Spend your points": "अपने पॉइंट इस्तेमाल करें", "Earn {m}× points when you book {days} before {time}.": "{days} को {time} से पहले बुक करें और {m}× पॉइंट पाएँ।", "Become a member": "सदस्य बनें", "month": "महीना", "Join": "जुड़ें", "Wallet": "वॉलेट", "Top up and get more": "टॉप-अप करें, ज़्यादा पाएँ", "Invite a friend — you both get points": "दोस्त को बुलाएँ — दोनों को पॉइंट", "Part of Slot Circle — points travel to partner businesses.": "Slot Circle का हिस्सा — पॉइंट पार्टनर दुकानों पर भी चलते हैं।", "earn points on every visit": "हर विज़िट पर पॉइंट कमाएँ", "every {n}th visit free": "हर {n}वीं विज़िट मुफ़्त", "members get more": "सदस्यों को ज़्यादा", "off-peak": "ऑफ़-पीक" });

Object.assign(I18N.ar, { "Hi": "مرحبا", "Book on WhatsApp": "احجز عبر واتساب" });
Object.assign(I18N.hi || {}, { "Hi": "नमस्ते", "Book on WhatsApp": "WhatsApp पर बुक करें" });
Object.assign(I18N.ar, { "Send me offers & reminders on WhatsApp": "أرسلوا لي العروض والتذكيرات على واتساب", "Welcome to {name}": "أهلاً بك في {name}", "What would you like to do?": "ماذا تود أن تفعل؟", "Check in": "تسجيل الوصول", "I have a booking": "لدي حجز", "Join VIP list": "انضم لقائمة VIP", "Offers on WhatsApp": "عروض على واتساب", "Book": "احجز", "My next visit": "زيارتي القادمة", "Join {name}'s VIP list": "انضم لقائمة VIP لدى {name}", "First to hear about open slots, offers and birthday treats. On WhatsApp, never spam. Leave any time.": "كن أول من يعرف عن المواعيد المتاحة والعروض وهدايا عيد الميلاد. على واتساب، بدون إزعاج. يمكنك المغادرة في أي وقت.", "Yes, add me": "نعم، أضفني", "You're on the list, {name}!": "أنت في القائمة يا {name}!", "Watch WhatsApp for your first treat.": "ترقّب أول هدية على واتساب.", "WhatsApp number you booked with": "رقم واتساب الذي حجزت به", "I'm here": "لقد وصلت", "No booking found around now for that number. You can book below.": "لا يوجد حجز قريب لهذا الرقم. يمكنك الحجز بالأسفل.", "You're checked in for {time}": "تم تسجيل وصولك لموعد {time}", "Tell {name} I'm here": "أخبر {name} أنني وصلت", "Open my pass": "افتح بطاقتي" });
Object.assign(I18N.hi, { "Send me offers & reminders on WhatsApp": "मुझे WhatsApp पर ऑफ़र और रिमाइंडर भेजें", "Welcome to {name}": "{name} में आपका स्वागत है", "What would you like to do?": "आप क्या करना चाहेंगे?", "Check in": "चेक इन", "I have a booking": "मेरी बुकिंग है", "Join VIP list": "VIP लिस्ट से जुड़ें", "Offers on WhatsApp": "WhatsApp पर ऑफ़र", "Book": "बुक करें", "My next visit": "मेरी अगली विज़िट", "Join {name}'s VIP list": "{name} की VIP लिस्ट से जुड़ें", "First to hear about open slots, offers and birthday treats. On WhatsApp, never spam. Leave any time.": "खाली स्लॉट, ऑफ़र और जन्मदिन के तोहफ़ों की ख़बर सबसे पहले। WhatsApp पर, कोई स्पैम नहीं। कभी भी छोड़ें।", "Yes, add me": "हाँ, मुझे जोड़ें", "You're on the list, {name}!": "आप लिस्ट में हैं, {name}!", "Watch WhatsApp for your first treat.": "अपने पहले तोहफ़े के लिए WhatsApp देखें।", "WhatsApp number you booked with": "बुकिंग वाला WhatsApp नंबर", "I'm here": "मैं आ गया/गई", "No booking found around now for that number. You can book below.": "इस नंबर पर अभी कोई बुकिंग नहीं मिली। नीचे बुक करें।", "You're checked in for {time}": "{time} के लिए आपका चेक इन हो गया", "Tell {name} I'm here": "{name} को बताएँ कि मैं आ गया/गई", "Open my pass": "मेरा पास खोलें" });

const t = (en, vars) => { let s = (I18N[LANG] || {})[en] || en; if (vars) for (const k in vars) s = s.split("{" + k + "}").join(vars[k]); return s; };
const langPicker = () => `<div class="langs" role="group" aria-label="Language">${Object.entries(LANGS).map(([k, v]) => `<button data-lang="${k}" class="${k === LANG ? "on" : ""}" lang="${k}">${v}</button>`).join("")}</div>`;
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-lang]"); if (!b) return; try { localStorage.setItem("slot_lang", b.dataset.lang); } catch {} location.reload(); });
// Theme: follows the phone, or the owner's choice.
const THEME_KEY = "slot_theme";
const themeMode = () => { try { return localStorage.getItem(THEME_KEY) || "auto"; } catch { return "auto"; } };
function applyTheme() { const m = themeMode(), dark = m === "dark" || (m === "auto" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute("content", dark ? "#0A110F" : "#0F3D33"); }
applyTheme(); try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme); } catch {}
function cycleTheme() { const order = ["auto", "dark", "light"], next = order[(order.indexOf(themeMode()) + 1) % 3]; try { localStorage.setItem(THEME_KEY, next); } catch {} applyTheme(); return next; }

const SKINS = {
  clinic:     { icon:"🩺", label:"Clinic / Doctor",   client:"Patient", clients:"Patients", session:"Consult",     cutoff:2,  hint:"Consultations, check-ups, therapy, physio" },
  tutor:      { icon:"🎓", label:"Tutor / Coach",     client:"Student", clients:"Students", session:"Class",       cutoff:4,  hint:"Music, dance, languages, fitness, exam prep" },
  salon:      { icon:"💇", label:"Salon / Wellness",  client:"Client",  clients:"Clients",  session:"Appointment", cutoff:24, hint:"Hair, beauty, spa, massage, nails" },
  studio:     { icon:"🪡", label:"Studio / Retail",   client:"Client",  clients:"Clients",  session:"Fitting",     cutoff:24, hint:"Bridal, tailoring, private shopping, photo" },
  consultant: { icon:"💼", label:"Consultant",        client:"Client",  clients:"Clients",  session:"Session",     cutoff:12, hint:"Legal, finance, career, business advice" },
  general:    { icon:"✨", label:"Something else",    client:"Client",  clients:"Clients",  session:"Session",     cutoff:4,  hint:"Any service sold by the hour" },
};
// The words a business uses for its people and sessions (a football academy has players, a clinic has patients).
const skinFor = (p) => { const base = SKINS[p && p.skin] || SKINS.general, t = p && p.crm && p.crm.playbook && p.crm.playbook.terms; return t ? { ...base, ...t } : base; };
const EXAMPLES = {
  clinic: "I'm Dr. Ananya. I take clinic consultations Monday to Saturday, 5 PM to 8:30 PM, 15 minutes each at ₹600. On Sundays I do online video consults 10 AM to 1 PM at ₹800.",
  tutor: "I teach Bharatanatyam Tuesday and Thursday evenings 5 to 7 PM, ₹1,500 per month, plus 1-on-1 lessons Saturday mornings at ₹600.",
  salon: "Haircuts weekdays 10am to 7pm, 45 minutes, AED 150. Bridal trials on weekends 10 to 6, 2 hours each, AED 500.",
  studio: "Private fittings Monday to Friday 11am to 8pm, 1 hour each, AED 300. Consultations Saturday 10am to 2pm, 30 minutes, free.",
  consultant: "Strategy calls online Monday to Thursday 9am to 5pm, 60 minutes at $150. 4 session package $500.",
  general: "Sessions Monday to Friday 9am to 6pm, 60 minutes, AED 200.",
};
const ERRORS = {
  not_enough_points:"Not enough points for that reward yet.", club_off:"This club is paused right now.", gift_not_paid:"This gift card goes live once the business confirms the payment.", gift_used:"This gift card has already been used.", gifts_off:"Gift cards aren't available here right now.", bad_amount:"Please choose an amount.", too_many:"Too many tries — please wait a little.",
  slot_taken:"Someone just took that slot. Please pick another time.",
  staff_taken:"That person just got booked at this time. Pick another time, or choose \"Any available\".",
  outside_hours:"That time is outside working hours.",
  slot_in_past:"That time has already passed.",
  name_required:"Please enter a name.",
  phone_required:"Please enter a valid WhatsApp number with country code.",
  service_not_found:"This service is no longer available.",
  provider_not_found:"This booking page doesn't exist.",
  too_far_ahead:"Please pick a date within the next 90 days.",
  past_cutoff:"It's too close to the start time to reschedule online. Please message the provider.",
  booking_not_active:"This booking can no longer be changed.",
  class_full:"That class just filled up. Please pick another time.",
  hold_expired:"Your hold ran out. Please pick the time again.",
};

// ================= helpers =================
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const digits = (s) => String(s || "").replace(/\D/g, "");
const money = (n, cur) => { try { return new Intl.NumberFormat(LOCALE, { style:"currency", currency:cur || "AED", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n || 0); } catch { return `${cur} ${n}`; } };
const initials = (name) => (name || "?").replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
const pad = (n) => String(n).padStart(2, "0");
const errMsg = (e) => { if (e && e.code === "23P01") return ERRORS.slot_taken; const m = (e && (e.message || e.error_description || e)) + ""; for (const k in ERRORS) if (m.includes(k)) return ERRORS[k]; return m || "Something went wrong."; };
const slugify = (s) => String(s || "").toLowerCase().replace(/^(dr|mr|mrs|ms|prof)\.?\s+/, "dr-").normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 30);
const minToHHMM = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const hhmmToMin = (s) => { const [h, m] = String(s).split(":").map(Number); return h * 60 + (m || 0); };
const origin = location.origin;
const base = () => location.href.split("#")[0];
const linkFor = (h) => HASH ? `${base()}#${h}` : `${origin}/${h}`;
const API_URL = (CFG.supabaseUrl || "https://dsppfznvcvvqucbgegfi.supabase.co") + "/functions/v1/slot-api";
// Payments: what the business asks for when someone books online.
const payPolicy = (p) => p.pay_policy || (p.payment_mode === "link" ? "full" : "venue");
// ---------- payment rules (mirrors _pay_rule / _due_now in the database) ----------
// options: visit = at the visit · deposit = part now · full = all now (optional saving) · after = receipt after the session.
// Reserved for card payments: card = card kept on file (charged only on a no-show) · plan = instalments · split = shared between players.
const PAY_OPTS = {
  visit: { i: "🏠", t: "Pay at the visit", s: "Nothing to pay now" },
  deposit: { i: "🔒", t: "Deposit now", s: "The rest at your visit" },
  full: { i: "⚡", t: "Pay now", s: "All done before you arrive" },
  after: { i: "🧾", t: "Pay after", s: "A receipt and pay link after your session" },
};
const ruleFromPolicy = (p) => p.pay_policy === "full" ? { options: ["full"] } : p.pay_policy === "deposit" ? { options: ["deposit"], deposit: { type: "pct", value: p.deposit_pct || 20 } } : { options: ["visit"] };
const payRule = (p, svc) => { const r = (svc && svc.pay_rules) || (p && p.pay_rules) || ruleFromPolicy(p || {});
  const options = (Array.isArray(r.options) ? r.options : []).filter((o) => PAY_OPTS[o]);
  return { options: options.length ? options : ["visit"], deposit: r.deposit && r.deposit.value ? { type: r.deposit.type === "fixed" ? "fixed" : "pct", value: Number(r.deposit.value) } : { type: "pct", value: (p && p.deposit_pct) || 20 },
    full_discount_pct: Math.max(0, Math.min(50, Number(r.full_discount_pct) || 0)) }; };
// What clients can actually choose today: upfront options wait until the business can take money online.
const liveRule = (p, svc) => { const r = payRule(p, svc); if (p && p.payment_mode !== "link") { r.options = r.options.filter((o) => o !== "full" && o !== "deposit"); if (!r.options.length) r.options = ["visit"]; } return r; };
const priceFor = (rule, opt, amount) => opt === "full" && rule.full_discount_pct > 0 && amount > 0 ? Math.round(amount * (100 - rule.full_discount_pct)) / 100 : amount;
const dueNow = (rule, opt, amount) => { const a = Number(amount) || 0; if (a <= 0) return 0; if (opt === "full") return a;
  if (opt === "deposit") return Math.min(a, Math.max(1, rule.deposit.type === "fixed" ? rule.deposit.value : Math.round(a * rule.deposit.value) / 100)); return 0; };
// The older single setting, kept in step with the first option for everything that still reads it.
const policyOf = (rule) => ({ pay_policy: rule.options[0] === "full" ? "full" : rule.options[0] === "deposit" ? "deposit" : "venue", deposit_pct: rule.deposit.type === "pct" ? Math.round(rule.deposit.value) : 20 });
const depositFor = (p, amount, svc, opt) => { const r = liveRule(p, svc); return dueNow(r, opt || r.options[0], amount); };
const leftToPay = (b) => Math.max(0, (Number(b.amount) || 0) - (Number(b.prepaid) || 0));
const GW_NOTE = { stripe: "Apple Pay · Google Pay · cards", razorpay: "UPI · cards · netbanking", upi: "Any UPI app", link: "Secure payment page", demo: "Demo — no real money moves" };
const refLink = (h, ref) => HASH ? linkFor(h) : `${origin}/${h}?ref=${ref}`;
const passLink = (id) => HASH ? `${base()}#p-${id}` : `${origin}/p/${id}`;
const waLink = (phone, text) => `https://wa.me/${digits(phone)}?text=${encodeURIComponent(text)}`;
const waShare = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;
const firstName = (n) => String(n || "").replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, "").split(/\s+/)[0];
// A business name ("Dubai Stars Football Academy") is not a person: don't greet it by its first word.
const isBizName = (n) => /\b(academy|studio|studios|clinic|salon|centre|center|club|spa|school|institute|lounge|gym|fitness|llc|ltd|fze|co|group|house|bar|barbers?|dental|hospital|lab|labs|team|&)\b/i.test(String(n || "")) || String(n || "").trim().split(/\s+/).length > 3;
const hiName = (n) => isBizName(n) ? "" : firstName(n);
let toastTimer;
function toast(msg) { const t = document.getElementById("toast"); t.textContent = msg; t.classList.remove("act"); t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2800); }
async function copy(text, done = "Copied") { try { await navigator.clipboard.writeText(text); toast(done); } catch { sheet(`<h3>Copy this</h3><textarea class="input" rows="5" readonly onclick="this.select()">${esc(text)}</textarea>`); } }

// ---------- time zones ----------
function partsInTz(date, tz) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", weekday:"short" });
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  return { y:+p.year, m:+p.month, d:+p.day, h:+p.hour % 24, mi:+p.minute, wd: WEEKDAYS.indexOf(p.weekday) };
}
function zonedToUtc(y, m, d, mins, tz) {
  const guess = Date.UTC(y, m - 1, d, Math.floor(mins / 60), mins % 60);
  const off = (t) => { const p = partsInTz(new Date(t), tz); return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - t; };
  let t = guess - off(guess); t = guess - off(t);
  return new Date(t);
}
const fmtTime = (date, tz) => new Intl.DateTimeFormat(LOCALE, { timeZone: tz, hour:"numeric", minute:"2-digit" }).format(new Date(date));
const fmtDate = (date, tz, opts = { weekday:"long", day:"numeric", month:"long" }) => new Intl.DateTimeFormat(LOCALE, { timeZone: tz, ...opts }).format(new Date(date));
const dayKey = (p) => `${p.y}-${pad(p.m)}-${pad(p.d)}`;
const todayIn = (tz) => dayKey(partsInTz(new Date(), tz));
function addDays(key, n) { const [y, m, d] = key.split("-").map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; }
const keyToUtc = (key, mins, tz) => { const [y, m, d] = key.split("-").map(Number); return zonedToUtc(y, m, d, mins, tz); };
const dayBoundsUtc = (key, tz) => [keyToUtc(key, 0, tz), keyToUtc(addDays(key, 1), 0, tz)];
const weekdayOf = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
const minsOfDay = (date, tz) => { const p = partsInTz(new Date(date), tz); return p.h * 60 + p.mi; };
function countdown(start, end) {
  const now = Date.now(), s = +new Date(start), e = +new Date(end);
  if (now >= e) return "Ended";
  if (now >= s) return "Happening now";
  let m = Math.round((s - now) / 60000);
  if (m < 60) return `Starts in ${m} min`;
  const h = Math.floor(m / 60); if (h < 24) return `Starts in ${h} h ${m % 60} min`;
  const d = Math.floor(h / 24); return `Starts in ${d} day${d > 1 ? "s" : ""}${h % 24 ? ` ${h % 24} h` : ""}`;
}

// ---------- slots ----------
// A service can be limited to some weekdays ("home tuition on Saturdays") via service.days.
const onDay = (service, wd) => !service || !Array.isArray(service.days) || !service.days.length || service.days.includes(wd);
const hoursFor = (hours, service, wd) => onDay(service, wd) ? hours.filter((h) => h.weekday === wd && (!h.service_id || !service || h.service_id === service.id)) : [];
// Time kept free around a booking: the usual break, plus travel when it's a visit to the client.
const svcDays = (d) => Array.isArray(d) && d.length && d.length < 7 ? [...new Set(d.map(Number))].sort() : null;
// Weekday chips for a service: none picked = every open day.
const dayChips = (days, i) => { const on = svcDays(days) || [];
  return `<div class="chips daychips" style="margin-top:6px"><button type="button" class="chipb ${on.length ? "" : "on"}" data-sd="${i}:all">Every day</button>${[1,2,3,4,5,6,0].map((wd) => `<button type="button" class="chipb ${on.includes(wd) ? "on" : ""}" data-sd="${i}:${wd}">${WEEKDAYS[wd].slice(0, 3)}</button>`).join("")}</div>`; };
const bindDayChips = (root, list, redraw) => root.querySelectorAll("[data-sd]").forEach((b) => b.onclick = () => {
  const [i, v] = b.dataset.sd.split(":"), s = list[+i]; if (!s) return;
  if (v === "all") s.days = null; else { const set = new Set(svcDays(s.days) || []); set.has(+v) ? set.delete(+v) : set.add(+v); s.days = svcDays([...set]); }
  redraw(); });
const WHERE = { venue: ["🏠", "At my place"], home: ["🚗", "I go to them"], online: ["🎥", "Online"] };
const whereLabel = (svc) => { const w = WHERE[svc.mode] || WHERE.venue, d = svcDays(svc.days); return `${w[0]} ${w[1]}${d ? " · " + d.map((x) => WEEKDAYS[x]).join(" ") : ""}`; };
// Where and on which days one service happens — a small sheet, so the row stays light on a phone.
function whereSheet(svc, onDone) {
  const draw = () => { m.el.querySelector(".stack").innerHTML = `<h3>${esc(svc.name || "This service")}</h3>
    <div class="onb-q" style="margin-top:4px">Where does it happen?</div>
    <div class="wz-opts">${Object.entries(WHERE).map(([k, [i, l]]) => `<button class="wz-opt ${svc.mode === k ? "picked" : ""}" data-wm="${k}"><i>${i}</i><span><b>${l}</b><small>${{ venue: "Clients come to you", home: "You travel to the client — Slot asks for the address", online: "A video call link goes on every booking" }[k]}</small></span><em>${svc.mode === k ? "✓" : ""}</em></button>`).join("")}</div>
    <div class="onb-q">Which days?</div>${dayChips(svc.days, 0)}
    <p class="tiny faint">E.g. lessons at your place Mon–Wed, visits on Thursdays and Saturdays.</p>
    <button class="btn block" id="whok">Done</button>`;
    m.el.querySelectorAll("[data-wm]").forEach((b) => b.onclick = () => { svc.mode = b.dataset.wm; draw(); });
    bindDayChips(m.el, [svc], draw);
    m.el.querySelector("#whok").onclick = () => m.close(); };
  const m = sheet("", { onClose: onDone }); draw();
}
// ---------- phone entry & in-app browsers ----------
// Country calling code for a business: from its country, else its currency.
const DIAL = { AE: "971", SA: "966", QA: "974", KW: "965", OM: "968", BH: "973", IN: "91", GB: "44", US: "1", SG: "65", NG: "234", KE: "254", ZA: "27", GH: "233" };
const DIAL_BY_CUR = { AED: "971", SAR: "966", QAR: "974", KWD: "965", OMR: "968", BHD: "973", INR: "91", GBP: "44", USD: "1", SGD: "65", NGN: "234", KES: "254", ZAR: "27", GHS: "233" };
const dialFor = (p) => (p && (DIAL[p.country] || DIAL_BY_CUR[p.currency])) || "";
// "050 123 4567" typed on a Dubai business page becomes 971501234567; a full international number is kept as typed.
function normPhone(raw, dial) {
  const s = String(raw || "").trim(); let d = digits(s);
  if (!d) return "";
  if (s.startsWith("+")) return d;
  if (d.startsWith("00")) return d.slice(2);
  if (dial && d.startsWith(dial) && d.length > dial.length + 6) return d;
  if (dial && d.startsWith("0")) return dial + d.replace(/^0+/, "");
  if (dial && d.length <= 10) return dial + d;
  return d;
}
// Who this phone belongs to, remembered across every Slot business (shown in the form, always editable).
const myContact = () => { try { return JSON.parse(localStorage.getItem("slot_contact") || "null") || {}; } catch { return {}; } };
const saveContact = (name, phone) => { try { localStorage.setItem("slot_contact", JSON.stringify({ name, phone })); } catch {} };
// Instagram, Facebook, WhatsApp, TikTok and Snapchat open links in their own browser, where Apple Pay is often unavailable.
const IN_APP = (() => { const ua = navigator.userAgent || ""; return /Instagram/i.test(ua) ? "Instagram" : /FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(ua) ? "Facebook" : /WhatsApp/i.test(ua) ? "WhatsApp" : /musical_ly|Bytedance|TikTok/i.test(ua) ? "TikTok" : /Snapchat/i.test(ua) ? "Snapchat" : ""; })();
const IS_IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const openOutside = (url) => IS_IOS ? "x-safari-" + url : `intent://${url.replace(/^https?:\/\//, "")}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`;
const savedAddr = (h) => { try { return localStorage.getItem("slot_addr_" + h) || ""; } catch { return ""; } };
const saveAddr = (h, a) => { try { localStorage.setItem("slot_addr_" + h, a); } catch {} };
const isVisit = (svc) => !!svc && svc.mode === "home";
const gapFor = (p, svc) => (p && p.buffer_min || 0) + (isVisit(svc) ? (p && p.travel_min || 0) : 0);
// Inventory check, mirrored from the engine: 1-on-1 offers need the provider free; a class shares time only with its own seats.
// `busy` items: { starts_at, ends_at, service_id?, exclusive?, seats? }. Returns seats left (0 = not bookable).
function seatsLeft(service, start, end, busy, pd, travelMs = 0) {
  const cap = service.capacity || 1; let taken = 0;
  for (const b of busy) {
    const bs = +new Date(b.starts_at), be = +new Date(b.ends_at), g = pd + (!isVisit(service) && b.mode === "home" ? travelMs : 0);
    if (!(+start < be + g && +end > bs - g)) continue;
    const sameSession = cap > 1 && b.service_id === service.id && bs === +start && b.exclusive === false;
    if (!sameSession) return 0;
    taken += b.seats || 1;
  }
  return Math.max(0, cap - taken);
}
// ---------- teams ----------
// A person can take a service when it's on their list (no list = everything) and they're working then (own hours, else the business hours).
const canDo = (st, svc) => !!st && st.active !== false && st.bookable !== false && (!st.service_ids || !st.service_ids.length || st.service_ids.includes(svc.id));
const onShift = (st, wd, mins, dur) => !st.hours || !st.hours.length || st.hours.some((h) => h.weekday === wd && mins >= hhmmToMin(h.start_time) && mins + dur <= hhmmToMin(h.end_time));
const teamFor = (team, svc) => (team || []).filter((st) => canDo(st, svc));
const STAFF_COLORS = ["#0E9F6E", "#4C6EF5", "#E8590C", "#AE3EC9", "#1098AD", "#D6336C", "#5C940D", "#F08C00"];
const staffColor = (st, i = 0) => (st && st.color) || STAFF_COLORS[i % STAFF_COLORS.length];
const staffDot = (st, i) => `<i class="sdot" style="background:${esc(staffColor(st, i))}">${esc(initials(st.name))}</i>`;
function computeSlots({ key, hours, service, busy, tz, buffer, excludeRange, travel = 0, services = null, team = null, staffId = null }) {
  if (isVisit(service)) buffer = (buffer || 0) + travel;
  if (services) busy = busy.map((b) => b.mode ? b : { ...b, mode: (services.find((x) => x.id === b.service_id) || {}).mode });
  const wd = weekdayOf(key), dur = service.duration_min, step = dur + (buffer || 0);
  const now = Date.now() + 15 * 60000, pd = (buffer || 0) * 60000;
  let excluded = false;
  const blocked = busy.filter((b) => { if (!excluded && excludeRange && +new Date(b.starts_at) === +new Date(excludeRange[0]) && +new Date(b.ends_at) === +new Date(excludeRange[1])) { excluded = true; return false; } return true; });
  const seen = new Set(), out = [];
  for (const w of hoursFor(hours, service, wd).sort((a, b) => hhmmToMin(a.start_time) - hhmmToMin(b.start_time))) {
    const s = hhmmToMin(w.start_time), e = hhmmToMin(w.end_time);
    for (let t = s; t + dur <= e; t += step) {
      if (seen.has(t)) continue;
      const start = keyToUtc(key, t, tz), end = new Date(+start + dur * 60000);
      if (+start < now) continue;
      let left, free = null;
      const crew = team && team.length ? teamFor(team, service).filter((x) => !staffId || x.id === staffId) : null;
      if (crew) {
        if (!crew.length) continue;
        const session = (service.capacity || 1) > 1 && blocked.find((b) => b.service_id === service.id && +new Date(b.starts_at) === +start);
        if (session) { if (staffId && session.staff_id && session.staff_id !== staffId) continue; left = seatsLeft(service, start, end, blocked.filter((b) => !b.staff_id || b.staff_id === session.staff_id), pd, travel * 60000); free = session.staff_id ? [session.staff_id] : []; }
        else { free = crew.filter((x) => onShift(x, wd, t, dur) && seatsLeft(service, start, end, blocked.filter((b) => !b.staff_id || b.staff_id === x.id), pd, travel * 60000) > 0).map((x) => x.id); left = free.length ? (service.capacity || 1) : 0; }
      } else left = seatsLeft(service, start, end, blocked, pd, travel * 60000);
      if (!left) continue;
      seen.add(t); out.push({ start, end, mins: t, label: minToHHMM(t), left, staff: free });
    }
  }
  return out.sort((a, b) => a.mins - b.mins);
}
// Last-minute yield pricing, mirrored from the engine.
function priceAt(service, start) {
  if (service.sessions === 1 && service.lastminute_pct > 0 && +new Date(start) - Date.now() <= service.lastminute_hours * 3600000)
    return { price: Math.round(service.price * (100 - service.lastminute_pct)) / 100, pct: service.lastminute_pct };
  return { price: service.price, pct: 0 };
}
// Where did this client come from? (?ref=ig, utm_source, or the page that sent them)
const CHANNELS = { web:"Web", whatsapp:"WhatsApp", instagram:"Instagram", google:"Google", linkedin:"LinkedIn", facebook:"Facebook", tiktok:"TikTok", walkin:"Walk-in", api:"API", agent:"AI assistant", other:"Other" };
const CH_ICON = { web:"🌐", whatsapp:"💬", instagram:"📸", google:"🔎", linkedin:"💼", facebook:"📘", tiktok:"🎵", walkin:"🚶", api:"🔌", agent:"🤖", other:"•" };
const CHANNEL = (() => {
  const map = { ig:"instagram", instagram:"instagram", insta:"instagram", wa:"whatsapp", whatsapp:"whatsapp", li:"linkedin", linkedin:"linkedin", g:"google", google:"google", gbp:"google", maps:"google", agent:"agent", ai:"agent", qr:"walkin", walkin:"walkin", nfc:"walkin", tap:"walkin", fb:"facebook", facebook:"facebook", tt:"tiktok", tiktok:"tiktok" };
  try {
    const q = new URLSearchParams(location.search || location.hash.split("?")[1] || ""), r = (q.get("ref") || q.get("utm_source") || "").toLowerCase();
    let ch = map[r];
    if (!ch) { const d = document.referrer; ch = /instagram\./.test(d) ? "instagram" : /linkedin\.|lnkd\.in/.test(d) ? "linkedin" : /google\./.test(d) ? "google" : /whatsapp\.|wa\.me/.test(d) ? "whatsapp" : /facebook\.|fb\.me/.test(d) ? "facebook" : /tiktok\./.test(d) ? "tiktok" : null; }
    if (ch) sessionStorage.setItem("slot_ch", ch);
    return sessionStorage.getItem("slot_ch") || "web";
  } catch { return "web"; }
})();
const ARRIVE = (() => { try { return (new URLSearchParams(location.search || location.hash.split("?")[1] || "").get("ref") || "").toLowerCase().match(/^(nfc|qr|tap)$/)?.[1] || ""; } catch { return ""; } })();
const daypart = (mins) => mins < 720 ? "morning" : mins < 1020 ? "afternoon" : "evening";
function unionMinutes(wins) {
  const iv = wins.map((w) => [hhmmToMin(w.start_time), hhmmToMin(w.end_time)]).sort((a, b) => a[0] - b[0]);
  let total = 0, cur = null;
  for (const [s, e] of iv) { if (!cur || s > cur[1]) { if (cur) total += cur[1] - cur[0]; cur = [s, e]; } else cur[1] = Math.max(cur[1], e); }
  return total + (cur ? cur[1] - cur[0] : 0);
}

// ---------- QR, calendar, images ----------
function qrSvg(text, size = 160, dark = "#10201C", light = "#fff") {
  if (!window.SlotQR) return "";
  const q = window.SlotQR(text), n = q.n, pq = 2; let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.dark(r, c)) d += `M${c + pq},${r + pq}h1v1h-1z`;
  return `<svg class="qr" width="${size}" height="${size}" viewBox="0 0 ${n + pq * 2} ${n + pq * 2}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
}
function drawQR(ctx, text, x, y, size) {
  if (!window.SlotQR) return;
  const q = window.SlotQR(text), n = q.n + 4, cell = size / n;
  ctx.fillStyle = "#fff"; ctx.fillRect(x, y, size, size); ctx.fillStyle = "#10201C";
  for (let r = 0; r < q.n; r++) for (let c = 0; c < q.n; c++) if (q.dark(r, c)) ctx.fillRect(Math.floor(x + (c + 2) * cell), Math.floor(y + (r + 2) * cell), Math.ceil(cell), Math.ceil(cell));
}
function wrapText(ctx, text, x, y, maxW, lh) {
  const words = String(text).split(" "); let line = "", yy = y;
  for (const w of words) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  if (line) ctx.fillText(line, x, yy); return yy + lh;
}
const FONT_D = "'Bricolage Grotesque', system-ui, sans-serif", FONT_B = "Inter, system-ui, sans-serif";
function gcalLink({ title, start, end, details, location }) {
  const f = (d) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${f(start)}/${f(end)}&details=${encodeURIComponent(details || "")}&location=${encodeURIComponent(location || "")}`;
}
function icsUrl({ title, start, end, description, location }) {
  const f = (d) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const body = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Slot//EN","BEGIN:VEVENT",`UID:${+new Date(start)}@slot`,`DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(start)}`,`DTEND:${f(end)}`,`SUMMARY:${title}`, location ? `LOCATION:${location}` : "", `DESCRIPTION:${(description || "").replace(/\n/g, "\\n")}`,
    "BEGIN:VALARM","TRIGGER:-PT2H","ACTION:DISPLAY","DESCRIPTION:Reminder","END:VALARM","END:VEVENT","END:VCALENDAR"].filter(Boolean).join("\r\n");
  return URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
}
const mapsFor = (p) => p.maps_url || (p.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.location)}` : "");

// ---------- bottom sheet ----------
function sheet(html, { onClose } = {}) {
  const wrap = document.createElement("div"); wrap.className = "sheet-wrap";
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><button class="x sheet-x" aria-label="Close">✕</button><div class="stack">${html}</div></div>`;
  document.body.appendChild(wrap); document.body.style.overflow = "hidden";
  requestAnimationFrame(() => wrap.classList.add("open"));
  const close = () => { wrap.classList.remove("open"); document.body.style.overflow = ""; setTimeout(() => wrap.remove(), 220); onClose && onClose(); };
  wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
  wrap.querySelector(".sheet-x").onclick = close;
  return { el: wrap.querySelector(".sheet"), close };
}

// ---------- WhatsApp preview: the customer's chat, drawn the way WhatsApp draws it ----------
// ask(text) -> { text, ui } (the assistant's reply)   flow(req) -> next screen of the booking form (see slotFlow in brain.js)
function pickSlot({ p, service, hours, busy, excludeRange, title = "Pick a new time", team = null, staffId = null }) {
  return new Promise((resolve) => {
    const tz = p.timezone, days = Array.from({ length: 21 }, (_, i) => addDays(todayIn(tz), i));
    const slotsOn = (k) => computeSlots({ key: k, hours, service, busy, tz, buffer: p.buffer_min, excludeRange, travel: p.travel_min || 0, team, staffId });
    let day = days.find((k) => slotsOn(k).length) || days[0], chosen = null;
    const s = sheet(`<h3>${esc(title)}</h3><div id="pk"></div>`, { onClose: () => resolve(chosen) });
    const draw = () => {
      const sl = slotsOn(day);
      s.el.querySelector("#pk").innerHTML = `<div class="stack">${dayStrip(days, day, tz, (k) => hoursFor(hours, service, weekdayOf(k)).length)}
        ${sl.length ? `<div class="slots">${sl.map((x) => `<button class="slot" data-t="${+x.start}">${fmtTime(x.start, tz)}</button>`).join("")}</div>` : `<div class="card empty">No open times this day.</div>`}</div>`;
      s.el.querySelectorAll("[data-day]").forEach((b) => b.onclick = () => { day = b.dataset.day; draw(); });
      s.el.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => { chosen = new Date(+b.dataset.t); s.close(); });
      const on = s.el.querySelector(".day.on"); if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
    };
    draw();
  });
}
function dayStrip(days, current, tz, isOpen) {
  const today = todayIn(tz);
  return `<div class="days">${days.map((k) => { const wd = weekdayOf(k), d = +k.split("-")[2];
    return `<button class="day ${k === current ? "on" : ""} ${isOpen(k) ? "" : "off"}" data-day="${k}"><small>${k === today ? t("Today") : LANG === "en" ? WEEKDAYS[wd] : new Intl.DateTimeFormat(LOCALE, { weekday: "short", timeZone: "UTC" }).format(new Date(k + "T12:00:00Z"))}</small><b>${d}</b></button>`; }).join("")}</div>`;
}

// ================= Club: the membership economy (shared by owner, storefront and pass) =================
const CLUB_BRICKS = [ // key, icon, name, what it does
  ["points", "✦", "Points", "Earn on every visit"],
  ["tiers", "◆", "Tiers", "Grades that unlock privileges"],
  ["rewards", "🎁", "Rewards", "Burn points on treats"],
  ["offpeak", "⚡", "Off-peak boost", "Extra points for quiet hours"],
  ["stamps", "●", "Stamp card", "Every Nth visit free"],
  ["plans", "♛", "Membership plans", "Monthly subscriptions"],
  ["wallet", "💳", "Prepaid wallet", "Top up, get bonus value"],
  ["referral", "🤝", "Give & get", "Friends bring friends"],
  ["birthday", "🎂", "Birthday gift", "Points in their birthday week"],
  ["gifts", "🎁", "Gift cards", "Sold on your page, spent as credit"],
  ["circle", "◎", "Slot Circle", "Points that travel to partner businesses"],
];
const CLUB_RECIPES = [ // key, name, line, bricks
  ["rewards", "Points & tiers", "Earn, climb, unlock. Best for salons, spas and studios.", ["points", "tiers", "rewards", "offpeak", "birthday", "gifts"]],
  ["membership", "Membership club", "Monthly plans with included sessions. Best for clinics, coaches and gyms.", ["plans", "wallet", "tiers", "referral", "points", "rewards", "gifts"]],
  ["stamps", "Stamp card", "Simple and loved. Every 6th visit free.", ["stamps", "referral", "birthday", "gifts"]],
  ["everything", "The full club", "Every brick switched on. Tune it later.", ["points", "tiers", "rewards", "offpeak", "stamps", "plans", "wallet", "referral", "birthday", "gifts"]],
];
const RECIPE_FOR = { salon: "rewards", studio: "rewards", clinic: "membership", tutor: "membership", consultant: "membership", general: "stamps" };
function defaultClub(p, recipe) {
  const cur = p.currency || "AED", inr = cur === "INR", rate = inr ? 0.1 : 1, k = inr ? 10 : 1, m = (n) => money(n * k, cur);
  const on = new Set((CLUB_RECIPES.find((r) => r[0] === recipe) || CLUB_RECIPES[0])[3]);
  const name = `${firstName(p.display_name) || "My"} ${p.skin === "clinic" ? "Care" : "Club"}`.replace(/^(Dr\.?)\s/i, "");
  return { on: true, name, recipe,
    points: { on: on.has("points"), rate, welcome: 50 },
    tiers: { on: on.has("tiers"), list: [
      { id: "t0", name: "Member", min: 0, perks: [inr ? "Earn 1 point per ₹10 spent" : `Earn 1 point per ${cur} spent`, "Birthday gift every year"] },
      { id: "t1", name: "Silver", min: 1000, perks: ["5% off every visit", "Book 7 days before everyone else"] },
      { id: "t2", name: "Gold", min: 3000, perks: ["10% off every visit", "No deposit needed", "A free add-on every month"] },
      { id: "t3", name: "Icon", min: 8000, perks: ["15% off everything", "Priority and late-hour slots", "Bring a friend free, twice a year"] } ] },
    rewards: { on: on.has("rewards"), list: [
      { id: "r1", icon: "🎁", title: "Free add-on treatment", cost: 300 },
      { id: "r2", icon: "🏷", title: `${m(50)} off your next visit`, cost: 500 },
      { id: "r3", icon: "✨", title: "A free session", cost: 2000 } ] },
    offpeak: { on: on.has("offpeak"), mult: 2, days: [1, 2, 3, 4], before: 960 },
    stamps: { on: on.has("stamps"), every: 6, reward: "Your next visit free" },
    plans: { on: on.has("plans"), list: [
      { id: "p1", name: "Monthly", price: 399 * k, credits: 4, perks: ["4 sessions every month", "Member price on everything else", "Free rescheduling"] },
      { id: "p2", name: "Unlimited", price: 799 * k, credits: 0, perks: ["Unlimited sessions", "Priority booking", "Guest pass every month"] } ] },
    wallet: { on: on.has("wallet"), packs: [{ pay: 500 * k, get: 550 * k }, { pay: 1000 * k, get: 1150 * k }] },
    referral: { on: on.has("referral"), give: 200, get: 200 },
    birthday: { on: on.has("birthday"), pts: 200 },
    gifts: { on: on.has("gifts"), amounts: [100 * k, 250 * k, 500 * k] },
    circle: { on: false } };
}
function tierOf(club, tp) {
  const list = (club.tiers && club.tiers.on ? club.tiers.list : []).slice().sort((a, z) => a.min - z.min);
  if (!list.length) return { tier: null, next: null, idx: 0, pct: 0 };
  let idx = 0; list.forEach((t, i) => { if (tp >= t.min) idx = i; });
  const tier = list[idx], next = list[idx + 1] || null;
  return { tier, next, idx, pct: next ? Math.min(100, Math.round((tp - tier.min) / Math.max(1, next.min - tier.min) * 100)) : 100, list };
}
// The member card: a liquid, tier-coloured card. data = { club, biz, name, points, tp, cash, stamps, plan, cur }
function clubCardHtml(d, cls = "") {
  const T = tierOf(d.club, d.tp || 0), ti = T.tier ? Math.min(3, T.idx) : 0;
  return `<div class="mcard t${ti} ${cls}"><div class="mc-sheen"></div><div class="mc-blob"></div>
    <div class="mc-top"><span class="mc-club">${esc(d.club.name || "Club")}</span><span class="mc-tier">${esc(T.tier ? T.tier.name : d.plan ? d.plan : "Member")}</span></div>
    <div class="mc-mid">${d.club.points && d.club.points.on ? `<b>${Math.floor(d.points || 0).toLocaleString(LOCALE)}</b><small>${t("points")}</small>` : d.club.stamps && d.club.stamps.on ? `<b>${d.stamps || 0}/${d.club.stamps.every}</b><small>${t("stamps")}</small>` : `<b>${esc(d.plan || t("Member"))}</b>`}</div>
    <div class="mc-bot"><span>${esc(d.name || "")}</span><span>${esc(d.biz || "")}</span></div>
    ${T.next ? `<div class="mc-bar"><i style="width:${T.pct}%"></i></div>` : ""}</div>`;
}
const isOffpeak = (club, start, tz) => { if (!club || !club.on || !club.points || !club.points.on || !club.offpeak || !club.offpeak.on) return false;
  const k = dayKey(partsInTz(new Date(start), tz)); return (club.offpeak.days || []).includes(weekdayOf(k)) && minsOfDay(new Date(start).toISOString(), tz) < (club.offpeak.before ?? 960); };
function demoClubEarn(s, b, when) {
  const c = s.provider.club; if (!c || !c.on || b.is_block || digits(b.client_phone).length < 8) return;
  s.club_ledger = s.club_ledger || []; if (s.club_ledger.some((l) => l.booking_id === b.id)) return;
  const ts = when || new Date().toISOString();
  const add = (o) => s.club_ledger.push({ id: "l" + Math.random().toString(36).slice(2, 10), phone: b.client_phone, unit: "pts", note: null, created_at: ts, ...o });
  if (c.points && c.points.on) {
    const mult = isOffpeak(c, b.starts_at, s.provider.timezone) ? Math.max(1, Math.min(5, c.offpeak.mult || 2)) : 1;
    if (!s.club_ledger.some((l) => l.phone === b.client_phone && l.kind === "welcome") && c.points.welcome > 0) add({ delta: c.points.welcome, kind: "welcome", note: "Welcome to the club" });
    const pts = Math.floor((Number(b.amount) || 0) * (c.points.rate ?? 1) * mult); if (pts > 0) add({ delta: pts, kind: "earn", note: mult > 1 ? `${mult}× off-peak` : null, booking_id: b.id });
  }
  if (c.stamps && c.stamps.on) add({ delta: 1, unit: "stamp", kind: "stamp", booking_id: b.id });
}
function demoMember(s, phone) {
  const L = (s.club_ledger || []).filter((l) => l.phone === phone), sum = (u, f = () => true) => L.filter((l) => l.unit === u && f(l)).reduce((a, l) => a + Number(l.delta), 0);
  const cl = (s.clients || []).find((c) => c.phone === phone) || {};
  return { points: sum("pts"), tier_points: sum("pts", (l) => l.delta > 0 && +new Date(l.created_at) > Date.now() - 365 * 86400000), cash: sum("cash"), stamps: sum("stamp"),
    plan: cl.club_plan && (!cl.plan_until || cl.plan_until >= new Date().toISOString().slice(0, 10)) ? cl.club_plan : null, plan_until: cl.plan_until || null,
    claims: (s.club_redemptions || []).filter((r) => r.phone === phone && r.status === "ready").map((r) => ({ id: r.id, title: r.title, code: r.code, created_at: r.created_at })),
    history: L.slice().sort((a, z) => z.created_at.localeCompare(a.created_at)).slice(0, 12) };
}
function initDemoClub(s) {
  s.provider.club = defaultClub(s.provider, "everything"); s.provider.club.name = "Maya Circle";
  s.club_ledger = []; s.club_redemptions = [];
  s.bookings.filter((b) => b.status === "completed").sort((a, z) => a.starts_at.localeCompare(z.starts_at)).forEach((b) => demoClubEarn(s, b, b.starts_at));
  const f = s.bookings.find((b) => b.client_phone === "971509991111");
  if (f) { s.club_ledger.push({ id: "lx1", phone: f.client_phone, unit: "pts", delta: 2600, kind: "bonus", note: "Moved from paper card", created_at: new Date(Date.now() - 40 * 86400000).toISOString() },
    { id: "lx2", phone: f.client_phone, unit: "cash", delta: 550, kind: "topup", note: "Paid AED 500", created_at: new Date(Date.now() - 20 * 86400000).toISOString() }); }
  const c = (s.clients || []).find((x) => x.phone === "971505550123"); if (c) { c.club_plan = "Monthly"; c.plan_until = addDays(todayIn("Asia/Dubai"), 22); }
}

// ================= data layer =================
// ---------- money: payment lines, invoices ----------
// A small CSV reader for bank statements (quotes, commas or semicolons).
function parseCsv(text) { const sep = (text.split("\n")[0].match(/;/g) || []).length > (text.split("\n")[0].match(/,/g) || []).length ? ";" : ",", rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ""; } else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); if (row.some((x) => x.trim())) rows.push(row); row = []; cell = ""; } else cell += c; }
  row.push(cell); if (row.some((x) => x.trim())) rows.push(row); return rows; }
const PAY_METHODS = { cash: ["💵", "Cash"], card: ["💳", "Card"], upi: ["📲", "UPI"], transfer: ["🏦", "Bank transfer"], online: ["🌐", "Online"], wallet: ["👛", "Wallet"], gift: ["🎁", "Gift card"], pass: ["🎟", "Package"], other: ["✓", "Other"] };
const deskMethods = (cur) => cur === "INR" ? ["cash", "upi", "card", "transfer"] : ["cash", "card", "transfer", "wallet"];
const counted = (r) => r.status === "received" || r.status === "verified";
const legacyMethod = (m) => ({ cash: "cash", card: "card", transfer: "transfer", online: "online" }[m] || "other");
// Demo mirror of the database's payment_line_sync: a booking's paid amount is the sum of its lines.
function demoSyncPaid(s, bid) {
  const b = s.bookings.find((x) => x.id === bid); if (!b) return;
  const rows = (s.payments || []).filter((r) => r.booking_id === bid), sum = Math.round(rows.filter(counted).reduce((a, r) => a + Number(r.amount), 0) * 100) / 100;
  const pend = rows.some((r) => r.status === "pending"), ms = [...new Set(rows.filter(counted).map((r) => r.method))];
  b.prepaid = sum; b.paid = Number(b.amount) > 0 ? sum >= Number(b.amount) - 0.005 : true;
  b.payment_status = b.paid && Number(b.amount) > 0 ? "paid" : pend ? "verify" : ["verify", "paid"].includes(b.payment_status) ? (sum > 0 ? "pending" : "none") : b.payment_status;
  if (ms.length) b.pay_method = ms.length > 1 ? "other" : legacyMethod(ms[0] === "upi" ? "transfer" : ms[0]);
}
// Demo mirror of payment_mirror: older "paid" writes become a line.
function demoMirrorPaid(s, b) {
  if (!b || b.is_block) return; s.payments = s.payments || [];
  const have = s.payments.filter((r) => r.booking_id === b.id && counted(r)).reduce((a, r) => a + Number(r.amount), 0);
  const target = b.paid ? Math.max(Number(b.prepaid) || 0, Number(b.amount) || 0) : Number(b.prepaid) || 0;
  if (target > have + 0.005) s.payments.push({ id: "py" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), provider_id: b.provider_id, booking_id: b.id, amount: Math.round((target - have) * 100) / 100,
    method: b.pay_method && b.pay_method !== "other" ? b.pay_method : (Number(b.prepaid) > 0 && !b.paid ? "online" : "other"), status: "received", source: "desk", received_at: new Date().toISOString() });
}
// Invoice numbers: gapless per business, series and year.
function demoNextNo(s, series) { s.counters = s.counters || {}; s.counters[series] = (s.counters[series] || 0) + 1; return s.counters[series]; }
// The document each country expects (mirrors issue_invoice in the database).
function invoiceKind(p, buyerTax) {
  const cc = String(p.country || "").toUpperCase(), reg = !!String(p.tax_id || "").trim() && Number(p.tax_rate) > 0;
  if (cc === "IN") return reg ? ["tax_invoice", "Tax Invoice", true] : ["bill_of_supply", "Bill of Supply", false];
  if (cc === "SA") return reg && buyerTax ? ["tax_invoice", "Tax Invoice · فاتورة ضريبية", false] : reg ? ["simplified", "Simplified Tax Invoice · فاتورة ضريبية مبسطة", false] : ["receipt", "Receipt · إيصال", false];
  if (["AE", "QA", "KW", "OM", "BH"].includes(cc)) return reg ? [buyerTax ? "tax_invoice" : "simplified", "Tax Invoice", false] : ["receipt", "Receipt", false];
  if (cc === "GB") return reg ? ["tax_invoice", "VAT Invoice", false] : ["receipt", "Receipt", false];
  return reg ? ["tax_invoice", "Tax Invoice", false] : ["receipt", "Receipt", false];
}
// Saudi simplified tax invoice QR (ZATCA phase 1): TLV — seller, VAT no., time, total, VAT — base64.
function zatcaQr(seller, vat, at, total, tax) {
  const enc = new TextEncoder(), out = [];
  [seller, vat || "", new Date(at).toISOString().replace(/\.\d{3}Z$/, "Z"), Number(total).toFixed(2), Number(tax).toFixed(2)].forEach((v, i) => { const b = enc.encode(v).slice(0, 255); out.push(i + 1, b.length, ...b); });
  let bin = ""; out.forEach((c) => { bin += String.fromCharCode(c); }); return btoa(bin);
}
const invoiceUrl = (token) => HASH ? `${base()}#i-${token}` : `${origin}/i/${token}`;
const DemoStore = {
  key: "slot_demo_v7",
  load() { let s = null; try { s = JSON.parse(localStorage.getItem(this.key)); } catch {} if (!s) s = this.seed(); if (!s.club_ledger) { initDemoClub(s); this.save(s); }
    if (s.provider.tax_rate == null) { Object.assign(s.provider, { country: "AE", tax_name: "VAT", tax_rate: 5, tax_id: "100234567800003", prices_include_tax: true }); this.save(s); }
    if (!s.payments) { s.payments = []; s.bookings.forEach((b) => { demoMirrorPaid(s, b); const last = s.payments[s.payments.length - 1]; if (last && last.booking_id === b.id) { last.source = "legacy"; last.received_at = b.starts_at; }
      if (b.payment_status === "verify" && Number(b.deposit) > Number(b.prepaid || 0)) s.payments.push({ id: "pv" + b.id, provider_id: b.provider_id, booking_id: b.id, amount: Number(b.deposit) - Number(b.prepaid || 0), method: "transfer", status: "pending", source: "customer", ref: "Sent from my bank app", received_at: b.created_at || new Date().toISOString() }); });
      this.save(s); }
    return s; },
  save(s) { try { localStorage.setItem(this.key, JSON.stringify(s)); } catch {} },
  seed() {
    const tz = "Asia/Dubai", pid = "demo-provider", today = todayIn(tz);
    const at = (key, mins) => keyToUtc(key, mins, tz).toISOString();
    const base = { provider_id:pid, active:true, kind:"appointment", capacity:1, lastminute_pct:0, lastminute_hours:3, mode:"venue", meet_url:"" };
    const svc = [
      { ...base, id:"s1", name:"Private yoga (1-on-1)", duration_min:60, price:250, sessions:1, sort:0, lastminute_pct:20, lastminute_hours:3 },
      { ...base, id:"s4", name:"Evening yoga batch", duration_min:60, price:80, sessions:1, sort:1, kind:"class", capacity:12 },
      { ...base, id:"s2", name:"Bharatanatyam — 8 class pack", duration_min:60, price:1600, sessions:8, sort:2 },
      { ...base, id:"s3", name:"Online intro call", duration_min:15, price:0, sessions:1, sort:3, mode:"online", meet_url:"https://meet.google.com/" },
    ];
    const hours = [0,1,2,3,4].flatMap((wd) => [{ weekday:wd, start_time:"09:00", end_time:"13:00", service_id:null }, { weekday:wd, start_time:"16:00", end_time:"22:00", service_id:null }])
      .concat([{ weekday:6, start_time:"10:00", end_time:"14:00", service_id:null }]);
    let n = 0;
    const mk = (key, mins, s, name, phone, status, paid, amount, channel, extra = {}) => ({ id:"b" + (++n), provider_id:pid, service_id:s.id, pass_id:null, client_name:name, client_phone:phone,
      starts_at:at(key, mins), ends_at:at(key, mins + s.duration_min), status, amount, list_price:amount, paid, pay_method: paid && amount ? "online" : null, seats:1, exclusive:s.capacity === 1, channel, created_at:new Date().toISOString(), ...extra });
    const y1 = addDays(today, -7), y2 = addDays(today, -14);
    const bookings = [
      mk(today, 9 * 60, svc[0], "Aisha Rahman", "971501112233", "completed", true, 250, "instagram", { pay_method:"card" }),
      mk(today, 10 * 60 + 15, svc[0], "Joseph Mathew", "971506660001", "completed", false, 250, "facebook"),
      mk(today, 12 * 60, svc[3], "Lunch", "", "confirmed", true, 0, "other", { is_block:true, exclusive:true, ends_at:at(today, 13 * 60) }),
      mk(today, 17 * 60, svc[2], "Rohan Mehta", "971552223344", "confirmed", true, 0, "whatsapp", { pass_id:"p1" }),
      mk(today, 18 * 60, svc[0], "Sara Al Mansoori", "971563334455", "confirmed", false, 250, "google", { deposit:50, payment_status:"verify" }),
      ...["Nadia Khan","Omar Farouk","Priya Nair","Hana Saeed","Lucas Moreau"].map((nm, i) => mk(today, 20 * 60, svc[1], nm, "97150" + (2000000 + i), "confirmed", i % 2 === 0, 80, ["instagram","whatsapp","web","instagram","linkedin"][i])),
      mk(addDays(today, 1), 10 * 60, svc[3], "Daniel Okafor", "971504445566", "confirmed", false, 0, "linkedin"),
      mk(addDays(today, 1), 11 * 60, svc[0], "Fatima Zahra", "971509991111", "confirmed", false, 250, "tiktok", { deposit:50, prepaid:50, payment_status:"paid" }),
      ...[35, 49, 63].map((d) => mk(addDays(today, -d), 17 * 60, svc[0], "Mariam Yousef", "971505550123", "completed", true, 250, "whatsapp", { pay_method:"transfer" })),
      mk(y1, 18 * 60, svc[0], "Fatima Zahra", "971509991111", "completed", true, 250, "instagram"),
      mk(y2, 18 * 60, svc[0], "Fatima Zahra", "971509991111", "completed", true, 250, "instagram"),
      mk(y1, 9 * 60, svc[0], "Aisha Rahman", "971501112233", "completed", true, 250, "instagram"),
      mk(y2, 20 * 60, svc[1], "Priya Nair", "971502000002", "completed", true, 80, "web"),
      mk(y1, 16 * 60, svc[0], "Karim Haddad", "971508881111", "completed", true, 250, "walkin", { pay_method:"cash" }),
    ];
    const s = {
      provider: { id:pid, handle:"demo", display_name:"Maya Kapoor", tagline:"Yoga & Bharatanatyam · Jumeirah, Dubai", whatsapp:"971500000000", currency:"AED", timezone:tz,
        buffer_min:0, payment_mode:"link", payment_link:"", pay_policy:"deposit", deposit_pct:20, noshow_fee_pct:50, gateway:"stripe", upi_id:null, skin:"tutor", location:"Jumeirah 1, Dubai", maps_url:"", review_url:"https://g.page/r/", cutoff_hours:4 },
      services: svc, hours, bookings, events: [],
      passes: [{ id:"p1", provider_id:pid, service_id:"s2", client_phone:"971552223344", client_name:"Rohan Mehta", credits_total:8, credits_used:4, amount:1600, status:"active" }],
      waitlist: [{ id:"w1", provider_id:pid, service_id:"s1", day:today, client_name:"Leila Haddad", client_phone:"971507778899", created_at:new Date().toISOString() }],
      clients: [
        { phone:"971509991111", name:"Fatima Zahra", tags:["VIP", "Prefers mornings"], note:"Lower-back sensitivity — gentle flow.", birthday: today.slice(0, 4) + "-" + today.slice(5, 7) + "-" + String(Math.min(28, +today.slice(8) + 3)).padStart(2, "0"), consent_marketing:true, consent_source:"booking" },
        { phone:"971505550123", name:"Mariam Yousef", tags:["Regular"], consent_marketing:true, consent_source:"qr" },
        { phone:"971501112233", name:"Aisha Rahman", tags:[], consent_marketing:true, consent_source:"instagram" },
        { phone:"971508881111", name:"Karim Haddad", tags:["Walk-in"], consent_marketing:false },
      ],
      crm_messages: [{ client_phone:"971502000002", kind:"campaign", campaign_id:"c1", sent_at: at(addDays(today, -6), 600) }, { client_phone:"971501112233", kind:"campaign", campaign_id:"c1", sent_at: at(addDays(today, -6), 600) }],
      campaigns: [{ id:"c1", name:"Weekend calm flow", segment:"consented", body:"Hi {first}! New weekend calm-flow sessions this Saturday 🌿 Book 👉 {link}", created_at: at(addDays(today, -6), 600) }],
    };
    this.save(s); return s;
  },
};
const ACTIVE = (b) => !["cancelled","released"].includes(b.status) && !(b.status === "held" && +new Date(b.hold_expires_at) < Date.now());
const occOf = (s, svcId) => { const sv = s.services.find((x) => x.id === svcId); return sv ? sv : { capacity:1 }; };
function demoCheckSlot(s, svc, start, excludeId, seats = 1) {
  const p = s.provider, tz = p.timezone, end = new Date(+start + svc.duration_min * 60000);
  if (+start < Date.now()) throw new Error("slot_in_past");
  const key = dayKey(partsInTz(start, tz)), sm = minsOfDay(start, tz), em = sm + svc.duration_min;
  if (!hoursFor(s.hours, svc, weekdayOf(key)).some((h) => sm >= hhmmToMin(h.start_time) && em <= hhmmToMin(h.end_time))) throw new Error("outside_hours");
  if (!onDay(svc, weekdayOf(key))) throw new Error("outside_hours");
  const busy = s.bookings.filter((b) => b.id !== excludeId && ACTIVE(b)).map((b) => ({ ...b, mode: occOf(s, b.service_id).mode, exclusive: !!b.is_block || occOf(s, b.service_id).capacity === 1 }));
  const team = (s.staff || []).filter((x) => x.active !== false && x.bookable !== false);
  const left = team.length && !((svc.capacity || 1) > 1 && busy.some((b) => b.service_id === svc.id && +new Date(b.starts_at) === +start)) ? (svc.capacity || 1) // per person: demoAssign checks overlaps
    : seatsLeft(svc, start, end, busy, gapFor(p, svc) * 60000, (p.travel_min || 0) * 60000);
  if (left < seats) throw new Error(svc.capacity > 1 && left === 0 && busy.some((b) => b.service_id === svc.id && +new Date(b.starts_at) === +start) ? "class_full" : "slot_taken");
  return end;
}
function demoCredit(s, b, newStatus) {
  if (!b.pass_id || !["held","confirmed"].includes(b.status) || !["released","cancelled"].includes(newStatus)) return;
  const ps = s.passes.find((x) => x.id === b.pass_id); if (ps && ps.credits_used > 0) ps.credits_used--;
}
const sortById = (list) => list.sort((a, b) => a.starts_at.localeCompare(b.starts_at));

// Signed in as a manager or staff member of another person's business: { pid, role, staffId, name }.
let TEAM_CTX = null;
const pidOf = (s) => (TEAM_CTX && TEAM_CTX.pid) || pidOf(s);
const myRole = () => (TEAM_CTX ? TEAM_CTX.role : "owner");
// Demo: pick who takes a booking (a class joins its session's coach), mirroring the engine's _assign.
function demoAssign(s, svc, start, end, excludeId, want) {
  const team = (s.staff || []).filter((x) => x.active !== false && x.bookable !== false);
  if (!team.length) return null;
  const live = s.bookings.filter((b) => b.id !== excludeId && ACTIVE(b));
  if ((svc.capacity || 1) > 1) { const sess = live.find((b) => b.service_id === svc.id && +new Date(b.starts_at) === +start); if (sess) return sess.staff_id || null; }
  const p = s.provider, key = dayKey(partsInTz(start, p.timezone)), wd = weekdayOf(key), mins = minsOfDay(start, p.timezone);
  const free = team.filter((x) => canDo(x, svc) && onShift(x, wd, mins, svc.duration_min) && (!want || x.id === want)
    && seatsLeft(svc, start, end, live.filter((b) => !b.staff_id || b.staff_id === x.id).map((b) => ({ ...b, mode: occOf(s, b.service_id).mode, exclusive: !!b.is_block || occOf(s, b.service_id).capacity === 1 })), gapFor(p, svc) * 60000, (p.travel_min || 0) * 60000) > 0);
  if (!free.length) throw new Error(want ? "staff_taken" : "slot_taken");
  const load = (x) => live.filter((b) => b.staff_id === x.id && dayKey(partsInTz(new Date(b.starts_at), p.timezone)) === key).length;
  return free.sort((a, z) => load(a) - load(z) || (a.sort || 0) - (z.sort || 0))[0].id;
}
const api = DEMO ? {
  async session() { return { user: { id:"demo-provider", email:"demo@slot" } }; },
  async signOut() { localStorage.removeItem(DemoStore.key); },
  async providerByHandle(h) { const s = DemoStore.load(); return s.provider.handle === h ? s.provider : null; },
  async services() { return DemoStore.load().services.filter((x) => x.active).sort((a, b) => a.sort - b.sort); },
  async allServices() { return DemoStore.load().services; },
  async hours() { return DemoStore.load().hours; },
  async busy(h, from, to) { const s = DemoStore.load();
    return s.bookings.filter((b) => ACTIVE(b) && new Date(b.starts_at) < to && new Date(b.ends_at) > from)
      .map((b) => ({ starts_at:b.starts_at, ends_at:b.ends_at, service_id:b.service_id, seats:b.seats || 1, staff_id:b.staff_id || null, exclusive: !!b.is_block || occOf(s, b.service_id).capacity === 1 })); },
  async teamClaim() { return []; },
  async payments(bid) { return (DemoStore.load().payments || []).filter((r) => r.booking_id === bid).sort((a, z) => a.received_at.localeCompare(z.received_at)); },
  async paymentsRange(from, to) { const s = DemoStore.load(), bk = Object.fromEntries(s.bookings.map((b) => [b.id, b]));
    return (s.payments || []).filter((r) => r.status === "pending" || (new Date(r.received_at) >= from && new Date(r.received_at) < to) || (r.verified_at && new Date(r.verified_at) >= from && new Date(r.verified_at) < to))
      .map((r) => ({ ...r, bookings: bk[r.booking_id] ? { client_name: bk[r.booking_id].client_name, starts_at: bk[r.booking_id].starts_at, amount: bk[r.booking_id].amount, client_phone: bk[r.booking_id].client_phone } : null })); },
  async unmatched() { const s = DemoStore.load(), bk = Object.fromEntries(s.bookings.map((b) => [b.id, b]));
    return (s.payments || []).filter((r) => (r.status === "pending" || (r.status === "received" && ["transfer", "upi", "card", "online"].includes(r.method))) && !r.bank_ref)
      .map((r) => ({ ...r, bookings: bk[r.booking_id] ? { client_name: bk[r.booking_id].client_name, starts_at: bk[r.booking_id].starts_at } : null })); },
  async addPayments(bid, lines) { const s = DemoStore.load(), b = s.bookings.find((x) => x.id === bid); s.payments = s.payments || [];
    const made = lines.filter((l) => Number(l.amount) > 0).map((l, i) => ({ id: "py" + Date.now().toString(36) + i + Math.random().toString(36).slice(2, 5), provider_id: b.provider_id, booking_id: bid, amount: Math.round(Number(l.amount) * 100) / 100, method: l.method, status: l.status || "received", source: "desk", ref: l.ref || null, received_at: new Date().toISOString() }));
    s.payments.push(...made); demoSyncPaid(s, bid); DemoStore.save(s); return made; },
  async setPayment(id, patch) { const s = DemoStore.load(), r = (s.payments || []).find((x) => x.id === id); if (!r) return; Object.assign(r, patch); demoSyncPaid(s, r.booking_id); DemoStore.save(s); },
  async removePayments(ids) { const s = DemoStore.load(), set = new Set(ids), bids = new Set((s.payments || []).filter((r) => set.has(r.id)).map((r) => r.booking_id)); s.payments = (s.payments || []).filter((r) => !set.has(r.id)); bids.forEach((b) => demoSyncPaid(s, b)); DemoStore.save(s); },
  async reportPayment(bid, amount, method, ref) { const s = DemoStore.load(), b = s.bookings.find((x) => x.id === bid); if (!b || !["confirmed", "completed"].includes(b.status)) throw new Error("booking_not_active");
    const pend = (s.payments || []).filter((r) => r.booking_id === bid && r.status === "pending").reduce((a, r) => a + Number(r.amount), 0), open = Number(b.amount) - Number(b.prepaid || 0) - pend;
    if (!(amount > 0) || amount > open + 0.005) throw new Error("amount_invalid");
    s.payments.push({ id: "py" + Date.now().toString(36), provider_id: b.provider_id, booking_id: bid, amount: Math.round(amount * 100) / 100, method, status: "pending", source: "customer", ref: ref || null, received_at: new Date().toISOString() }); demoSyncPaid(s, bid); DemoStore.save(s); return { ok: true }; },
  async issueInvoice(bid, buyer = {}) { const s = DemoStore.load(); s.invoices = s.invoices || [];
    const ex = s.invoices.find((i) => i.booking_id === bid && i.kind !== "credit_note"); if (ex) return { ...ex, existing: true };
    const b = s.bookings.find((x) => x.id === bid), p = s.provider, svc = s.services.find((x) => x.id === b.service_id) || { name: "Service" };
    const [kind, title, split] = invoiceKind(p, buyer.tax_id), reg = !!String(p.tax_id || "").trim() && Number(p.tax_rate) > 0, rate = reg ? Number(p.tax_rate) : 0, incl = p.prices_include_tax !== false;
    let total, net, tax; if (incl) { total = Number(b.amount); net = Math.round(total / (1 + rate / 100) * 100) / 100; tax = Math.round((total - net) * 100) / 100; } else { net = Number(b.amount); tax = Math.round(net * rate) / 100; total = net + tax; }
    const year = todayIn(p.timezone).slice(0, 4), series = (kind === "receipt" ? "RCP" : kind === "bill_of_supply" ? "BOS" : "INV") + "-" + year, seq = demoNextNo(s, series), now = new Date().toISOString();
    const inv = { id: "in" + Date.now().toString(36), token: Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, "0")).join(""), booking_id: bid, kind, title, series, seq, number: `${series}-${String(seq).padStart(5, "0")}`,
      issued_at: now, currency: p.currency, subtotal: net, tax_total: tax, total, paid_total: Math.min(total, Number(b.prepaid) || 0), tax: { name: p.tax_name || "VAT", rate, inclusive: incl, split },
      lines: [{ name: svc.name, qty: b.seats || 1, when: fmtDate(b.starts_at, p.timezone, { day: "numeric", month: "short", year: "numeric" }) + ", " + fmtTime(b.starts_at, p.timezone), net, tax, total, list: Number(b.list_price) > Number(b.amount) ? Number(b.list_price) : null }],
      payments: (s.payments || []).filter((r) => r.booking_id === bid && counted(r)).map((r) => ({ method: r.method, amount: r.amount, at: r.received_at })),
      seller: { name: p.display_name, address: p.location, tax_id: String(p.tax_id || "").trim() || null, tax_name: p.tax_name, phone: p.whatsapp, handle: p.handle, country: String(p.country || "").toUpperCase() },
      buyer: { name: (buyer.name || "").trim() || b.client_name, phone: b.client_phone, tax_id: buyer.tax_id || null, address: buyer.address || null },
      qr: String(p.country).toUpperCase() === "SA" && reg ? zatcaQr(p.display_name, p.tax_id, now, total, tax) : null, credit_of: null };
    s.invoices.push(inv); DemoStore.save(s); return { id: inv.id, token: inv.token, number: inv.number, existing: false }; },
  async creditNote(invId, amount, reason) { const s = DemoStore.load(), i = (s.invoices || []).find((x) => x.id === invId), used = s.invoices.filter((x) => x.credit_of === invId).reduce((a, x) => a + x.total, 0);
    if (!i || !(amount > 0) || amount > i.total - used + 0.005) throw new Error("amount_invalid");
    const rate = Number(i.tax.rate) || 0, net = Math.round(amount / (1 + rate / 100) * 100) / 100, tax = Math.round((amount - net) * 100) / 100, series = "CN-" + todayIn(s.provider.timezone).slice(0, 4), seq = demoNextNo(s, series);
    const cn = { ...i, id: "cn" + Date.now().toString(36), token: Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, "0")).join(""), kind: "credit_note", title: String(s.provider.country).toUpperCase() === "SA" ? "Credit Note · إشعار دائن" : "Credit Note",
      series, seq, number: `${series}-${String(seq).padStart(5, "0")}`, issued_at: new Date().toISOString(), subtotal: net, tax_total: tax, total: amount, paid_total: 0, payments: [], lines: [{ name: "Credit for " + i.number, qty: 1, net, tax, total: amount }], credit_of: invId, reason: reason || null,
      qr: i.qr ? zatcaQr(i.seller.name, i.seller.tax_id, new Date(), amount, tax) : null };
    s.invoices.push(cn); DemoStore.save(s); return { id: cn.id, token: cn.token, number: cn.number }; },
  async getInvoice(token) { const s = DemoStore.load(), i = (s.invoices || []).find((x) => x.token === token); if (!i) return null;
    return { ...i, timezone: s.provider.timezone, skin: s.provider.skin, credit_of: i.credit_of ? (s.invoices.find((x) => x.id === i.credit_of) || {}).number : null,
      credits: s.invoices.filter((x) => x.credit_of === i.id).map((x) => ({ number: x.number, total: x.total, token: x.token })) }; },
  async passInvoice(bid) { const i = (DemoStore.load().invoices || []).find((x) => x.booking_id === bid && x.kind !== "credit_note"); return i ? i.token : null; },
  async invoicesFor(bid) { return (DemoStore.load().invoices || []).filter((x) => x.booking_id === bid); },
  async providerById() { return DemoStore.load().provider; },
  async team() { return (DemoStore.load().staff || []).filter((x) => x.active !== false && x.bookable !== false).sort((a, z) => (a.sort || 0) - (z.sort || 0)); },
  async staffAll() { return (DemoStore.load().staff || []).filter((x) => x.active !== false).sort((a, z) => (a.sort || 0) - (z.sort || 0)); },
  async saveStaff(x) { const s = DemoStore.load(); s.staff = s.staff || [];
    if (!s.staff.some((m) => m.role === "owner") && x.role !== "owner") { s.staff.push({ id: "st0", name: hiName(s.provider.display_name) || "Me", role: "owner", bookable: true, active: true, sort: 0, service_ids: null, hours: [] });
      s.bookings.forEach((b) => { if (!b.staff_id && !b.is_block) b.staff_id = "st0"; }); }
    const row = { ...x, sort: x.sort ?? s.staff.length };
    if (x.id) Object.assign(s.staff.find((m) => m.id === x.id), row); else { row.id = "st" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); s.staff.push(row); }
    DemoStore.save(s); return row; },
  async removeStaff(id) { const s = DemoStore.load(), m = (s.staff || []).find((x) => x.id === id); if (m) m.active = false; DemoStore.save(s); },
  async rooms() { return (DemoStore.load().resources || []).filter((x) => x.active !== false); },
  async saveRoom(x) { const s = DemoStore.load(); s.resources = s.resources || []; if (x.id) Object.assign(s.resources.find((r) => r.id === x.id), x); else s.resources.push({ ...x, id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), active: true }); DemoStore.save(s); },
  async removeRoom(id) { const s = DemoStore.load(), r = (s.resources || []).find((x) => x.id === id); if (r) r.active = false; DemoStore.save(s); },
  async book(h, serviceId, start, name, phone, seats = 1, staffId = null, payOpt = null) {
    const s = DemoStore.load(), svc = s.services.find((x) => x.id === serviceId), p = s.provider, rule = liveRule(p, svc);
    const opt = payOpt && rule.options.includes(payOpt) ? payOpt : rule.options[0];
    if ((name || "").trim().length < 2) throw new Error("name_required");
    if (digits(phone).length < 8) throw new Error("phone_required");
    seats = svc.capacity > 1 ? Math.max(1, Math.min(seats, 50)) : 1;
    const end = demoCheckSlot(s, svc, start, null, seats);
    const who = demoAssign(s, svc, start, end, null, staffId);
    const pr = priceAt(svc, start);
    let amount = pr.price * seats, list = svc.price * seats, pass = null, newPass = false;
    if (svc.sessions > 1) {
      pass = s.passes.find((x) => x.service_id === svc.id && x.client_phone === digits(phone) && x.status === "active" && x.credits_used < x.credits_total);
      if (pass) { amount = 0; list = 0; } else { pass = { id:"p" + Date.now(), provider_id:p.id, service_id:svc.id, client_phone:digits(phone), client_name:name.trim(), credits_total:svc.sessions, credits_used:0, amount:svc.price, status:"active" }; s.passes.push(pass); newPass = true; amount = list = svc.price; }
      pass.credits_used++;
    }
    const b = { id:"b" + Date.now(), provider_id:p.id, service_id:svc.id, pass_id: pass && pass.id, client_name:name.trim(), client_phone:digits(phone), seats, exclusive: svc.capacity === 1,
      starts_at:start.toISOString(), ends_at:end.toISOString(), status:"confirmed", amount: priceFor(rule, opt, amount), list_price:list, paid:false, channel:CHANNEL, created_at:new Date().toISOString(), staff_id: who, pay_option: opt };
    amount = b.amount;
    s.bookings.push(b); DemoStore.save(s);
    return { booking_id:b.id, starts_at:b.starts_at, ends_at:b.ends_at, amount, list_price:list, discount_pct:pr.pct, currency:p.currency, new_pass:newPass, seats, credits_left: pass ? pass.credits_total - pass.credits_used : null };
  },
  async hold(h, serviceId, start, name, phone, seats = 1, staffId = null, payOpt = null) {
    const r = await this.book(h, serviceId, start, name, phone, seats, staffId, payOpt);
    const s = DemoStore.load(), b = s.bookings.find((x) => x.id === r.booking_id);
    b.status = "held"; b.hold_expires_at = new Date(Date.now() + 15 * 60000).toISOString();
    b.deposit = depositFor(s.provider, b.amount, s.services.find((x) => x.id === b.service_id), b.pay_option); b.prepaid = 0; b.payment_status = b.deposit > 0 ? "pending" : "none"; DemoStore.save(s);
    return { ...r, status: "held", hold_expires_at: b.hold_expires_at };
  },
  async confirm(id) {
    const s = DemoStore.load(), b = s.bookings.find((x) => x.id === id);
    if (!b || b.status !== "held" || +new Date(b.hold_expires_at) < Date.now()) { if (b && b.status === "held") { demoCredit(s, b, "released"); b.status = "released"; DemoStore.save(s); } throw new Error("hold_expired"); }
    b.status = "confirmed"; b.hold_expires_at = null; DemoStore.save(s);
  },
  async payConfig() { return { stripe: true, razorpay: true, demo: true }; },
  async savePush() {},
  async clients() { return DemoStore.load().clients || []; },
  async clubLedger() { return DemoStore.load().club_ledger || []; },
  async addLedger(r) { const s = DemoStore.load(); s.club_ledger.push({ id: "l" + Math.random().toString(36).slice(2, 10), unit: "pts", note: null, created_at: new Date().toISOString(), ...r }); DemoStore.save(s); },
  async redemptions() { return (DemoStore.load().club_redemptions || []).filter((r) => r.status === "ready"); },
  async useRedemption(id) { const s = DemoStore.load(), r = s.club_redemptions.find((x) => x.id === id); if (r) { r.status = "used"; r.used_at = new Date().toISOString(); } DemoStore.save(s); },
  async saveClub(club) { const s = DemoStore.load(); s.provider.club = club; DemoStore.save(s); },
  async member(bookingId) { const s = DemoStore.load(), b = s.bookings.find((x) => x.id === bookingId), c = s.provider.club;
    if (!b || !c || !c.on || digits(b.client_phone).length < 8) return null; return { club: c, name: b.client_name, member: demoMember(s, b.client_phone) }; },
  async redeem(bookingId, rid) { const s = DemoStore.load(), b = s.bookings.find((x) => x.id === bookingId), c = s.provider.club;
    let title, cost, unit; if (rid === "stamp_card") { title = c.stamps.reward; cost = Math.max(2, c.stamps.every); unit = "stamp"; } else { const r = c.rewards.list.find((x) => x.id === rid); if (!r) throw new Error("not_found"); title = r.title; cost = r.cost; unit = "pts"; }
    const m = demoMember(s, b.client_phone); if ((unit === "pts" ? m.points : m.stamps) < cost) throw new Error("not_enough_points");
    const code = Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
    s.club_ledger.push({ id: "l" + Date.now(), phone: b.client_phone, unit, delta: -cost, kind: "burn", note: title, created_at: new Date().toISOString() });
    s.club_redemptions.push({ id: "rd" + Date.now(), phone: b.client_phone, reward_id: rid, title, cost, unit, code, status: "ready", created_at: new Date().toISOString() }); DemoStore.save(s); return { code, title }; },
  async saveClient(phone, patch) { const s = DemoStore.load(); s.clients = s.clients || []; let c = s.clients.find((x) => x.phone === phone);
    if (!c) { c = { phone, tags: [], consent_marketing: false }; s.clients.push(c); } Object.assign(c, patch, { updated_at: new Date().toISOString() }); DemoStore.save(s); return c; },
  async crmMessages() { return DemoStore.load().crm_messages || []; },
  async logMessage(m) { const s = DemoStore.load(); (s.crm_messages = s.crm_messages || []).push({ ...m, sent_at: new Date().toISOString() }); DemoStore.save(s); },
  async campaigns() { return DemoStore.load().campaigns || []; },
  async addCampaign(c) { const s = DemoStore.load(), row = { ...c, id: "c" + Date.now(), created_at: new Date().toISOString() }; (s.campaigns = s.campaigns || []).unshift(row); DemoStore.save(s); return row; },
  async saveCrm(crm) { const s = DemoStore.load(); s.provider.crm = crm; DemoStore.save(s); },
  async forgetClient(phone) { const s = DemoStore.load(); s.clients = (s.clients || []).filter((c) => c.phone !== phone); s.crm_messages = (s.crm_messages || []).filter((m) => m.client_phone !== phone);
    s.bookings.forEach((b) => { if (b.client_phone === phone) { b.client_name = "Deleted client"; b.client_phone = ""; } }); DemoStore.save(s); },
  async joinList(h, name, phone, source) { if (digits(phone).length < 8) throw new Error("phone_required"); await this.saveClient(digits(phone), { name, consent_marketing: true, consent_at: new Date().toISOString(), consent_source: source }); },
  async checkinLookup(h, phone) { const b = DemoStore.load().bookings.find((x) => x.client_phone === digits(phone) && x.status === "confirmed" && Math.abs(+new Date(x.starts_at) - Date.now()) < 2 * 3600e3); return b ? { booking_id: b.id, starts_at: b.starts_at } : null; },
  async savePaymentAccounts(list) { const s = DemoStore.load(); s.payment_accounts = list.map((a) => ({ ...a, status: ["upi", "link", "cash", "stripe"].includes(a.gateway) ? "active" : "requested" })); DemoStore.save(s); },
  async paymentAccounts() { return DemoStore.load().payment_accounts || []; },
  async connectStripe() { return { mode: "demo" }; },
  async waAccount() { return DemoStore.load().wa || null; },
  async pricing() { return { slot_pay_bps: 100, byo_bps: 75, growth_pct: 5, club_bps: 200, newcustomer_pct: 15, live: false, free_until: "2027-06-30" }; },
  async waConnect({ mode, phone }) { const s = DemoStore.load(); s.wa = { status: "active", mode: mode === "cloud" ? "cloud" : "coexist", display_phone: "+" + (digits(phone) || "971501234567"), verified_name: s.provider.display_name, quality: "GREEN", connected_at: new Date().toISOString() }; DemoStore.save(s); return s.wa; },
  async waRequest(mode) { const s = DemoStore.load(); s.wa = { status: "requested", mode: mode === "cloud" ? "cloud" : "coexist" }; DemoStore.save(s); return s.wa; },
  async waDisconnect() { const s = DemoStore.load(); s.wa = null; DemoStore.save(s); },
  async refreshStripe() { return { status: "active" }; },
  async payStart(id) { const b = DemoStore.load().bookings.find((x) => x.id === id); if (!b) throw new Error("booking_not_found");
    const due = b.status === "held" ? (b.deposit || b.amount) : leftToPay(b); return { mode: "demo", amount: due, currency: DemoStore.load().provider.currency }; },
  async demoPay(id, amount) { const s = DemoStore.load(), b = s.bookings.find((x) => x.id === id); if (!b) return;
    if (b.status === "held") { if (+new Date(b.hold_expires_at) < Date.now()) throw new Error("hold_expired"); b.status = "confirmed"; b.hold_expires_at = null; }
    b.prepaid = (b.prepaid || 0) + amount; b.paid = b.prepaid >= b.amount; b.pay_method = b.pay_method || "online"; b.payment_status = "paid"; DemoStore.save(s); },
  async claim(id, method) { const b0 = DemoStore.load().bookings.find((x) => x.id === id); if (b0 && b0.status === "held") await this.confirm(id); const s = DemoStore.load(), b = s.bookings.find((x) => x.id === id);
    if (b.deposit > 0) b.payment_status = "verify"; b.pay_method = b.pay_method || method || "transfer"; DemoStore.save(s); },
  async release(id) { const s = DemoStore.load(), b = s.bookings.find((x) => x.id === id); if (b && b.status === "held") { demoCredit(s, b, "released"); b.status = "released"; DemoStore.save(s); } },
  // Customer home + gifts + funnel (demo: the personal link is "d_" + phone)
  async homeLink(bookingId) { const b = DemoStore.load().bookings.find((x) => x.id === bookingId); return b && digits(b.client_phone).length >= 8 ? "d_" + digits(b.client_phone) : null; },
  async myHome(token) { const s = DemoStore.load(), phone = String(token || "").replace(/^d_/, ""); if (!/^d_\d{8,15}$/.test(token || "")) return null;
    const mine = s.bookings.filter((b) => b.client_phone === phone && !b.is_block), now = Date.now(), sv = (id) => s.services.find((x) => x.id === id) || {};
    const row = (b) => ({ id: b.id, starts_at: b.starts_at, ends_at: b.ends_at, status: b.status, amount: b.amount, paid: b.paid, payment_status: b.payment_status, service_name: sv(b.service_id).name, duration_min: sv(b.service_id).duration_min, service_id: b.service_id });
    const past = mine.filter((b) => ["confirmed", "completed"].includes(b.status) && +new Date(b.ends_at) <= now).sort((a, z) => z.starts_at.localeCompare(a.starts_at));
    const cnt = {}; past.slice(0, 10).forEach((b) => { cnt[b.service_id] = (cnt[b.service_id] || 0) + 1; });
    const client = (s.clients || []).find((c) => c.phone === phone), c = s.provider.club;
    return { phone, name: (client && client.name) || (mine[mine.length - 1] || {}).client_name || null, usual: Object.keys(cnt).sort((a, z) => cnt[z] - cnt[a])[0] || null,
      member: c && c.on ? demoMember(s, phone) : null, provider: { ...s.provider },
      upcoming: mine.filter((b) => ["held", "confirmed"].includes(b.status) && +new Date(b.ends_at) > now).sort((a, z) => a.starts_at.localeCompare(z.starts_at)).slice(0, 5).map(row),
      past: past.slice(0, 8).map(row), visits: mine.filter((b) => b.status === "completed").length,
      gifts: (s.gifts || []).filter((g) => g.buyer_phone === phone).map((g) => ({ code: g.code, amount: g.amount, status: g.status, to: g.to_name })) }; },
  async buyGift(h, g) { const s = DemoStore.load(); if (!(s.provider.club && s.provider.club.gifts && s.provider.club.gifts.on)) throw new Error("gifts_off");
    if (!(g.amount >= 1)) throw new Error("bad_amount"); if ((g.buyer_name || "").trim().length < 2 || !(g.to_name || "").trim()) throw new Error("name_required"); if (digits(g.buyer_phone).length < 8) throw new Error("phone_required");
    const code = Array.from({ length: 8 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
    (s.gifts = s.gifts || []).unshift({ id: "g" + Date.now(), code, amount: Math.round(g.amount * 100) / 100, currency: s.provider.currency, buyer_name: g.buyer_name.trim(), buyer_phone: digits(g.buyer_phone),
      to_name: g.to_name.trim(), to_phone: digits(g.to_phone || "") || null, message: (g.message || "").slice(0, 240), status: "pending", created_at: new Date().toISOString() }); DemoStore.save(s); return { code }; },
  async getGift(code) { const s = DemoStore.load(), g = (s.gifts || []).find((x) => x.code === String(code).toUpperCase()); return g ? { code: g.code, amount: g.amount, currency: g.currency, status: g.status, from: g.buyer_name, to: g.to_name, message: g.message, created_at: g.created_at, provider: { ...s.provider } } : null; },
  async redeemGift(code, phone) { const s = DemoStore.load(), g = (s.gifts || []).find((x) => x.code === String(code).toUpperCase()), ph = digits(phone);
    if (ph.length < 8) throw new Error("phone_required"); if (!g) throw new Error("not_found"); if (g.status === "pending") throw new Error("gift_not_paid"); if (g.status !== "active") throw new Error("gift_used");
    g.status = "redeemed"; g.redeemed_at = new Date().toISOString(); g.redeemed_phone = ph;
    (s.club_ledger = s.club_ledger || []).push({ id: "l" + Date.now(), phone: ph, unit: "cash", delta: g.amount, kind: "gift", note: `Gift card ${g.code} from ${g.buyer_name}`, created_at: new Date().toISOString() });
    DemoStore.save(s); return { ok: true, amount: g.amount, currency: g.currency, home: "d_" + ph }; },
  async gifts() { return DemoStore.load().gifts || []; },
  async setGift(id, status) { const s = DemoStore.load(), g = (s.gifts || []).find((x) => x.id === id); if (g) { g.status = status; if (status === "active") g.paid_at = new Date().toISOString(); } DemoStore.save(s); },
  async track(h, session, channel, event, ms) { const s = DemoStore.load(); s.funnel = s.funnel || [];
    if (s.funnel.some((e) => e.session === session && e.event === event)) return; s.funnel.push({ session, channel, event, ms, created_at: new Date().toISOString() }); if (s.funnel.length > 2000) s.funnel = s.funnel.slice(-2000); DemoStore.save(s); },
  async funnel() { return DemoStore.load().funnel || []; },
  async getPass(id) {
    const s = DemoStore.load(), b = s.bookings.find((x) => x.id === id); if (!b) return null;
    if (b.status === "held" && +new Date(b.hold_expires_at) < Date.now()) { demoCredit(s, b, "released"); b.status = "released"; DemoStore.save(s); }
    const svc = s.services.find((x) => x.id === b.service_id), ps = b.pass_id && s.passes.find((x) => x.id === b.pass_id);
    return { id:b.id, starts_at:b.starts_at, ends_at:b.ends_at, status:b.status, hold_expires_at:b.hold_expires_at, amount:b.amount, list_price:b.list_price, paid:b.paid, seats:b.seats || 1, channel:b.channel, client_first:b.client_name.split(" ")[0],
      deposit: b.deposit || 0, prepaid: b.prepaid || 0, payment_status: b.payment_status || "none", address: b.address || null, topic: b.topic || null,
      staff_name: ((s.staff || []).find((x) => x.id === b.staff_id) || {}).name || null,
      service:{ ...svc }, provider:{ ...s.provider }, credits: ps ? { total:ps.credits_total, used:ps.credits_used } : null };
  },
  async reschedule(id, start) {
    const s = DemoStore.load(), b = s.bookings.find((x) => x.id === id);
    if (!b || b.status !== "confirmed") throw new Error("booking_not_active");
    if (Date.now() > +new Date(b.starts_at) - s.provider.cutoff_hours * 3600000) throw new Error("past_cutoff");
    const end = demoCheckSlot(s, s.services.find((x) => x.id === b.service_id), start, id, b.seats || 1);
    b.starts_at = start.toISOString(); b.ends_at = end.toISOString(); DemoStore.save(s);
  },
  async joinWaitlist(h, sid, day, name, phone) {
    if ((name || "").trim().length < 2) throw new Error("name_required"); if (digits(phone).length < 8) throw new Error("phone_required");
    const s = DemoStore.load(); if (!s.waitlist.some((w) => w.day === day && w.client_phone === digits(phone)))
      s.waitlist.push({ id:"w" + Date.now(), provider_id:s.provider.id, service_id:sid, day, client_name:name.trim(), client_phone:digits(phone), created_at:new Date().toISOString() });
    DemoStore.save(s);
  },
  async myProvider() { return DemoStore.load().provider; },
  async saveSetup({ provider, services, hours }) {
    const s = DemoStore.load(); s.provider = { ...s.provider, ...provider, handle:"demo" };
    const keep = new Set(services.map((x) => x.id).filter(Boolean)); s.services.forEach((x) => { if (!keep.has(x.id)) x.active = false; });
    const map = {};
    services.forEach((x, i) => { const ex = x.id && s.services.find((y) => y.id === x.id);
      const row = { name:x.name, duration_min:x.duration_min, price:x.price, sessions:x.sessions, mode:x.mode, meet_url:x.meet_url || "", kind:x.kind || "appointment", capacity:x.capacity || 1,
        lastminute_pct:x.lastminute_pct || 0, lastminute_hours:x.lastminute_hours || 3, sort:i, active:true, days: svcDays(x.days), pay_rules: x.pay_rules || null };
      if (ex) { Object.assign(ex, row); map[x.key] = ex.id; } else { const id = "s" + Date.now() + i; s.services.push({ ...row, id, provider_id:s.provider.id }); map[x.key] = id; } });
    s.hours = hours.map((h) => ({ weekday:h.weekday, start_time:h.start_time, end_time:h.end_time, service_id: h.svc ? map[h.svc] || null : null }));
    DemoStore.save(s);
  },
  async bookings(from, to) { return sortById(DemoStore.load().bookings.filter((b) => b.status !== "released" && new Date(b.starts_at) >= from && new Date(b.starts_at) < to)); },
  async passes() { return DemoStore.load().passes.filter((p) => p.status !== "void"); },
  async waitlist(fromDay, toDay) { return DemoStore.load().waitlist.filter((w) => w.day >= fromDay && w.day <= toDay); },
  async removeWaitlist(id) { const s = DemoStore.load(); s.waitlist = s.waitlist.filter((w) => w.id !== id); DemoStore.save(s); },
  async setPlace(id, address) { const s = DemoStore.load(), b = s.bookings.find((x) => x.id === id); if (!b) throw new Error("not_allowed"); b.address = String(address || "").trim().slice(0, 400) || null; DemoStore.save(s); },
  async updateBooking(id, patch) {
    const s = DemoStore.load(), b = s.bookings.find((x) => x.id === id);
    if (patch.starts_at) { const svc = s.services.find((x) => x.id === b.service_id); const st = new Date(patch.starts_at), en = new Date(patch.ends_at);
      const busy = s.bookings.filter((x) => x.id !== id && ACTIVE(x)).map((x) => ({ ...x, exclusive: (x.is_block || occOf(s, x.service_id).capacity === 1) }));
      if (seatsLeft(svc, st, en, busy, 0) < (b.seats || 1)) throw new Error("slot_taken"); }
    if (patch.status) demoCredit(s, b, patch.status);
    const wasDone = b.status === "completed"; Object.assign(b, patch); if (patch.status === "completed" && !wasDone) demoClubEarn(s, b);
    if ("paid" in patch || "prepaid" in patch) demoMirrorPaid(s, b); DemoStore.save(s);
  },
  async addBooking(row) {
    const s = DemoStore.load(), svc = s.services.find((x) => x.id === row.service_id);
    const busy = s.bookings.filter((x) => ACTIVE(x)).map((x) => ({ ...x, exclusive: (x.is_block || occOf(s, x.service_id).capacity === 1) }));
    const probe = row.is_block ? { ...svc, capacity: 1 } : svc;
    if (seatsLeft(probe, new Date(row.starts_at), new Date(row.ends_at), busy, 0) < 1) throw new Error(svc.capacity > 1 && !row.is_block ? "class_full" : "slot_taken");
    const b = { id:"b" + Date.now(), provider_id:s.provider.id, pass_id:null, status:"confirmed", seats:1, exclusive: !!row.is_block || svc.capacity === 1, list_price: row.amount, created_at:new Date().toISOString(), ...row };
    s.bookings.push(b); DemoStore.save(s); return b;
  },
  live() { return () => {}; },
} : {
  async session() { const { data } = await sb.auth.getSession(); return data.session; },
  async sendCode(email) { const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: origin + "/app", shouldCreateUser: true } }); if (error) throw error; },
  async verifyCode(email, token) { const { error } = await sb.auth.verifyOtp({ email, token, type: "email" }); if (error) throw error; },
  async signOut() { await sb.auth.signOut(); },
  async providerByHandle(h) { const { data, error } = await sb.from("providers").select("*").eq("handle", h).maybeSingle(); if (error) throw error; return data; },
  async services(pid) { const { data, error } = await sb.from("services").select("*").eq("provider_id", pid).eq("active", true).order("sort"); if (error) throw error; return data; },
  async allServices() { const s = await this.session(); const { data } = await sb.from("services").select("*").eq("provider_id", pidOf(s)); return data || []; },
  async hours(pid) { const { data, error } = await sb.from("availability").select("weekday,start_time,end_time,service_id").eq("provider_id", pid).is("staff_id", null); if (error) throw error;
    return data.map((h) => ({ ...h, start_time:h.start_time.slice(0, 5), end_time:h.end_time.slice(0, 5) })); },
  async busy(h, from, to) { const { data, error } = await sb.rpc("get_occupancy", { p_handle:h, p_from:from.toISOString(), p_to:to.toISOString() }); if (error) throw error; return data; },
  async book(h, serviceId, start, name, phone, seats = 1, staffId = null, payOpt = null) { const { data, error } = await sb.rpc("book_slot", { p_handle:h, p_service_id:serviceId, p_starts_at:start.toISOString(), p_client_name:name, p_client_phone:phone, p_channel:CHANNEL, p_seats:seats, p_staff_id:staffId, p_pay:payOpt }); if (error) throw error; return data; },
  async hold(h, serviceId, start, name, phone, seats = 1, staffId = null, payOpt = null) { const { data, error } = await sb.rpc("hold_slot", { p_handle:h, p_service_id:serviceId, p_starts_at:start.toISOString(), p_client_name:name, p_client_phone:phone, p_channel:CHANNEL, p_seats:seats, p_hold_minutes:15, p_confirm:false, p_staff_id:staffId, p_pay:payOpt }); if (error) throw error; return data; },
  async team(h) { const { data, error } = await sb.rpc("get_team", { p_handle: h }); if (error) throw error; return data || []; },
  async staffAll() { const s = await this.session(), pid = pidOf(s);
    const [{ data: list, error }, { data: hrs }] = await Promise.all([sb.from("staff").select("*").eq("provider_id", pid).eq("active", true).order("sort"), sb.from("availability").select("staff_id,weekday,start_time,end_time").eq("provider_id", pid)]);
    if (error) throw error; return (list || []).map((m) => ({ ...m, hours: (hrs || []).filter((h) => h.staff_id === m.id) })); },
  async saveStaff(x) { const s = await this.session(), pid = pidOf(s);
    if (x.role !== "owner" && myRole() === "owner") { const { data: own } = await sb.from("staff").select("id").eq("provider_id", pid).eq("role", "owner").limit(1);
      if (!own || !own.length) { const me = await this.myProvider();
        const { data: o, error: oe } = await sb.from("staff").insert({ provider_id: pid, name: hiName(me.display_name) || "Me", role: "owner", user_id: s.user.id, bookable: true, sort: 0 }).select("id").single(); if (oe) throw oe;
        await sb.from("bookings").update({ staff_id: o.id }).eq("provider_id", pid).is("staff_id", null).eq("is_block", false).gte("starts_at", new Date(Date.now() - 86400000).toISOString()); } }
    const { hours, id, ...row } = x; row.provider_id = pid; if (row.email) row.email = row.email.trim().toLowerCase() || null;
    const q = id ? sb.from("staff").update(row).eq("id", id).select("*").single() : sb.from("staff").insert(row).select("*").single();
    const { data, error } = await q; if (error) throw error;
    if (hours) { await sb.from("availability").delete().eq("staff_id", data.id);
      if (hours.length) { const { error: he } = await sb.from("availability").insert(hours.map((h) => ({ provider_id: pid, staff_id: data.id, weekday: h.weekday, start_time: h.start_time, end_time: h.end_time }))); if (he) throw he; } }
    return data; },
  async removeStaff(id) { const { error } = await sb.from("staff").update({ active: false, user_id: null }).eq("id", id); if (error) throw error; },
  async rooms() { const s = await this.session(); const { data } = await sb.from("resources").select("*").eq("provider_id", pidOf(s)).eq("active", true).order("sort"); return data || []; },
  async saveRoom(x) { const s = await this.session(), { id, ...row } = x; row.provider_id = pidOf(s);
    const { error } = id ? await sb.from("resources").update(row).eq("id", id) : await sb.from("resources").insert(row); if (error) throw error; },
  async removeRoom(id) { const { error } = await sb.from("resources").update({ active: false }).eq("id", id); if (error) throw error; },
  async teamClaim() { const { data, error } = await sb.rpc("team_claim"); if (error) throw error; return data || []; },
  async payments(bid) { const { data, error } = await sb.from("booking_payments").select("*").eq("booking_id", bid).order("received_at"); if (error) throw error; return data || []; },
  async paymentsRange(from, to) { const sel = "*, bookings(client_name,starts_at,amount,client_phone)";
    const [a, b] = await Promise.all([sb.from("booking_payments").select(sel).gte("received_at", from.toISOString()).lt("received_at", to.toISOString()), sb.from("booking_payments").select(sel).eq("status", "pending")]);
    if (a.error) throw a.error; const seen = new Set(); return [...(a.data || []), ...(b.data || [])].filter((r) => !seen.has(r.id) && seen.add(r.id)); },
  async unmatched() { const sel = "*, bookings(client_name,starts_at)", since = new Date(Date.now() - 90 * 864e5).toISOString();
    const { data, error } = await sb.from("booking_payments").select(sel).in("status", ["pending", "received"]).in("method", ["transfer", "upi", "card", "online"]).is("bank_ref", null).gte("received_at", since).order("received_at");
    if (error) throw error; return data || []; },
  async addPayments(bid, lines) { const s = await this.session(), pid = pidOf(s);
    const rows = lines.filter((l) => Number(l.amount) > 0).map((l) => ({ provider_id: pid, booking_id: bid, amount: Math.round(Number(l.amount) * 100) / 100, method: l.method, status: l.status || "received", source: "desk", ref: l.ref || null }));
    const { data, error } = await sb.from("booking_payments").insert(rows).select("*"); if (error) throw error; return data; },
  async setPayment(id, patch) { const { error } = await sb.from("booking_payments").update(patch).eq("id", id); if (error) throw error; },
  async removePayments(ids) { const { error } = await sb.from("booking_payments").delete().in("id", ids); if (error) throw error; },
  async reportPayment(bid, amount, method, ref) { const { data, error } = await sb.rpc("report_payment", { p_id: bid, p_amount: amount, p_method: method, p_ref: ref || null }); if (error) throw error; return data; },
  async issueInvoice(bid, buyer = {}) { const { data, error } = await sb.rpc("issue_invoice", { p_booking: bid, p_buyer: buyer }); if (error) throw error; return data; },
  async creditNote(invId, amount, reason) { const { data, error } = await sb.rpc("issue_credit_note", { p_invoice: invId, p_amount: amount, p_reason: reason || null }); if (error) throw error; return data; },
  async getInvoice(token) { if (!/^[0-9a-f]{24}$/.test(token)) return null; const { data, error } = await sb.rpc("get_invoice", { p_token: token }); if (error) throw error; return data; },
  async passInvoice(bid) { const { data } = await sb.rpc("pass_invoice", { p_id: bid }); return data || null; },
  async invoicesFor(bid) { const { data } = await sb.from("invoices").select("id,number,kind,total,token,credit_of,issued_at").eq("booking_id", bid).order("issued_at"); return data || []; },
  async providerById(id) { const { data, error } = await sb.from("providers").select("*").eq("id", id).maybeSingle(); if (error) throw error; return data; },
  async clients() { const { data } = await sb.from("clients").select("*"); return data || []; },
  async clubLedger() { const { data } = await sb.from("club_ledger").select("phone,delta,unit,kind,note,created_at").order("created_at", { ascending: false }).limit(20000); return data || []; },
  async addLedger(r) { const s = await this.session(); const { error } = await sb.from("club_ledger").insert({ provider_id: pidOf(s), phone: r.phone, delta: r.delta, unit: r.unit || "pts", kind: r.kind, note: r.note || null }); if (error) throw error; },
  async redemptions() { const { data } = await sb.from("club_redemptions").select("*").eq("status", "ready").order("created_at", { ascending: false }); return data || []; },
  async useRedemption(id) { const { error } = await sb.from("club_redemptions").update({ status: "used", used_at: new Date().toISOString() }).eq("id", id); if (error) throw error; },
  async saveClub(club) { const s = await this.session(); const { error } = await sb.from("providers").update({ club }).eq("id", pidOf(s)); if (error) throw error; },
  async member(bookingId) { if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return null; const { data, error } = await sb.rpc("get_member", { p_booking_id: bookingId }); if (error) throw error; return data; },
  async redeem(bookingId, rid) { const { data, error } = await sb.rpc("redeem_reward", { p_booking_id: bookingId, p_reward_id: rid }); if (error) throw error; return data; },
  async saveClient(phone, patch) { const s = await this.session(); const { data, error } = await sb.from("clients").upsert({ provider_id: pidOf(s), phone, ...patch, updated_at: new Date().toISOString() }, { onConflict: "provider_id,phone" }).select("*").single(); if (error) throw error; return data; },
  async crmMessages() { const { data } = await sb.from("crm_messages").select("client_phone,kind,campaign_id,sent_at").gte("sent_at", new Date(Date.now() - 365 * 86400000).toISOString()).order("sent_at", { ascending: false }).limit(5000); return data || []; },
  async logMessage(m) { const s = await this.session(); await sb.from("crm_messages").insert({ provider_id: pidOf(s), client_phone: m.client_phone, kind: m.kind, campaign_id: m.campaign_id || null }); },
  async campaigns() { const { data } = await sb.from("campaigns").select("*").order("created_at", { ascending: false }).limit(50); return data || []; },
  async addCampaign(c) { const s = await this.session(); const { data, error } = await sb.from("campaigns").insert({ provider_id: pidOf(s), ...c }).select("*").single(); if (error) throw error; return data; },
  async saveCrm(crm) { const s = await this.session(); const { error } = await sb.from("providers").update({ crm }).eq("id", pidOf(s)); if (error) throw error; },
  async forgetClient(phone) { const s = await this.session();
    await sb.from("clients").delete().eq("provider_id", pidOf(s)).eq("phone", phone); await sb.from("crm_messages").delete().eq("provider_id", pidOf(s)).eq("client_phone", phone);
    const { error } = await sb.from("bookings").update({ client_name: "Deleted client", client_phone: "" }).eq("provider_id", pidOf(s)).eq("client_phone", phone); if (error) throw error; },
  async joinList(h, name, phone, source) { const { error } = await sb.rpc("join_list", { p_handle: h, p_name: name, p_phone: phone, p_source: source }); if (error) throw error; },
  async checkinLookup(h, phone) { const { data, error } = await sb.rpc("checkin_lookup", { p_handle: h, p_phone: phone }); if (error) throw error; return data; },
  async savePaymentAccounts(list) { const s = await this.session();
    for (const a of list) { const { error } = await sb.from("payment_accounts").upsert({ provider_id: pidOf(s), gateway: a.gateway, details: a.details || {}, is_primary: !!a.is_primary }, { onConflict: "provider_id,gateway" }); if (error) throw error; } },
  async paymentAccounts() { const { data } = await sb.from("payment_accounts").select("gateway,status,details,is_primary"); return data || []; },
  async waAccount() { const { data } = await sb.from("whatsapp_accounts").select("*").maybeSingle(); return data; },
  async pricing() { const { data, error } = await sb.rpc("slot_pricing"); if (error) throw error; return data; },
  async waRequest(mode) { const s = await this.session(); const { data, error } = await sb.from("whatsapp_accounts").upsert({ provider_id: pidOf(s), mode: mode === "cloud" ? "cloud" : "coexist", status: "requested" }).select("*").single(); if (error) throw error; return data; },
  async waConnect(body) { const s = await this.session(); const r = await fetch(CFG.supabaseUrl + "/functions/v1/slot-wa/connect", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.access_token }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "connect_failed"); return j.account; },
  async waDisconnect() { const s = await this.session(); await fetch(CFG.supabaseUrl + "/functions/v1/slot-wa/disconnect", { method: "POST", headers: { Authorization: "Bearer " + s.access_token } }); },
  async connectStripe(ret) { const s = await this.session(); const r = await fetch(API_URL + "/connect/stripe", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.access_token }, body: JSON.stringify({ return_url: ret }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || "connect_failed"); return j; },
  async refreshStripe() { const s = await this.session(); const r = await fetch(API_URL + "/connect/stripe/refresh", { method: "POST", headers: { Authorization: "Bearer " + s.access_token } }); return r.json(); },
  async savePush(sub) { const s = await this.session(), j = sub.toJSON();
    const { error } = await sb.from("push_subscriptions").upsert({ provider_id: pidOf(s), endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, lang: LANG }, { onConflict: "endpoint" }); if (error) throw error; },
  async payConfig() { try { const r = await fetch(API_URL + "/pay/config"); return await r.json(); } catch { return { stripe: false, razorpay: false }; } },
  async payStart(id, ret) { const r = await fetch(API_URL + "/pay/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ booking_id: id, return_url: ret }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || "payment_failed"); return j; },
  async claim(id, method) { const { error } = await sb.rpc("claim_payment", { p_id: id, p_method: method || "transfer" }); if (error) throw error; },
  async confirm(id) { const { error } = await sb.rpc("confirm_booking", { p_id:id }); if (error) throw error; },
  async release(id) { await sb.rpc("release_hold", { p_id:id }); },
  async homeLink(bookingId) { if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return null; const { data, error } = await sb.rpc("home_link", { p_booking_id: bookingId }); if (error) throw error; return data; },
  async myHome(token) { if (!/^[\w-]{16,40}$/.test(token || "")) return null; const { data, error } = await sb.rpc("my_home", { p_token: token }); if (error) throw error; return data; },
  async buyGift(h, g) { const { data, error } = await sb.rpc("buy_gift", { p_handle: h, p_amount: g.amount, p_buyer_name: g.buyer_name, p_buyer_phone: g.buyer_phone, p_to_name: g.to_name, p_to_phone: g.to_phone || null, p_message: g.message || null }); if (error) throw error; return data; },
  async getGift(code) { if (!/^[A-Za-z0-9]{6,12}$/.test(code || "")) return null; const { data, error } = await sb.rpc("get_gift", { p_code: code }); if (error) throw error; return data; },
  async redeemGift(code, phone) { const { data, error } = await sb.rpc("redeem_gift", { p_code: code, p_phone: phone }); if (error) throw error; return data; },
  async gifts() { const { data, error } = await sb.from("gift_cards").select("*").order("created_at", { ascending: false }).limit(100); if (error) throw error; return data; },
  async setGift(id, status) { const { error } = await sb.from("gift_cards").update({ status, ...(status === "active" ? { paid_at: new Date().toISOString() } : {}) }).eq("id", id); if (error) throw error; },
  async track(h, session, channel, event, ms) { await sb.rpc("track", { p_handle: h, p_session: session, p_channel: channel, p_event: event, p_ms: ms == null ? null : Math.round(ms) }); },
  async funnel() { const since = new Date(Date.now() - 30 * 864e5).toISOString(); const { data, error } = await sb.from("funnel_events").select("session,channel,event,ms,created_at").gte("created_at", since).limit(5000); if (error) throw error; return data; },
  async getPass(id) { if (!/^[0-9a-f-]{36}$/i.test(id)) return null; const { data, error } = await sb.rpc("get_pass", { p_id:id }); if (error) throw error; return data; },
  async reschedule(id, start) { const { error } = await sb.rpc("reschedule_booking", { p_id:id, p_new_start:start.toISOString() }); if (error) throw error; },
  async joinWaitlist(h, sid, day, name, phone) { const { error } = await sb.rpc("join_waitlist", { p_handle:h, p_service_id:sid, p_day:day, p_client_name:name, p_client_phone:phone }); if (error) throw error; },
  async myProvider() { const s = await this.session(); if (!s) return null; if (TEAM_CTX) return this.providerById(TEAM_CTX.pid); const { data, error } = await sb.from("providers").select("*").eq("id", s.user.id).maybeSingle(); if (error) throw error; return data; },
  async saveSetup({ provider, services, hours }) {
    const s = await this.session(), uid = s.user.id;
    const { error: e1 } = await sb.from("providers").upsert({ ...provider, id: uid });
    if (e1) throw (e1.code === "23505" ? new Error("That link name is taken — try another.") : e1);
    const { data: existing } = await sb.from("services").select("id").eq("provider_id", uid);
    const keep = new Set(services.map((x) => x.id).filter(Boolean));
    const gone = (existing || []).map((x) => x.id).filter((id) => !keep.has(id));
    if (gone.length) { const { error } = await sb.from("services").update({ active:false }).in("id", gone); if (error) throw error; }
    const map = {};
    for (const [i, x] of services.entries()) {
      const row = { provider_id:uid, name:x.name, duration_min:x.duration_min, price:x.price, sessions:x.sessions, mode:x.mode || "venue", meet_url:x.meet_url || null,
        kind:x.kind || "appointment", capacity:x.capacity || 1, lastminute_pct:x.lastminute_pct || 0, lastminute_hours:x.lastminute_hours || 3, sort:i, active:true, days: svcDays(x.days), pay_rules: x.pay_rules || null };
      if (x.id) { const { error } = await sb.from("services").update(row).eq("id", x.id); if (error) throw error; map[x.key] = x.id; }
      else { const { data, error } = await sb.from("services").insert(row).select("id").single(); if (error) throw error; map[x.key] = data.id; }
    }
    const { error: e3 } = await sb.from("availability").delete().eq("provider_id", uid).is("staff_id", null); if (e3) throw e3;
    if (hours.length) { const { error } = await sb.from("availability").insert(hours.map((h) => ({ weekday:h.weekday, start_time:h.start_time, end_time:h.end_time, service_id: h.svc ? map[h.svc] || null : null, provider_id: uid }))); if (error) throw error; }
  },
  async bookings(from, to) { const { data, error } = await sb.from("bookings").select("*").neq("status", "released").gte("starts_at", from.toISOString()).lt("starts_at", to.toISOString()).order("starts_at"); if (error) throw error; return data; },
  async passes() { const { data } = await sb.from("passes").select("*").neq("status", "void"); return data || []; },
  async waitlist(fromDay, toDay) { const { data } = await sb.from("waitlist").select("*").gte("day", fromDay).lte("day", toDay).order("created_at"); return data || []; },
  async removeWaitlist(id) { await sb.from("waitlist").delete().eq("id", id); },
  async updateBooking(id, patch) { const { error } = await sb.from("bookings").update(patch).eq("id", id); if (error) throw error; },
  async setPlace(id, address) { const { error } = await sb.rpc("set_booking_place", { p_id: id, p_address: address }); if (error) throw error; },
  async addBooking(row) { const s = await this.session(); const { data, error } = await sb.from("bookings").insert({ ...row, provider_id: pidOf(s) }).select("*").single(); if (error) throw error; return data; },
  // Live engine events (any channel) for this provider's screens.
  live(pid, onEvent) {
    const ch = sb.channel("events-" + pid).on("postgres_changes", { event: "INSERT", schema: "public", table: "booking_events", filter: `provider_id=eq.${pid}` }, (m) => onEvent(m.new)).subscribe();
    return () => sb.removeChannel(ch);
  },
};

// ================= router =================
function go(path) {
  if (HASH) { const h = path.replace(/^\//, "").replace(/^p\//, "p-"); if (location.hash.slice(1) === h) route(); else location.hash = h; return; }
  history.pushState({}, "", path); route();
}
window.addEventListener(HASH ? "hashchange" : "popstate", route);
document.addEventListener("click", (e) => { const a = e.target.closest("a[data-nav]"); if (!a) return; e.preventDefault(); go(a.getAttribute("href")); });
let tickers = [], cleanups = [];
async function route() {
  tickers.forEach(clearInterval); tickers = []; cleanups.forEach((f) => { try { f(); } catch {} }); cleanups = [];
  document.querySelectorAll(".sheet-wrap").forEach((s) => s.remove()); document.body.style.overflow = "";
  const path = (HASH ? "/" + location.hash.slice(1).split("?")[0] : decodeURIComponent(location.pathname)).replace(/\/+$/, "") || "/";
  window.scrollTo(0, 0);
  try {
    if (path === "/") return renderLanding();
    if (path === "/app") { await needOwner(); return renderApp(); }
    if (path === "/start") { await needOwner(); return DEMO ? renderOnboarding() : renderApp(); }
    if (path === "/developers") { await needOwner(); return renderDevelopers(); }
    const pm = path.match(/^\/p[-/]([\w-]+)$/); if (pm) return renderPass(pm[1]);
    const hm = path.match(HASH ? /^\/m-([\w-]{12,40})$/ : /^\/m\/([\w-]{12,40})$/); if (hm) return renderHome(hm[1]);
    const im = path.match(HASH ? /^\/i-([0-9a-z]{16,40})$/ : /^\/i\/([0-9a-z]{16,40})$/); if (im) return renderInvoice(im[1]);
    const gm = path.match(HASH ? /^\/g-([A-Za-z0-9]{6,12})$/ : /^\/g\/([A-Za-z0-9]{6,12})$/); if (gm) return renderGift(gm[1].toUpperCase());
    const handle = path.slice(1).toLowerCase();
    if (/^[a-z0-9-]{3,30}$/.test(handle)) return renderStorefront(handle);
    renderNotFound();
  } catch (e) { console.error(e); $app.innerHTML = `<div class="wrap"><div class="card">${esc(errMsg(e))}</div></div>`; }
}
const VIRAL = `<p class="powered">${t("Booked via")} <a href="/" data-nav>Slot</a> · Run a clinic, class or studio? <a href="/app" data-nav>Get your free booking link in 60s</a></p>`;
const topbar = (right = "") => `<div class="topbar"><a class="brand" href="/" data-nav><span class="logo-mark">S</span>Slot</a>${right}</div>`;
const demoBanner = () => DEMO ? `<div class="banner" dir="ltr"><b>Demo mode.</b> Everything here is saved only in this browser.</div>` : "";

// ================= landing =================
function renderLanding() {
  document.title = "Slot — WhatsApp booking links that get paid";
  $app.innerHTML = `<div class="wrap stack-lg">
    ${topbar(`<a class="btn sm ghost" href="/app" data-nav>${DEMO ? "Open demo" : "Sign in"}</a>`)}
    <section class="hero">
      <span class="pill">Free forever · No app to download</span>
      <h1 style="margin-top:14px">Your time, <em>booked and paid</em> on WhatsApp.</h1>
      <p>Tell Slot how you work in one sentence. Get a booking link for your Instagram bio and WhatsApp status. Clients pick a time, commit, and get a pass. You get a clean daily agenda.</p>
    </section>
    <a class="btn block amber" href="${DEMO ? "/start" : "/app"}" data-nav>Create my free link</a>
    <a class="btn block ghost" href="/demo" data-nav>See a live booking page</a>
    <div class="phone-demo stack">
      <div class="bubble">Hi Dr. Ananya, need an appointment 🙏</div>
      <div class="bubble me">Pick any open time here 👇<br><b>slot.me/dr-ananya</b></div>
      <div class="bubble">🎟 Slot Pass · Thu 6:00 PM · Consult · ₹600 paid</div>
    </div>
    <div class="stack">
      <div class="feature"><i>🎙</i><div><b>Set up by speaking</b><div class="muted small">"Mon to Sat, 5 to 8:30 PM, 15 minutes, ₹600." Your schedule is ready.</div></div></div>
      <div class="feature"><i>🎟</i><div><b>Every booking gets a Slot Pass</b><div class="muted small">QR check-in, countdown, directions, package balance and self-serve reschedule.</div></div></div>
      <div class="feature"><i>👆</i><div><b>Run your day with one thumb</b><div class="muted small">Swipe to complete, add walk-ins in 5 seconds, fill empty slots with one tap.</div></div></div>
      <div class="feature"><i>🔒</i><div><b>No double-booking, ever</b><div class="muted small">Slots lock the instant someone books.</div></div></div>
    </div>
    ${VIRAL}
  </div>`;
}
function renderNotFound() {
  $app.innerHTML = `<div class="wrap stack-lg">${topbar()}<div class="card stack"><h2>Page not found</h2><p class="muted">This link doesn't exist yet.</p><a class="btn block" href="/app" data-nav>Create it — it's free</a></div></div>`;
}

// ================= storefront =================
async function renderStorefront(handle) {
  if (DEMO && handle !== "demo") return renderNotFound();
  const p = await api.providerByHandle(handle);
  if (!p) return renderNotFound();
  const [services, hours, team] = await Promise.all([api.services(p.id), api.hours(p.id), api.team(handle).catch(() => [])]);
  document.title = `Book ${p.display_name} · Slot`;
  const tz = p.timezone, skin = skinFor(p);
  const days = Array.from({ length: 21 }, (_, i) => addDays(todayIn(tz), i));
  const st = { svc: services[0] || null, day: null, part: "all", slot: null, busy: [], wl: false, seats: 1, arrive: ARRIVE };
  const savings = (s) => { if (s.sessions < 2) return 0; const single = services.find((x) => x.sessions === 1 && x.duration_min === s.duration_min && x.price > 0); return single ? Math.max(0, single.price * s.sessions - s.price) : 0; };
  async function loadBusy() { st.busy = await api.busy(handle, dayBoundsUtc(days[0], tz)[0], dayBoundsUtc(days[days.length - 1], tz)[1]); }
  await loadBusy();
  const slotsOn = (k) => st.svc ? computeSlots({ key: k, hours, service: st.svc, busy: st.busy, tz, buffer: p.buffer_min, travel: p.travel_min || 0, services, team, staffId: st.staff }) : [];
  const firstOpen = () => days.find((k) => slotsOn(k).length) || days[0];
  // Who is booking (a personal link from WhatsApp, or a returning visitor) and what they asked for (?svc, ?day, ?t)
  const Q = new URLSearchParams(location.search || location.hash.split("?")[1] || "");
  const tokenIn = Q.get("k") || knownMe(handle);
  const meData = tokenIn ? await api.myHome(tokenIn).catch(() => null) : null;
  st.me = meData && meData.provider && meData.provider.handle === handle ? { name: meData.name, phone: meData.phone, token: tokenIn, next: meData.upcoming[0] || null } : null;
  if (st.me) rememberMe(handle, tokenIn);
  const wantSvc = services.find((s) => s.id === (Q.get("svc") || (meData && meData.usual)));
  if (wantSvc) st.svc = wantSvc;
  st.day = firstOpen();
  if (Q.get("day") && days.includes(Q.get("day"))) st.day = Q.get("day");
  const hhmm = (d) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
  if (/^\d{1,2}:\d{2}$/.test(Q.get("t") || "")) { const want = Q.get("t").padStart(5, "0"), hit = slotsOn(st.day).find((x) => hhmm(x.start) === want); if (hit) st.slot = { start: hit.start, left: hit.left || 1 }; }
  // Measuring: how long from opening the page to a booking, by where people came from.
  const fsid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36), fch = Q.get("k") ? "whatsapp" : ((Q.get("ref") || "web").toLowerCase().slice(0, 20)), ft0 = performance.now();
  const track = (ev) => api.track(handle, fsid, fch, ev, performance.now() - ft0).catch(() => {});
  track("view");

  const rule = () => liveRule(p, st.svc);
  const optNow = () => { const r = rule(); return st.pay && r.options.includes(st.pay) ? st.pay : r.options[0]; };
  const baseTotal = () => st.svc.sessions > 1 ? st.svc.price : priceAt(st.svc, st.slot.start).price * st.seats;
  const ctaText = () => {
    const pr = priceAt(st.svc, st.slot.start), r = rule(), opt = optNow(), total = priceFor(r, opt, baseTotal());
    const dep = dueNow(r, opt, total), pol = opt === "full" ? "full" : opt === "deposit" ? "deposit" : "venue";
    const who = st.staff && team.find((m) => m.id === st.staff);
    return `${t("Lock {when}", { when: `${esc(fmtDate(st.slot.start, tz, { weekday:"short" }))} ${esc(fmtTime(st.slot.start, tz))}` })}${who ? ` · ${esc(firstName(who.name))}` : ""}${st.seats > 1 ? ` · ${st.seats} ${t("Seats").toLowerCase()}` : ""}${total ? (pol === "full" ? " " + t("& pay {x}", { x: money(total, p.currency) }) : pol === "deposit" ? ` · ${t("{x} deposit", { x: money(dep, p.currency) })}` : " · " + money(total, p.currency)) : ""}${pr.pct && st.svc.sessions === 1 ? ` (−${pr.pct}%)` : ""}`;
  };
  const payNote = () => { if (!st.svc.price) return ""; const r = rule(), opt = optNow(), total = priceFor(r, opt, baseTotal()), dep = dueNow(r, opt, total), pol = opt === "full" ? "full" : opt === "deposit" ? "deposit" : opt;
    if (pol === "after") return t("No payment now — you'll get a receipt and a pay link after your session.");
    const ns = p.noshow_fee_pct ? t(" Missed visits are charged {p}% of the price.", { p: p.noshow_fee_pct }) : "";
    if (pol === "full") return t("You'll pay securely right after locking your slot. Cancel up to {h} h before for a refund.", { h: p.cutoff_hours ?? 4 }) + ns;
    if (pol === "deposit") return t("{dep} deposit now to hold it, {rest} at your visit. The deposit is kept if you don't show up.", { dep: money(dep, p.currency), rest: money(total - dep, p.currency) }) + ns;
    return t("Pay at your appointment.") + ns; };
  // More than one way to pay: let the client choose, showing what's due now for each.
  const payChoice = () => { const r = rule(), base = baseTotal(); if (r.options.length < 2 || base <= 0) return "";
    return `<div class="paychoice" role="radiogroup" aria-label="${esc(t("How would you like to pay?"))}"><span class="small" style="font-weight:600">${t("How would you like to pay?")}</span>
      ${r.options.map((o) => { const amt = priceFor(r, o, base), due = dueNow(r, o, amt), on = optNow() === o;
        return `<button type="button" class="pc ${on ? "on" : ""}" data-pay="${o}" role="radio" aria-checked="${on}"><i>${PAY_OPTS[o].i}</i><span><b>${t(PAY_OPTS[o].t)}${o === "full" && r.full_discount_pct ? ` <em class="save">${t("save {p}%", { p: r.full_discount_pct })}</em>` : ""}</b>
          <small>${o === "deposit" ? t("{x} now · {y} at your visit", { x: money(due, p.currency), y: money(amt - due, p.currency) }) : o === "full" ? t("{x} now", { x: money(amt, p.currency) }) + (amt < base ? ` <s>${money(base, p.currency)}</s>` : "") : t(PAY_OPTS[o].s)}</small></span><span class="pc-dot"></span></button>`; }).join("")}</div>`; };
  const draw = () => {
    const all = slotsOn(st.day), parts = ["morning","afternoon","evening"].filter((x) => all.some((s) => daypart(s.mins) === x));
    if (st.part !== "all" && !parts.includes(st.part)) st.part = "all";
    const shown = all.filter((s) => st.part === "all" || daypart(s.mins) === st.part);
    const tzNote = Intl.DateTimeFormat().resolvedOptions().timeZone !== tz ? `<p class="tiny faint">${t("Times in {tz} time.", { tz: esc(tz.replace("_", " ")) })}</p>` : "";
    const dayLabel = fmtDate(keyToUtc(st.day, 720, tz), tz, { weekday:"long", day:"numeric", month:"short" });
    $app.innerHTML = `<div class="wrap stack-lg">
      ${demoBanner()}
      ${langPicker()}
      ${st.me ? `<a class="me-hello" href="${HASH ? "#m-" + st.me.token : "/m/" + st.me.token}" data-nav><span>👋 ${esc(t("Welcome back {name}", { name: firstName(st.me.name) || "" }))}${st.me.next ? `<small>${esc(t("Next visit"))}: ${esc(fmtDate(st.me.next.starts_at, tz, { weekday: "short", day: "numeric", month: "short" }))} · ${esc(fmtTime(st.me.next.starts_at, tz))}</small>` : `<small>${esc(t("Your page: visits, points, gifts"))}</small>`}</span><i>›</i></a>` : ""}
      ${st.arrive ? `<section class="arrive"><div class="glow"></div>
        <div class="tap-orb sm"><span></span><span></span><b>📶</b></div>
        <span class="tiny kick">${esc(t("Welcome to {name}", { name: p.display_name }))}</span>
        <h2>${esc(t("What would you like to do?"))}</h2>
        <div class="arrive-acts">
          <button id="ar-in"><i>✓</i><b>${esc(t("Check in"))}</b><small>${esc(t("I have a booking"))}</small></button>
          <button id="ar-vip"><i>✦</i><b>${esc(t("Join VIP list"))}</b><small>${esc(t("Offers on WhatsApp"))}</small></button>
          <button id="ar-book"><i>＋</i><b>${esc(t("Book"))}</b><small>${esc(t("My next visit"))}</small></button>
        </div></section>` : ""}
      <section class="profile">
        <div class="avatar">${esc(initials(p.display_name))}</div>
        <h1>${esc(p.display_name)}</h1>
        ${p.tagline ? `<p class="muted" style="margin-top:6px">${esc(p.tagline)}</p>` : ""}
        ${p.location ? `<p class="small faint" style="margin-top:4px">📍 ${esc(p.location)}</p>` : ""}
        <div class="prof-acts">${p.whatsapp ? `<a class="wa-book" target="_blank" rel="noopener" href="${waLink(p.whatsapp, t("Hi"))}"><i>💬</i>${esc(t("Chat on WhatsApp"))}</a>` : ""}${p.club && p.club.on && p.club.gifts && p.club.gifts.on ? `<button class="gift-btn" id="giftbtn"><i>🎁</i>${esc(t("Gift card"))}</button>` : ""}</div>
        ${p.club && p.club.on ? `<div class="club-teaser"><i>✦</i><span><b>${esc(p.club.name)}</b> · ${p.club.points && p.club.points.on ? esc(t("earn points on every visit")) : p.club.stamps && p.club.stamps.on ? esc(t("every {n}th visit free", { n: p.club.stamps.every })) : esc(t("members get more"))}${p.club.offpeak && p.club.offpeak.on && p.club.points.on ? ` · <b>${p.club.offpeak.mult}×</b> ${esc(t("off-peak"))}` : ""}</span></div>` : ""}
      </section>
      ${services.length ? `
      <section class="stack">
        <h3>${LANG === "en" ? `Choose ${/^[aeiou]/i.test(skin.session) ? "an" : "a"} ${esc(skin.session.toLowerCase())}` : t("Choose a service")}</h3>
        ${services.map((s) => { const sv = savings(s); return `<button class="svc ${st.svc && st.svc.id === s.id ? "on" : ""}" data-svc="${s.id}">
          <span><strong>${esc(s.name)}</strong><span class="small muted">${s.duration_min} ${t("min")}${s.capacity > 1 ? ` · ${t("Group of up to {n}", { n: s.capacity })}` : ""}${s.sessions > 1 ? ` · ${t("{n} sessions", { n: s.sessions })}` : ""}${s.mode === "online" ? ` · ${t("Online")}` : s.mode === "home" ? ` · 🚗 ${t("Comes to you")}` : ""}${svcDays(s.days) ? ` · ${svcDays(s.days).map((x) => t(WEEKDAYS[x])).join(", ")}` : ""}</span>
          ${sv ? `<span class="pill amber" style="margin-top:6px">${t("Save {x}", { x: money(sv, p.currency) })}</span>` : ""}${s.lastminute_pct ? `<span class="pill" style="margin-top:6px">${t("{p}% off last-minute", { p: s.lastminute_pct })}</span>` : ""}</span>
          <span class="price">${s.price ? money(s.price, p.currency) : t("Free")}</span></button>`; }).join("")}
      </section>
      ${teamFor(team, st.svc).length > 1 ? `<section class="stack">
        <h3>${t("Who would you like?")}</h3>
        <div class="who-row" role="radiogroup"><button class="who ${st.staff ? "" : "on"}" data-who="" role="radio" aria-checked="${!st.staff}"><i class="sdot any">✦</i><span><b>${t("Any available")}</b><small>${t("Most times")}</small></span></button>
          ${teamFor(team, st.svc).map((m) => `<button class="who ${st.staff === m.id ? "on" : ""}" data-who="${m.id}" role="radio" aria-checked="${st.staff === m.id}">${staffDot(m, team.indexOf(m))}<span><b>${esc(m.name)}</b>${m.title ? `<small>${esc(m.title)}</small>` : ""}</span></button>`).join("")}</div>
      </section>` : ""}
      <section class="stack">
        <h3>${t("Pick a day")}</h3>
        ${dayStrip(days, st.day, tz, (k) => hoursFor(hours, st.svc, weekdayOf(k)).length)}
      </section>
      <section class="stack">
        <div class="row between"><h3>${t("Pick a time")}</h3>${parts.length > 1 ? `<div class="pills">${["all", ...parts].map((x) => `<button class="pp ${st.part === x ? "on" : ""}" data-part="${x}">${x === "all" ? t("All") : t(x[0].toUpperCase() + x.slice(1))}</button>`).join("")}</div>` : ""}</div>
        ${shown.length ? `<div class="slots">${shown.map((s) => { const pr = priceAt(st.svc, s.start); return `<button class="slot ${st.slot && +st.slot.start === +s.start ? "on" : ""}" data-slot="${+s.start}">${fmtTime(s.start, tz)}${st.svc.capacity > 1 ? `<small class="sl">${t("{n} left", { n: s.left })}</small>` : pr.pct ? `<small class="sl deal">−${pr.pct}%</small>` : isOffpeak(p.club, s.start, tz) && st.svc.price ? `<small class="sl pts">${p.club.offpeak.mult}× pts</small>` : ""}</button>`; }).join("")}</div>`
          : `<div class="card stack" style="text-align:center"><p class="muted">${t("Fully booked on {day}.", { day: esc(dayLabel) })}</p>
             ${st.wl ? `<label class="f" style="text-align:start"><span>${t("Your name")}</span><input class="input" id="wnm" autocomplete="name"></label>
               <label class="f" style="text-align:start"><span>${t("WhatsApp number")}</span><input class="input" id="wph" type="tel" inputmode="tel" placeholder="+971 50 123 4567"></label>
               <button class="btn block" id="wjoin">${t("Join the waitlist")}</button>`
             : `<button class="btn ghost block" id="wl">${t("Tell me if a slot opens up")}</button>`}</div>`}
        ${tzNote}
      </section>
      ${st.slot ? `
      <section class="card stack" id="details">
        <h3>${t("Your details")}</h3>
        ${st.svc.capacity > 1 && st.svc.sessions === 1 ? `<div class="row between"><span class="small" style="font-weight:600">${t("Seats")}</span><div class="stepper"><button id="sm" aria-label="Fewer">−</button><b id="sv">${st.seats}</b><button id="sp" aria-label="More">+</button></div></div>` : ""}
        ${st.me && st.me.name ? `<div class="me-chip"><span>✓ ${esc(st.me.name)} · +${esc(st.me.phone)}</span><button class="link small" id="notme">${esc(t("Not you?"))}</button><input type="hidden" id="nm" value="${esc(st.me.name)}"><input type="hidden" id="ph" value="${esc(st.me.phone)}"></div>` : `
        <label class="f"><span>${t("Full name")}</span><input class="input" id="nm" autocomplete="name" placeholder="e.g. Aisha Rahman" value="${esc(myContact().name || "")}"></label>
        <label class="f"><span class="wa-lbl"><i class="wa-dot" aria-hidden="true"></i>${t("WhatsApp number")}</span>
          <div class="phone-in">${dialFor(p) ? `<span class="cc">+${dialFor(p)}</span>` : ""}<input class="input" id="ph" type="tel" inputmode="tel" autocomplete="tel" placeholder="${dialFor(p) === "971" ? "50 123 4567" : dialFor(p) ? t("Your number") : "+971 50 123 4567"}" value="${esc(myContact().phone ? (dialFor(p) && myContact().phone.startsWith(dialFor(p)) ? myContact().phone.slice(dialFor(p).length) : "+" + myContact().phone) : "")}"></div>
          <small class="tiny faint">${t("Your booking pass & receipt arrive here")}</small></label>`}
        ${isVisit(st.svc) ? `<label class="f"><span>${esc(t("Where should {name} come?", { name: firstName(p.display_name) }))}</span><textarea class="input addr" id="addr" rows="2" autocomplete="street-address" placeholder="${esc(t("Building, flat / villa no., area · gate code"))}">${esc(savedAddr(handle))}</textarea></label>
        <button type="button" class="link small" id="geo">📍 ${esc(t("Use my current location"))}</button>` : ""}
        ${payChoice()}
        <label class="row small consent" style="gap:8px"><input type="checkbox" id="optin"> ${esc(t("Send me offers & reminders on WhatsApp"))}</label>
        <p class="tiny faint">${st.svc.sessions > 1 ? `Already hold a pass for this? One credit is used — nothing more to pay. ` : ""}<span id="paynote">${payNote()}</span></p>
      </section>
      <div class="sticky-cta"><div class="swipe-cta" id="confirm" role="button" tabindex="0" aria-label="${esc(t("Swipe to book"))}"><span class="sw-fill"></span><span class="sw-label">${ctaText()}</span><span class="sw-knob" aria-hidden="true">→</span></div><small class="sw-hint">${esc(t("Swipe to book"))}</small></div>` : ""}
      ` : `<div class="card empty">${esc(p.display_name)} hasn't added any services yet.</div>`}
      ${VIRAL}
    </div>`;
    bind();
  };
  const keepInputs = () => ({ nm: (document.getElementById("nm") || {}).value, ph: (document.getElementById("ph") || {}).value, ad: (document.getElementById("addr") || {}).value });
  const restore = (k) => { if (k.nm && document.getElementById("nm")) document.getElementById("nm").value = k.nm; if (k.ph && document.getElementById("ph")) document.getElementById("ph").value = k.ph; if (k.ad && document.getElementById("addr")) document.getElementById("addr").value = k.ad; };
  const bind = () => {
    const all = () => slotsOn(st.day);
    $app.querySelectorAll("[data-svc]").forEach((b) => b.onclick = () => { st.svc = services.find((s) => s.id === b.dataset.svc); if (st.staff && !teamFor(team, st.svc).some((m) => m.id === st.staff)) st.staff = null; st.slot = null; st.seats = 1; st.day = firstOpen(); draw(); });
    $app.querySelectorAll("[data-who]").forEach((b) => b.onclick = () => { st.staff = b.dataset.who || null; st.slot = null; if (!slotsOn(st.day).length) st.day = firstOpen(); draw(); });
    $app.querySelectorAll("[data-day]").forEach((b) => b.onclick = () => { st.day = b.dataset.day; st.slot = null; st.wl = false; draw(); });
    $app.querySelectorAll("[data-part]").forEach((b) => b.onclick = () => { st.part = b.dataset.part; draw(); });
    $app.querySelectorAll("[data-slot]").forEach((b) => b.onclick = () => { track("pick"); const k = keepInputs(); st.slot = { start: new Date(+b.dataset.slot), left: (all().find((x) => +x.start === +b.dataset.slot) || {}).left || 1 }; st.seats = Math.min(st.seats, st.slot.left); draw(); restore(k); document.getElementById("details").scrollIntoView({ behavior: "smooth", block: "center" }); });
    const on = $app.querySelector(".day.on"); if (on && !st.arrive) on.scrollIntoView({ inline: "center", block: "nearest" });
    const sm = document.getElementById("sm"), sp = document.getElementById("sp");
    const setSeats = (n) => { st.seats = Math.max(1, Math.min(n, st.slot.left, 10)); document.getElementById("sv").textContent = st.seats; document.querySelector("#confirm .sw-label").innerHTML = ctaText(); };
    if (sm) sm.onclick = () => setSeats(st.seats - 1); if (sp) sp.onclick = () => setSeats(st.seats + 1);
    const wl = document.getElementById("wl"); if (wl) wl.onclick = () => { st.wl = true; draw(); };
    const wj = document.getElementById("wjoin"); if (wj) wj.onclick = async () => {
      wj.disabled = true;
      try { await api.joinWaitlist(handle, st.svc.id, st.day, document.getElementById("wnm").value, normPhone(document.getElementById("wph").value, dialFor(p))); toast("You're on the waitlist. We'll WhatsApp you if a slot frees up."); st.wl = false; draw(); }
      catch (e) { toast(errMsg(e)); wj.disabled = false; }
    };
    const ab = document.getElementById("ar-book"); if (ab) ab.onclick = () => { st.arrive = ""; draw(); $app.querySelector(".svc, .slots") && $app.querySelector(".svc, .slots").scrollIntoView({ behavior: "smooth", block: "center" }); };
    const av = document.getElementById("ar-vip"); if (av) av.onclick = () => {
      const s = sheet(`<h3>${esc(t("Join {name}'s VIP list", { name: p.display_name }))}</h3><p class="small muted">${esc(t("First to hear about open slots, offers and birthday treats. On WhatsApp, never spam. Leave any time."))}</p>
        <label class="f"><span>${t("Your name")}</span><input class="input" id="vn" autocomplete="name"></label>
        <label class="f"><span>${t("WhatsApp number")}</span><input class="input" id="vp" type="tel" inputmode="tel" autocomplete="tel" placeholder="+971 50 123 4567"></label>
        <button class="liquid-btn block" id="vgo"><span>${esc(t("Yes, add me"))}</span></button>`);
      s.el.querySelector("#vgo").onclick = async () => { const n = s.el.querySelector("#vn").value.trim(), ph = normPhone(s.el.querySelector("#vp").value, dialFor(p));
        if (n.length < 2) return toast(ERRORS.name_required); if (digits(ph).length < 8) return toast(ERRORS.phone_required);
        try { await api.joinList(handle, n, ph, ARRIVE === "qr" ? "qr" : "nfc"); s.el.querySelector(".sheet, .sheet-body, h3").parentElement.innerHTML = `<div class="done-burst">✦</div><h3 style="text-align:center">${esc(t("You're on the list, {name}!", { name: firstName(n) }))}</h3><p class="muted" style="text-align:center">${esc(t("Watch WhatsApp for your first treat."))}</p>`; }
        catch (e) { toast(errMsg(e)); } }; };
    const ai = document.getElementById("ar-in"); if (ai) ai.onclick = () => {
      const s = sheet(`<h3>${esc(t("Check in"))}</h3><label class="f"><span>${t("WhatsApp number you booked with")}</span><input class="input" id="cip" type="tel" inputmode="tel" autocomplete="tel" placeholder="+971 50 123 4567"></label>
        <button class="liquid-btn block" id="cigo"><span>${esc(t("I'm here"))}</span></button>`);
      s.el.querySelector("#cigo").onclick = async () => { const ph = normPhone(s.el.querySelector("#cip").value, dialFor(p)); if (digits(ph).length < 8) return toast(ERRORS.phone_required);
        try { const r = await api.checkinLookup(handle, ph);
          if (!r) return toast(t("No booking found around now for that number. You can book below."));
          const when = fmtTime(r.starts_at, tz);
          s.el.querySelector("#cigo").parentElement.innerHTML = `<div class="done-burst">✓</div><h3 style="text-align:center">${esc(t("You're checked in for {time}", { time: when }))}</h3>
            ${p.whatsapp ? `<a class="btn block wa" target="_blank" rel="noopener" href="${waLink(p.whatsapp, `Hi! I'm here for my ${when} booking 👋`)}">${esc(t("Tell {name} I'm here", { name: firstName(p.display_name) }))}</a>` : ""}
            <a class="btn block ghost" href="${HASH ? "#p-" + r.booking_id : "/p/" + r.booking_id}" data-nav>${esc(t("Open my pass"))}</a>`; }
        catch (e) { toast(errMsg(e)); } }; };
    $app.querySelectorAll("[data-pay]").forEach((b) => b.onclick = () => { st.pay = b.dataset.pay;
      $app.querySelectorAll("[data-pay]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
      const lb = document.querySelector("#confirm .sw-label"); if (lb) lb.innerHTML = ctaText(); const pn = document.getElementById("paynote"); if (pn) pn.innerHTML = payNote(); });
    const geo = document.getElementById("geo"); if (geo) geo.onclick = () => {
      if (!navigator.geolocation) return toast(t("Type the address instead — location isn't available here."));
      geo.textContent = t("Finding you…");
      navigator.geolocation.getCurrentPosition((pos) => { const a = document.getElementById("addr"), pin = `https://maps.google.com/?q=${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)}`;
        a.value = (a.value.replace(/\s*https:\/\/maps\.google\.com\/\?q=\S+/g, "").trim() + "\n" + pin).trim(); geo.textContent = "✓ " + t("Location pinned — add the flat or villa number"); },
        () => { geo.textContent = "📍 " + t("Use my current location"); toast(t("Couldn't get your location — type the address instead.")); }, { enableHighAccuracy: true, timeout: 10000 }); };
    const nm0 = document.getElementById("notme"); if (nm0) nm0.onclick = () => { try { localStorage.removeItem("slot_me_" + handle); } catch {} st.me = null; draw(); };
    const gb = document.getElementById("giftbtn"); if (gb) gb.onclick = () => giftSheet(handle, p, st.me);
    const c = document.getElementById("confirm");
    let sw = null;
    if (c) sw = swipeToConfirm(c, async () => {
      const name = document.getElementById("nm").value.trim(), phone = normPhone(document.getElementById("ph").value, document.querySelector(".phone-in .cc") ? dialFor(p) : "");
      if (name.length < 2) { sw.reset(); return toast(ERRORS.name_required); }
      if (digits(phone).length < 8) { sw.reset(); return toast(ERRORS.phone_required); }
      const addr = isVisit(st.svc) ? (document.getElementById("addr") || {}).value.trim() : "";
      if (isVisit(st.svc) && addr.length < 6) { sw.reset(); document.getElementById("addr").focus(); return toast(t("Add the address so {name} knows where to come.", { name: firstName(p.display_name) })); }
      c.classList.add("busy"); c.querySelector(".sw-label").textContent = t("Locking your slot…");
      try { const opt = optNow(), prepay = dueNow(rule(), opt, priceFor(rule(), opt, baseTotal())) > 0;
        const res = prepay ? await api.hold(handle, st.svc.id, st.slot.start, name, phone, st.seats, st.staff, opt) : await api.book(handle, st.svc.id, st.slot.start, name, phone, st.seats, st.staff, opt);
        saveContact(name, phone);
        if (addr) { saveAddr(handle, addr); await api.setPlace(res.booking_id, addr).catch(() => {}); }
        if (document.getElementById("optin") && document.getElementById("optin").checked) api.joinList(handle, name, phone, "booking").catch(() => {});
        track("book"); sessionStorage.setItem("slot_fresh", res.booking_id); go(`/p/${res.booking_id}`); }
      catch (e) { toast(errMsg(e)); st.slot = null; await loadBusy(); draw(); }
    });
  };
  draw();
  if (Q.get("gift")) giftSheet(handle, p, st.me);
  else if (st.slot) { const d = document.getElementById("details"); if (d) d.scrollIntoView({ block: "center" }); }
}

// Swipe-to-book: drag the knob across to confirm (Enter or Space with a keyboard). A plain tap only nudges, so nobody books by accident.
function swipeToConfirm(el, onDone) {
  const knob = el.querySelector(".sw-knob"), fill = el.querySelector(".sw-fill"), rtl = getComputedStyle(el).direction === "rtl", sign = rtl ? -1 : 1;
  let x0 = null, max = 0, done = false;
  const set = (x) => { knob.style.transform = `translateX(${sign * x}px)`; fill.style.width = `${x + knob.offsetWidth + 8}px`; };
  const back = () => { knob.style.transition = fill.style.transition = "transform .25s ease, width .25s ease"; set(0); setTimeout(() => { knob.style.transition = fill.style.transition = ""; }, 260); };
  const finish = () => { done = true; set(el.clientWidth - knob.offsetWidth - 8); if (navigator.vibrate) navigator.vibrate(12); onDone(); };
  el.addEventListener("pointerdown", (e) => { if (done || el.classList.contains("busy")) return; x0 = e.clientX; max = el.clientWidth - knob.offsetWidth - 8; try { el.setPointerCapture(e.pointerId); } catch {} });
  el.addEventListener("pointermove", (e) => { if (x0 == null) return; set(Math.max(0, Math.min(max, sign * (e.clientX - x0)))); });
  el.addEventListener("pointerup", (e) => { if (x0 == null) return; const dx = sign * (e.clientX - x0); x0 = null;
    if (dx > max * 0.78) finish(); else { if (dx < 6) { el.classList.remove("nudge"); void el.offsetWidth; el.classList.add("nudge"); } back(); } });
  el.addEventListener("pointercancel", () => { x0 = null; back(); });
  el.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !done) { e.preventDefault(); finish(); } });
  return { reset: () => { done = false; el.classList.remove("busy"); back(); } };
}

// ================= The customer's own page ("My <business>") =================
// Opened from any WhatsApp message with a personal link. No app, no login: the link is the key.
const homeUrl = (token) => HASH ? `${base()}#m-${token}` : `${origin}/m/${token}`;
const giftUrl = (code) => HASH ? `${base()}#g-${code}` : `${origin}/g/${code}`;
const bookUrl = (handle, o = {}) => { const q = new URLSearchParams(Object.entries(o).filter(([, v]) => v != null && v !== "")); const qs = q.toString();
  return HASH ? `${base()}#${handle}${qs ? "?" + qs : ""}` : `${origin}/${handle}${qs ? "?" + qs : ""}`; };
const rememberMe = (handle, token) => { try { if (handle && token) localStorage.setItem("slot_me_" + handle, token); } catch {} };
const knownMe = (handle) => { try { return localStorage.getItem("slot_me_" + handle) || ""; } catch { return ""; } };

async function renderHome(token) {
  const d = await api.myHome(token).catch(() => null);
  if (!d) return renderNotFound();
  const p = d.provider, tz = p.timezone, cur = p.currency, first = firstName(d.name) || "";
  rememberMe(p.handle, token);
  document.title = `${p.display_name} · Slot`;
  const full = await api.providerByHandle(p.handle).catch(() => null), services = full ? await api.services(full.id).catch(() => []) : [];
  if (full) p.id = full.id;
  const usual = d.usual && (services.find((s) => s.id === d.usual) || (d.past.find((b) => b.service_id === d.usual) && { id: d.usual, name: d.past.find((b) => b.service_id === d.usual).service_name }));
  const passHref = (id) => HASH ? "#p-" + id : "/p/" + id;
  const next = d.upcoming[0], more = d.upcoming.slice(1);
  const gifts = p.club && p.club.on && p.club.gifts && p.club.gifts.on;
  const when = (b) => `${fmtDate(b.starts_at, tz, { weekday: "long", day: "numeric", month: "short" })} · ${fmtTime(b.starts_at, tz)}`;
  $app.innerHTML = `<div class="wrap stack-lg home">
    ${demoBanner()}
    <header class="h-top"><div class="avatar sm">${esc(initials(p.display_name))}</div><div class="h-who"><small>${esc(t("Your page at"))}</small><b>${esc(p.display_name)}</b></div>
      ${p.whatsapp ? `<a class="h-wa" target="_blank" rel="noopener" href="${waLink(p.whatsapp, t("Hi"))}" aria-label="WhatsApp">💬</a>` : ""}</header>
    <h1 class="h-hi">${first ? esc(t("Hi {name}", { name: first })) + " 👋" : esc(t("Welcome back")) + " 👋"}</h1>
    ${next ? `<a class="h-next" href="${passHref(next.id)}" data-nav>
        <span class="h-k">${esc(next.status === "held" ? t("Waiting for payment") : t("Your next visit"))}</span>
        <b>${esc(fmtDate(next.starts_at, tz, { weekday: "long", day: "numeric", month: "short" }))}</b>
        <strong>${esc(fmtTime(next.starts_at, tz))}</strong>
        <span>${esc(next.service_name)}${next.duration_min ? ` · ${next.duration_min} ${t("min")}` : ""}</span>
        <em>${esc(t("Open pass · change · directions"))} →</em></a>
      ${more.map((b) => `<a class="h-row" href="${passHref(b.id)}" data-nav><span><b>${esc(b.service_name)}</b><small>${esc(when(b))}</small></span><i>›</i></a>`).join("")}`
      : `<div class="h-none"><b>${esc(t("No upcoming visits"))}</b><span class="small muted">${esc(t("Pick a time that suits you — it takes a few seconds."))}</span></div>`}
    <a class="h-book" href="${bookUrl(p.handle, { k: token, svc: usual ? usual.id : "" })}" data-nav>
      <span><small>${esc(usual ? t("Your usual") : t("Book a visit"))}</small><b>${esc(usual ? usual.name : t("See times"))}</b>${usual && usual.price != null ? `<em>${usual.duration_min ? usual.duration_min + " " + t("min") + " · " : ""}${usual.price ? money(usual.price, cur) : t("Free")}</em>` : ""}</span><i>→</i></a>
    ${usual ? `<a class="link small" style="text-align:center;display:block" href="${bookUrl(p.handle, { k: token })}" data-nav>${esc(t("Book something else"))}</a>` : ""}
    <div id="h-club"></div>
    ${gifts ? `<a class="h-gift" href="${bookUrl(p.handle, { k: token, gift: 1 })}" data-nav><i>🎁</i><span><b>${esc(t("Send a gift card"))}</b><small>${esc(t("They choose the time, you choose the treat"))}</small></span><em>›</em></a>` : ""}
    ${d.gifts.length ? `<section class="stack"><h3>${esc(t("Gift cards you sent"))}</h3>${d.gifts.map((g) => `<a class="h-row" href="${HASH ? "#g-" + g.code : "/g/" + g.code}" data-nav><span><b>${money(g.amount, cur)} → ${esc(g.to)}</b><small>${esc(t({ pending: "Waiting for payment", active: "Ready to use", redeemed: "Used", void: "Cancelled" }[g.status] || g.status))}</small></span><i>›</i></a>`).join("")}</section>` : ""}
    ${d.past.length ? `<section class="stack"><div class="row between"><h3>${esc(t("Your visits"))}</h3>${d.visits ? `<span class="pill">${d.visits} ✓</span>` : ""}</div>
      ${d.past.map((b) => `<div class="h-row"><span><b>${esc(b.service_name)}</b><small>${esc(when(b))}</small></span><a class="btn xs ghost" href="${bookUrl(p.handle, { k: token, svc: b.service_id })}" data-nav>${esc(t("Again"))}</a></div>`).join("")}</section>` : ""}
    <div class="h-foot">
      ${p.location ? `<a class="btn block ghost" target="_blank" rel="noopener" href="${esc(mapsFor(p))}">📍 ${esc(p.location)}</a>` : ""}
      ${p.whatsapp ? `<a class="btn block wa" target="_blank" rel="noopener" href="${waLink(p.whatsapp, t("Hi"))}">${esc(t("Message {name}", { name: firstName(p.display_name) }))}</a>` : ""}
      <p class="tiny faint" style="text-align:center">${esc(t("This page is yours — every WhatsApp message from {name} opens it. Keep the link private.", { name: p.display_name }))}</p>
    </div>
    ${VIRAL}
  </div>`;
  // The member card, with rewards to claim — uses their latest booking as the key.
  const anchor = (d.upcoming[0] || d.past[0] || {}).id;
  if (d.member && anchor) clubSection(anchor, p, document.getElementById("h-club")).catch(() => {});
}

// ================= Gift card page (the code in the link is the secret) =================
async function renderGift(code) {
  const g = await api.getGift(code).catch(() => null);
  if (!g) return renderNotFound();
  const p = g.provider, club = p.club || {};
  document.title = `${t("A gift from {name}", { name: g.from })} · ${p.display_name}`;
  $app.innerHTML = `<div class="wrap stack-lg">
    ${demoBanner()}
    <div class="gift-card ${g.status}"><div class="gc-shine"></div>
      <div class="row between"><span class="gc-biz">${esc(p.display_name)}</span><span class="gc-tag">🎁 ${esc(t("Gift card"))}</span></div>
      <div class="gc-amt">${money(g.amount, g.currency)}</div>
      <div class="gc-to">${esc(t("For {name}", { name: g.to }))}<br><small>${esc(t("From {name}", { name: g.from }))}</small></div>
      <div class="gc-code">${esc(g.code)}</div></div>
    ${g.message ? `<blockquote class="gift-msg" dir="auto">“${esc(g.message)}”</blockquote>` : ""}
    <div id="gift-act" class="stack"></div>
    ${VIRAL}
  </div>`;
  const act = document.getElementById("gift-act");
  if (g.status === "pending") act.innerHTML = `<div class="paynote">⏳ ${esc(t("{name} will activate this gift as soon as the payment is confirmed.", { name: p.display_name }))}</div>
    ${p.whatsapp ? `<a class="btn block wa" target="_blank" rel="noopener" href="${waLink(p.whatsapp, `Hi! About gift card ${g.code} (${money(g.amount, g.currency)}) — how do I pay?`)}">${esc(t("Ask {name} how to pay", { name: firstName(p.display_name) }))}</a>` : ""}`;
  else if (g.status === "active") {
    act.innerHTML = `<p class="muted" style="text-align:center">${esc(t("Add it to your wallet with your WhatsApp number, then book whenever you like."))}</p>
      <label class="f"><span>${esc(t("WhatsApp number"))}</span><input class="input" id="gph" type="tel" inputmode="tel" autocomplete="tel" placeholder="+971 50 123 4567"></label>
      <button class="liquid-btn block" id="gred"><span>${esc(t("Add {x} to my wallet", { x: money(g.amount, g.currency) }))}</span></button>`;
    act.querySelector("#gred").onclick = async () => { const b = act.querySelector("#gred"); b.disabled = true;
      try { const r = await api.redeemGift(g.code, act.querySelector("#gph").value); rememberMe(p.handle, r.home);
        act.innerHTML = `<div class="done-burst">✦</div><h3 style="text-align:center">${esc(t("{x} is in your wallet", { x: money(r.amount, r.currency) }))}</h3>
          <a class="liquid-btn block" href="${bookUrl(p.handle, { k: r.home })}" data-nav><span>${esc(t("Book a visit"))}</span></a>
          <a class="btn block ghost" href="${HASH ? "#m-" + r.home : "/m/" + r.home}" data-nav>${esc(t("Open my {name} page", { name: p.display_name }))}</a>`;
      } catch (e) { toast(errMsg(e)); b.disabled = false; } };
  } else act.innerHTML = `<div class="paynote">${esc(t(g.status === "redeemed" ? "This gift has been added to a wallet." : "This gift card is no longer valid."))}</div>`;
}

// Buying a gift card on the booking page: pick an amount, who it's for, a note — then send it on WhatsApp.
function giftSheet(handle, p, me) {
  const g = (p.club && p.club.gifts) || {}, amounts = (g.amounts && g.amounts.length ? g.amounts : [100, 250, 500]).slice(0, 4);
  let amt = amounts[1] || amounts[0];
  const s = sheet(`<h3>🎁 ${esc(t("Send a gift card"))}</h3>
    <p class="small muted">${esc(t("They get a beautiful card on WhatsApp and book whenever they like at {name}.", { name: p.display_name }))}</p>
    <div class="chips" id="gamts">${amounts.map((a) => `<button class="chipb ${a === amt ? "on" : ""}" data-a="${a}">${money(a, p.currency)}</button>`).join("")}</div>
    <label class="f"><span>${esc(t("Their name"))}</span><input class="input" id="gto" autocomplete="off"></label>
    <label class="f"><span>${esc(t("A note (optional)"))}</span><input class="input" id="gmsg" maxlength="240" placeholder="${esc(t("Happy birthday! Treat yourself ✨"))}"></label>
    ${me ? `<div class="me-chip">✓ ${esc(t("From {name}", { name: me.name || "" }))} · +${esc(me.phone)}</div>` : `
    <label class="f"><span>${esc(t("Your name"))}</span><input class="input" id="gbn" autocomplete="name"></label>
    <label class="f"><span>${esc(t("Your WhatsApp number"))}</span><input class="input" id="gbp" type="tel" inputmode="tel" autocomplete="tel" placeholder="+971 50 123 4567"></label>`}
    <button class="liquid-btn block" id="ggo"><span>${esc(t("Create gift card"))}</span></button>
    <p class="tiny faint">${esc(t("You pay {name} directly. The card works once they confirm your payment.", { name: p.display_name }))}</p>`);
  s.el.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => { amt = +b.dataset.a; s.el.querySelectorAll("[data-a]").forEach((x) => x.classList.toggle("on", x === b)); });
  s.el.querySelector("#ggo").onclick = async () => { const b = s.el.querySelector("#ggo"); b.disabled = true;
    const to = s.el.querySelector("#gto").value.trim(), msg = s.el.querySelector("#gmsg").value.trim();
    try { const r = await api.buyGift(handle, { amount: amt, to_name: to, message: msg, buyer_name: me ? me.name || "Customer" : s.el.querySelector("#gbn").value, buyer_phone: me ? me.phone : s.el.querySelector("#gbp").value });
      const link = giftUrl(r.code);
      s.el.querySelector("#ggo").parentElement.innerHTML = `<div class="done-burst">🎁</div><h3 style="text-align:center">${esc(t("Gift card {code} is ready", { code: r.code }))}</h3>
        <a class="liquid-btn block" target="_blank" rel="noopener" href="${waShare(`🎁 ${to}, a ${money(amt, p.currency)} gift card for ${p.display_name}!${msg ? `\n“${msg}”` : ""}\n${link}`)}"><span>${esc(t("Send it on WhatsApp"))}</span></a>
        ${p.whatsapp ? `<a class="btn block ghost" target="_blank" rel="noopener" href="${waLink(p.whatsapp, `Hi! I bought gift card ${r.code} (${money(amt, p.currency)}). How can I pay?`)}">${esc(t("Pay {name}", { name: firstName(p.display_name) }))}</a>` : ""}`;
    } catch (e) { toast(errMsg(e)); b.disabled = false; } };
}

// ================= Invoice — a wallet-style card (the token in the link is the secret) =================
async function renderInvoice(token) {
  const inv = await api.getInvoice(token);
  if (!inv) return renderNotFound();
  const cur = inv.currency, tz = inv.timezone || "UTC", sk = SKINS[inv.skin] || SKINS.general, credit = inv.kind === "credit_note";
  const due = credit ? 0 : Math.max(0, Number(inv.total) - Number(inv.paid_total) - (inv.credits || []).reduce((a, c) => a + Number(c.total), 0));
  const t2 = inv.tax || {}, rate = Number(t2.rate) || 0, link = invoiceUrl(token);
  document.title = `${inv.number} · ${inv.seller.name}`;
  const taxRows = !rate ? "" : t2.split ? `<div class="iv-r"><span>CGST ${rate / 2}%</span><b>${money(Number(inv.tax_total) / 2, cur)}</b></div><div class="iv-r"><span>SGST ${rate / 2}%</span><b>${money(Number(inv.tax_total) / 2, cur)}</b></div>`
    : `<div class="iv-r"><span>${esc(t2.name || "VAT")} ${rate}%</span><b>${money(inv.tax_total, cur)}</b></div>`;
  $app.innerHTML = `<div class="wrap stack-lg inv-wrap">
    ${demoBanner()}
    <article class="inv-card ${credit ? "credit" : due ? "due" : "paid"}">
      <div class="iv-top"><span class="iv-logo">${esc(initials(inv.seller.name))}</span><span class="iv-biz"><b>${esc(inv.seller.name)}</b>${inv.seller.address ? `<small>${esc(inv.seller.address)}</small>` : ""}</span><span class="iv-kind">${sk.icon || "🧾"}</span></div>
      <div class="iv-title">${esc(inv.title)}</div>
      <div class="iv-total"><small>${credit ? t("Credited") : t("Total")}</small><b>${money(inv.total, cur)}</b>
        <span class="iv-state">${credit ? `↩ ${t("Credit for {n}", { n: esc(inv.credit_of || "") })}` : due ? `${t("Paid {x}", { x: money(inv.paid_total, cur) })} · <em>${t("{x} due", { x: money(due, cur) })}</em>` : `✓ ${t("Paid in full")}`}</span></div>
      <div class="iv-meta"><div><small>${t("Number")}</small><b>${esc(inv.number)}</b></div><div><small>${t("Issued")}</small><b>${esc(fmtDate(inv.issued_at, tz, { day: "numeric", month: "short", year: "numeric" }))}</b></div></div>
      <div class="pass-tear"></div>
      <div class="iv-lines">${(inv.lines || []).map((l) => `<div class="iv-line"><span><b>${esc(l.name)}${Number(l.qty) > 1 ? ` × ${l.qty}` : ""}</b>${l.when ? `<small>${esc(l.when)}</small>` : ""}</span><b>${money(l.total, cur)}${l.list ? ` <s>${money(l.list, cur)}</s>` : ""}</b></div>`).join("")}</div>
      <div class="iv-sum">${rate ? `<div class="iv-r"><span>${t("Before tax")}</span><b>${money(inv.subtotal, cur)}</b></div>${taxRows}` : ""}<div class="iv-r big"><span>${t("Total")}${rate && t2.inclusive ? ` <small>${t("incl. tax")}</small>` : ""}</span><b>${money(inv.total, cur)}</b></div></div>
      ${(inv.payments || []).length ? `<div class="iv-pays"><small>${t("Paid with")}</small><div>${inv.payments.map((x) => `<span class="iv-pay">${(PAY_METHODS[x.method] || PAY_METHODS.other)[0]} ${esc(t((PAY_METHODS[x.method] || PAY_METHODS.other)[1]))} · ${money(x.amount, cur)}</span>`).join("")}</div></div>` : ""}
      ${(inv.credits || []).length ? `<div class="iv-pays"><small>${t("Credit notes")}</small><div>${inv.credits.map((c) => `<a class="iv-pay" href="${esc(invoiceUrl(c.token))}">↩ ${esc(c.number)} · ${money(c.total, cur)}</a>`).join("")}</div></div>` : ""}
      ${inv.reason ? `<p class="tiny" style="opacity:.75">${esc(inv.reason)}</p>` : ""}
      <div class="iv-parties">
        <div><small>${t("From")}</small><b>${esc(inv.seller.name)}</b>${inv.seller.tax_id ? `<span>${esc(inv.seller.country === "IN" ? "GSTIN" : inv.seller.country === "AE" ? "TRN" : (inv.seller.tax_name || "VAT") + " no.")} ${esc(inv.seller.tax_id)}</span>` : ""}${inv.seller.phone ? `<span>+${esc(digits(inv.seller.phone))}</span>` : ""}</div>
        <div><small>${t("To")}</small><b>${esc(inv.buyer && inv.buyer.name || "")}</b>${inv.buyer && inv.buyer.tax_id ? `<span>${esc(inv.seller.country === "IN" ? "GSTIN" : "TRN")} ${esc(inv.buyer.tax_id)}</span>` : ""}${inv.buyer && inv.buyer.address ? `<span>${esc(inv.buyer.address)}</span>` : ""}</div>
      </div>
      <div class="iv-qr"><div class="qr-box">${qrSvg(inv.qr || link, 104)}</div><small>${inv.qr ? t("ZATCA e-invoice QR — scan with the VAT app") : t("Scan to open this invoice")}</small></div>
    </article>
    <div class="iv-actions no-print">
      <a class="btn block wa" target="_blank" rel="noopener" href="${waShare(`${inv.title.split(" · ")[0]} ${inv.number} from ${inv.seller.name} — ${money(inv.total, cur)}: ${link}`)}">${t("Share on WhatsApp")}</a>
      <div class="grid2"><button class="btn ghost" id="ivpdf">⬇ ${t("Save as PDF")}</button><button class="btn ghost" id="ivwal" title="${esc(t("Coming soon"))}">🪪 ${t("Add to Wallet")}</button></div>
      <p class="tiny faint" style="text-align:center">${t("Issued electronically by {name} with Slot. Invoices are never edited; corrections are made with a credit note.", { name: esc(inv.seller.name) })}</p>
    </div>
    ${VIRAL}
  </div>`;
  document.getElementById("ivpdf").onclick = () => window.print();
  document.getElementById("ivwal").onclick = () => toast(t("Apple & Google Wallet passes are coming — save the PDF or keep this link for now."));
}

// ================= Slot Pass =================
// Member card on the Slot Pass: earn, burn, tiers, plans, wallet, invite.
async function clubSection(bookingId, p, slot) {
  let d = null; try { d = await api.member(bookingId); } catch {} if (!d || !slot) return;
  const c = d.club, m = d.member, tz = p.timezone, T = tierOf(c, m.tier_points), cur = p.currency;
  const pts = Math.floor(m.points), first = firstName(d.name);
  const rewards = c.rewards && c.rewards.on ? c.rewards.list.slice().sort((a, z) => a.cost - z.cost) : [];
  const stampFull = c.stamps && c.stamps.on && m.stamps >= c.stamps.every;
  slot.innerHTML = `<section class="club-sec">
    <div class="row between"><h3>✦ ${esc(c.name)}</h3>${m.plan ? `<span class="pill">♛ ${esc(m.plan)}</span>` : ""}</div>
    ${clubCardHtml({ club: c, biz: p.display_name, name: d.name, points: m.points, tp: m.tier_points, cash: m.cash, stamps: m.stamps, plan: m.plan }, "tilt")}
    ${T.next ? `<div class="tiernext"><div class="row between small"><span>${esc(T.tier.name)}</span><span><b>${Math.ceil(T.next.min - m.tier_points).toLocaleString(LOCALE)}</b> ${t("points to")} ${esc(T.next.name)}</span></div><div class="mc-bar solid"><i style="width:${T.pct}%"></i></div>
      ${T.next.perks.length ? `<p class="tiny faint">${esc(T.next.name)} ${t("unlocks")}: ${esc(T.next.perks.slice(0, 2).join(" · "))}</p>` : ""}</div>` : ""}
    ${T.tier && T.tier.perks.length ? `<div class="perks">${T.tier.perks.map((x) => `<span>✓ ${esc(x)}</span>`).join("")}</div>` : ""}
    ${m.claims.length ? `<div class="claims">${m.claims.map((r) => `<div class="claim"><span><b>${esc(r.title)}</b><small>${t("Show this code at the desk")}</small></span><span class="code big">${esc(r.code)}</span></div>`).join("")}</div>` : ""}
    ${c.stamps && c.stamps.on ? `<div class="stampcard"><div class="stamps">${Array.from({ length: c.stamps.every }, (_, i) => `<i class="${i < m.stamps ? "on" : ""}">${i === c.stamps.every - 1 ? "🎁" : "●"}</i>`).join("")}</div>
      <div class="row between small"><span>${esc(c.stamps.reward)}</span>${stampFull ? `<button class="btn xs amber" data-claim="stamp_card">${t("Claim")}</button>` : `<span class="faint">${Math.max(0, c.stamps.every - m.stamps)} ${t("to go")}</span>`}</div></div>` : ""}
    ${rewards.length ? `<div class="onb-q">${t("Spend your points")}</div><div class="rewards">${rewards.map((r) => { const ok = pts >= r.cost; return `<button class="reward ${ok ? "ok" : ""}" data-claim="${esc(r.id)}" ${ok ? "" : "disabled"}>
      <i>${esc(r.icon || "🎁")}</i><b>${esc(r.title)}</b><small>${r.cost.toLocaleString(LOCALE)} pts</small>${ok ? "" : `<em><span style="width:${Math.min(100, Math.round(pts / r.cost * 100))}%"></span></em>`}</button>`; }).join("")}</div>` : ""}
    ${c.offpeak && c.offpeak.on && c.points.on ? `<div class="paynote">⚡ ${t("Earn {m}× points when you book {days} before {time}.", { m: c.offpeak.mult, days: c.offpeak.days.map((x) => WEEKDAYS[x]).join(", "), time: fmtTime(keyToUtc(todayIn(tz), c.offpeak.before, tz), tz) })}</div>` : ""}
    ${c.plans && c.plans.on && !m.plan ? `<div class="onb-q">${t("Become a member")}</div><div class="plans">${c.plans.list.map((pl) => `<div class="plan"><div class="row between"><b>♛ ${esc(pl.name)}</b><span><b>${money(pl.price, cur)}</b><small>/${t("month")}</small></span></div>
      <ul>${pl.perks.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${p.whatsapp ? `<a class="btn sm block" target="_blank" rel="noopener" href="${waLink(p.whatsapp, `Hi ${p.display_name}! I'd like to join the ${pl.name} membership (${money(pl.price, cur)}/month). — ${d.name}`)}">${t("Join")}</a>` : ""}</div>`).join("")}</div>` : ""}
    ${c.wallet && c.wallet.on ? `<div class="wallet"><div class="row between"><span><small class="faint">${t("Wallet")}</small><b>${money(m.cash, cur)}</b></span><span class="faint tiny">${t("Top up and get more")}</span></div>
      <div class="chips">${c.wallet.packs.map((pk) => p.whatsapp ? `<a class="chipb sm" target="_blank" rel="noopener" href="${waLink(p.whatsapp, `Hi! I'd like to top up my ${c.name} wallet: pay ${money(pk.pay, cur)}, get ${money(pk.get, cur)}. — ${d.name}`)}">${money(pk.pay, cur)} → <b>${money(pk.get, cur)}</b></a>` : "").join("")}</div></div>` : ""}
    ${c.referral && c.referral.on ? `<a class="btn block ghost" target="_blank" rel="noopener" href="${waShare(`I love ${p.display_name} ✦ Book with my invite and get ${c.referral.give} ${c.name} points on your first visit (say ${first} sent you): ${linkFor(p.handle)}`)}">🤝 ${t("Invite a friend — you both get points")}</a>` : ""}
    ${c.circle && c.circle.on ? `<p class="tiny faint" style="text-align:center">◎ ${t("Part of Slot Circle — points travel to partner businesses.")}</p>` : ""}
  </section>`;
  slot.querySelectorAll("[data-claim]").forEach((b) => b.onclick = async () => { b.disabled = true;
    try { const r = await api.redeem(bookingId, b.dataset.claim);
      sheet(`<div class="done-burst">🎁</div><h3 style="text-align:center">${esc(r.title)}</h3><p class="muted" style="text-align:center">${t("Show this code at the desk")}</p><div class="code huge">${esc(r.code)}</div>`, { onClose: () => clubSection(bookingId, p, slot) });
    } catch (e) { toast(errMsg(e)); b.disabled = false; } });
  const card = slot.querySelector(".mcard.tilt"); if (card && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const mv = (x, y) => { const r = card.getBoundingClientRect(), dx = (x - r.left) / r.width - .5, dy = (y - r.top) / r.height - .5; card.style.transform = `perspective(700px) rotateY(${dx * 14}deg) rotateX(${-dy * 14}deg)`; card.style.setProperty("--mx", `${(dx + .5) * 100}%`); card.style.setProperty("--my", `${(dy + .5) * 100}%`); };
    card.addEventListener("pointermove", (e) => mv(e.clientX, e.clientY)); card.addEventListener("pointerleave", () => { card.style.transform = ""; });
  }
}

async function renderPass(id) {
  const pass = await api.getPass(id);
  if (!pass) return renderNotFound();
  const p = pass.provider, svc = pass.service, tz = p.timezone;
  if (pass.status === "held" || pass.status === "released") return renderCheckout(id, pass);
  const sess = DEMO ? { user: { id: p.id } } : await api.session().catch(() => null);
  const isOwner = !!(sess && sess.user && sess.user.id === p.id);
  let fresh = false; try { fresh = sessionStorage.getItem("slot_fresh") === id; sessionStorage.removeItem("slot_fresh"); } catch {}
  document.title = `Slot Pass · ${svc.name}`;
  const start = new Date(pass.starts_at), end = new Date(pass.ends_at), link = passLink(id);
  const owed = Number(pass.amount) || 0;
  const kind = pass.status === "cancelled" ? "cancelled" : pass.status === "completed" ? "done" : pass.credits ? "credit" : pass.paid || !owed ? "paid" : "due";
  const pre = Number(pass.prepaid) || 0, rest = Math.max(0, owed - pre), ps = pass.payment_status || "none";
  const statusLabel = t({ cancelled:"Cancelled", done:"Completed", credit:"Package credit", paid: owed ? "Paid & confirmed" : "Confirmed",
    due: ps === "verify" ? "Confirmed · payment being checked" : pre ? "Confirmed · deposit paid" : "Confirmed · payment due" }[kind]);
  const canResched = pass.status === "confirmed" && Date.now() < +start - p.cutoff_hours * 3600000;
  const visit = isVisit(svc);
  const where = svc.mode === "online" ? (svc.meet_url ? { label:t("Join video call"), href:svc.meet_url } : null) : visit ? null : mapsFor(p) ? { label:t("Directions"), href:mapsFor(p) } : null;
  const credits = pass.credits ? (() => { const left = pass.credits.total - pass.credits.used; return `<div class="credits"><span>${Array.from({ length: pass.credits.total }, (_, i) => `<i class="${i < left ? "on" : ""}"></i>`).join("")}</span><b>${left} of ${pass.credits.total} left</b></div>`; })() : "";
  const msgToProvider = `Hi ${p.display_name}, I've booked *${svc.name}* on *${fmtDate(start, tz)} at ${fmtTime(start, tz)}*. My Slot Pass: ${link}`;
  $app.innerHTML = `<div class="wrap stack-lg">
    ${demoBanner()}
    ${fresh ? `<div class="booked-burst"><b>🎉 ${t("You're booked, {name}!", { name: esc(pass.client_first) })}</b><span class="small muted">${t("Save this pass — it's your ticket.")}</span></div>` : ""}
    <article class="pass ${kind}">
      <div class="row between"><span class="pass-status">${esc(statusLabel)}</span><span class="small" style="opacity:.8" id="cd">${esc(countdown(start, end))}</span></div>
      <div class="pass-when">${esc(fmtDate(start, tz, { weekday:"long", day:"numeric", month:"short" }))}<br>${esc(fmtTime(start, tz))}</div>
      <div class="pass-what"><b>${esc(svc.name)}</b> · ${svc.duration_min} min${(pass.seats || 1) > 1 ? ` · ${pass.seats} seats` : ""}<br><span style="opacity:.75">${pass.staff_name ? `${t("with {name}", { name: esc(pass.staff_name) })} · ${esc(p.display_name)}` : `with ${esc(p.display_name)}`}${svc.mode === "online" ? " · Online" : visit ? " · " + t("comes to you") : p.location ? ` · ${esc(p.location)}` : ""}</span></div>
      ${pass.topic ? `<div class="pass-topic">📘 ${esc(pass.topic)}</div>` : ""}
      ${credits}
      <div class="pass-tear"></div>
      <div class="row between" style="align-items:center">
        <div class="stack" style="gap:4px"><span class="tiny" style="opacity:.7">${pass.credits ? t("Paid by") : owed ? (pass.paid ? t("Paid") : pre ? t("Paid {x} · at visit", { x: money(pre, p.currency) }) : t("Amount due")) : t("Price")}</span>
          <b style="font-size:20px">${pass.credits && !owed ? t("Pass credit") : owed ? money(pass.paid ? owed : rest, p.currency) : t("Free")}${Number(pass.list_price) > owed && owed ? ` <s style="opacity:.6;font-size:14px;font-weight:500">${money(pass.list_price, p.currency)}</s>` : ""}</b>
          ${owed && taxLine(p, owed) ? `<span class="tiny" style="opacity:.75">${esc(taxLine(p, owed))}</span>` : ""}
          <span class="tiny" style="opacity:.7">${t("Show this QR at check-in")}</span></div>
        <div class="qr-box">${qrSvg(link, 112)}</div>
      </div>
    </article>
    ${visit && ["confirmed", "completed"].includes(pass.status) ? `<div class="visit-card"><div><span class="tiny faint">${esc(t("{name} comes to", { name: firstName(p.display_name) }))}</span>
      <p id="vaddr">${pass.address ? esc(pass.address.replace(/\s*https:\/\/maps\.google\.com\/\?q=\S+/, "")) || "📍 " + esc(t("Pinned location")) : `<b class="rose-t">${esc(t("Address missing — add it so they can find you"))}</b>`}</p></div>
      ${pass.status === "confirmed" && +start > Date.now() ? `<button class="btn sm ghost" id="eaddr">${pass.address ? t("Edit") : t("Add")}</button>` : ""}</div>` : ""}
    ${ps === "verify" ? `<div class="paynote">💸 ${t("{name} is checking your payment. Your slot is confirmed.", { name: esc(firstName(p.display_name)) })}</div>` : ""}
    ${ps === "refund_due" ? `<div class="paynote rose">Your payment arrived just after the time was taken. ${esc(firstName(p.display_name))} will refund you — or message them to pick another time.</div>` : ""}
    ${pass.status === "confirmed" && rest > 0 && !pass.paid && ps !== "verify" && liveRule(p, svc).options.some((o) => o === "full" || o === "deposit") ? `<button class="btn block liquid-btn" id="paynow"><span>${t("Pay {x} now", { x: money(rest, p.currency) })}</span></button><button class="btn block ghost" id="paidnow" hidden>${t("I've paid")}</button>` : ""}
    <div id="invslot"></div>
    ${["confirmed", "completed"].includes(pass.status) && rest > 0 && !pass.paid && !pass.credits ? `<button class="link small" id="partpaid" style="display:block;margin:0 auto">${t("Paid some of it already? Tell {name}", { name: esc(firstName(p.display_name)) })}</button>` : ""}
    ${pass.status === "confirmed" ? `
    <div class="pass-actions">
      <a class="qa" target="_blank" rel="noopener" href="${gcalLink({ title:`${svc.name} with ${p.display_name}`, start, end, details:`Slot Pass: ${link}`, location: svc.mode === "online" ? svc.meet_url || "" : p.location || "" })}"><i>📅</i>${t("Add to calendar")}</a>
      <button class="qa" id="rs" ${canResched ? "" : "disabled"}><i>🔁</i>${t("Reschedule")}</button>
      ${where ? `<a class="qa" target="_blank" rel="noopener" href="${esc(where.href)}"><i>${svc.mode === "online" ? "🎥" : "📍"}</i>${where.label}</a>` : visit && p.whatsapp ? `<a class="qa" target="_blank" rel="noopener" href="${waLink(p.whatsapp, `Hi ${firstName(p.display_name)}, about my ${svc.name} on ${fmtDate(start, tz)} at ${fmtTime(start, tz)}: `)}"><i>💬</i>${t("Message {name}", { name: esc(firstName(p.display_name)) })}</a>` : `<button class="qa" disabled><i>📍</i>${t("Directions")}</button>`}
    </div>
    ${!canResched ? `<p class="tiny faint" style="text-align:center">Online rescheduling closes ${p.cutoff_hours} h before the start. Message ${esc(firstName(p.display_name))} instead.</p>` : ""}
    ${!HASH ? `<a class="link small" style="display:block;text-align:center" href="${icsUrl({ title:`${svc.name} with ${p.display_name}`, start, end, description:link })}" download="slot-pass.ics">Apple / Outlook calendar file</a>` : ""}
    ${p.whatsapp ? `<a class="btn block wa" target="_blank" rel="noopener" href="${waLink(p.whatsapp, msgToProvider)}">${t(fresh ? "Send my pass to {name}" : "Message {name} on WhatsApp", { name: esc(firstName(p.display_name)) })}</a>` : ""}
    <button class="btn block ghost" id="sharep">${t("Save / share this pass")}</button>` : ""}
    <div id="clubsec"></div>
    ${isOwner && ["confirmed","completed"].includes(pass.status) ? `<section class="card stack desk"><div class="row between"><h3>Front desk</h3><span class="pill">Only you see this</span></div>
      ${pass.status === "confirmed" ? `<button class="btn block" id="dk-in">✓ Checked in — mark complete${owed && !pass.paid ? " & paid" : ""}</button>
      <div class="grid2">${owed && !pass.paid ? `<button class="btn ghost" id="dk-paid">Mark paid</button>` : "<span></span>"}<button class="btn ghost" id="dk-ns">No-show</button></div>` : `<p class="small muted">Completed. Nothing else to do.</p>`}</section>` : ""}
    <a class="btn block ghost" href="/${esc(p.handle)}" data-nav>${t("Book another time")}</a>
    ${VIRAL}
  </div>`;
  api.homeLink(id).then((tok) => { if (!tok) return; rememberMe(p.handle, tok); const at = $app.querySelector(".pass-actions") || $app.querySelector(".pass");
    if (at && !$app.querySelector(".home-card")) at.insertAdjacentHTML("afterend", `<a class="home-card" href="${HASH ? "#m-" + tok : "/m/" + tok}" data-nav><i>✦</i><span><b>${esc(t("Your {name} page", { name: p.display_name }))}</b><small>${esc(t("Visits, points and rebooking in one tap — no app needed"))}</small></span><em>›</em></a>`); }).catch(() => {});
  const desk = (patch, msg) => async () => { try { await api.updateBooking(id, patch); toast(msg); renderPass(id); } catch (e) { toast(errMsg(e)); } };
  const dIn = document.getElementById("dk-in"); if (dIn) dIn.onclick = desk({ status: "completed", paid: true }, "Checked in ✓");
  const dPaid = document.getElementById("dk-paid"); if (dPaid) dPaid.onclick = desk({ paid: true }, "Marked paid");
  const dNs = document.getElementById("dk-ns"); if (dNs) dNs.onclick = desk({ status: "no_show" }, "Marked no-show");
  tickers.push(setInterval(() => { const el = document.getElementById("cd"); if (el) el.textContent = countdown(start, end); }, 30000));
  if (pass.status !== "cancelled") clubSection(id, p, document.getElementById("clubsec"));
  const pn = document.getElementById("paynow"), pd = document.getElementById("paidnow");
  if (pn) pn.onclick = async () => { pn.disabled = true; const r = await startPayment(id, { onClaim: () => { pd.hidden = false; } }); pn.disabled = false;
    if (r && r.mode === "demo") demoPaySheet(id, r.amount, p.currency, () => renderPass(id)); if (r && r.mode === "none") toast("Pay at your visit."); };
  if (pd) pd.onclick = async () => { try { await api.claim(id, "transfer"); } catch {} toast("Thanks! The payment will be checked."); renderPass(id); };
  const sp = document.getElementById("sharep");
  if (sp) sp.onclick = async () => { const text = `My Slot Pass — ${svc.name}, ${fmtDate(start, tz)} ${fmtTime(start, tz)}: ${link}`; try { if (navigator.share) return await navigator.share({ title:"Slot Pass", text, url:link }); } catch { return; } copy(link, "Pass link copied"); };
  api.passInvoice(id).then((tok) => { const el = document.getElementById("invslot"); if (tok && el) el.innerHTML = `<a class="inv-link" href="${esc(invoiceUrl(tok))}" data-nav><span>🧾</span><b>${t("Your invoice")}</b><em>›</em></a>`; }).catch(() => {});
  // Remote split: part online, part by transfer or UPI — the business checks it against their bank.
  const pp = document.getElementById("partpaid"); if (pp) pp.onclick = () => {
    const methods = p.currency === "INR" ? ["upi", "transfer", "card"] : ["transfer", "card", "cash"];
    const m = sheet(`<h3>${esc(t("Tell {name} what you paid", { name: firstName(p.display_name) }))}</h3>
      <p class="small muted">${esc(t("{x} is still open on this booking. They'll check it and your pass updates.", { x: money(rest, p.currency) }))}</p>
      <label class="f"><span>${t("Amount")} (${esc(p.currency)})</span><input class="input" id="rpa" type="number" min="1" inputmode="decimal" value="${rest}"></label>
      <div class="chips" id="rpm">${methods.map((k, i) => `<button class="chipb ${i ? "" : "on"}" data-m="${k}">${PAY_METHODS[k][0]} ${esc(t(PAY_METHODS[k][1]))}</button>`).join("")}</div>
      <label class="f"><span>${t("Reference (optional)")}</span><input class="input" id="rpr" maxlength="120" placeholder="${esc(t("e.g. transfer ref or UPI transaction ID"))}"></label>
      <button class="btn block" id="rpgo">${t("Send to {name}", { name: esc(firstName(p.display_name)) })}</button>`);
    let meth = methods[0]; m.el.querySelectorAll("#rpm .chipb").forEach((b) => b.onclick = () => { meth = b.dataset.m; m.el.querySelectorAll("#rpm .chipb").forEach((x) => x.classList.toggle("on", x === b)); });
    m.el.querySelector("#rpgo").onclick = async () => { const amt = Number(m.el.querySelector("#rpa").value);
      try { await api.reportPayment(id, amt, meth, m.el.querySelector("#rpr").value.trim()); m.close(); toast(t("Sent ✓ — they'll confirm once it shows in their account.")); renderPass(id); } catch (e) { toast(/amount_invalid/.test(String(e && e.message)) ? t("That's more than what's open on this booking.") : errMsg(e)); } }; };
  const ea = document.getElementById("eaddr"); if (ea) ea.onclick = () => {
    const m = sheet(`<h3>${esc(t("Where should {name} come?", { name: firstName(p.display_name) }))}</h3>
      <textarea class="input addr" id="na" rows="3" placeholder="${esc(t("Building, flat / villa no., area · gate code"))}">${esc(pass.address || savedAddr(p.handle))}</textarea>
      <button class="btn block" id="nasave">${esc(t("Save address"))}</button>`);
    m.el.querySelector("#nasave").onclick = async () => { const v = m.el.querySelector("#na").value.trim(); if (v.length < 6) return toast(t("Add a little more detail — building and flat or villa number."));
      try { await api.setPlace(id, v); saveAddr(p.handle, v); m.close(); toast(t("Address saved ✓")); renderPass(id); } catch (e) { toast(errMsg(e)); } }; };
  const rs = document.getElementById("rs");
  if (rs && canResched) rs.onclick = async () => {
    const [hours, busy] = await Promise.all([api.hours(p.id), api.busy(p.handle, new Date(), new Date(Date.now() + 22 * 86400000))]);
    const t = await pickSlot({ p, service: svc, hours, busy, excludeRange: [pass.starts_at, pass.ends_at] });
    if (!t) return;
    try { await api.reschedule(id, t); toast("Moved! Your pass is updated."); renderPass(id); } catch (e) { toast(errMsg(e)); }
  };
}

// Checkout for a held slot: the seat is locked while the client pays the deposit (or the full price).
// Card/Apple Pay (Stripe) and Razorpay confirm through a signed webhook; UPI and the business's own link
// are confirmed by the client and verified by the business.
async function startPayment(id, { onClaim } = {}) {
  let r;
  try { r = await api.payStart(id, HASH ? "" : `${origin}/p/${id}`); } catch (e) { toast(errMsg(e)); return null; }
  if (r.mode === "stripe" || r.mode === "razorpay") { location.href = r.url; return r; }
  if (r.mode === "upi") { location.href = r.url; onClaim && onClaim(r); return r; }
  if (r.mode === "link") { window.open(r.url, "_blank", "noopener"); onClaim && onClaim(r); return r; }
  return r;
}
function demoPaySheet(id, amount, currency, done) {
  const s = sheet(`<div class="liquid-pay">
      <div class="lp-orb"></div>
      <span class="pill grey">Demo checkout</span>
      <b class="lp-amt">${money(amount, currency)}</b>
      <p class="small muted">In the live app this opens Stripe (Apple Pay, Google Pay, cards) or Razorpay / UPI. No real money moves here.</p>
      <div class="paygrid">${[["💳","Card"],["📱","Apple Pay"],["🟢","Google Pay"],["📲","UPI"]].map(([i, l]) => `<button class="payb" data-demo><i>${i}</i>${l}</button>`).join("")}</div>
    </div>`);
  s.el.querySelectorAll("[data-demo]").forEach((x) => x.onclick = async () => { x.classList.add("on"); x.innerHTML = `<i>⏳</i>Paying…`;
    try { await api.demoPay(id, amount); s.close(); done(); } catch (e) { s.close(); toast(errMsg(e)); done(); } });
}

async function renderCheckout(id, pass) {
  const p = pass.provider, svc = pass.service, tz = p.timezone, start = new Date(pass.starts_at), owed = Number(pass.amount) || 0;
  const expired = pass.status === "released" || +new Date(pass.hold_expires_at) < Date.now();
  const due = Number(pass.deposit) || owed, later = Math.max(0, owed - due);
  let returning = false; try { returning = new URLSearchParams(location.search).get("paid") === "1"; } catch {}
  document.title = "Complete your booking · Slot";
  if (!expired && due <= 0) { try { await api.confirm(id); sessionStorage.setItem("slot_fresh", id); } catch {} return renderPass(id); }
  $app.innerHTML = `<div class="wrap stack-lg">
    ${demoBanner()}
    <div class="hold-card liquid ${expired ? "gone" : ""}">
      <div class="lq-blob a"></div><div class="lq-blob b"></div>
      <span class="pass-status">${t(expired ? "Hold expired" : returning ? "Confirming your payment" : "Slot held for you")}</span>
      <div class="hold-timer" id="ht">${expired ? "0:00" : "15:00"}</div>
      <p class="small" style="opacity:.85">${t(expired ? "This time was released so others can book it." : returning ? "Your bank is talking to us — this takes a few seconds." : "Nobody else can take this time while you pay.")}</p>
      <div class="pass-tear"></div>
      <div class="row between"><span>${esc(svc.name)}${(pass.seats || 1) > 1 ? ` · ${pass.seats} seats` : ""}</span><b>${esc(fmtDate(start, tz, { weekday:"short", day:"numeric", month:"short" }))}, ${esc(fmtTime(start, tz))}</b></div>
      <div class="row between"><span>${t("with {name}", { name: esc(p.display_name) })}</span><b>${money(owed, p.currency)}${Number(pass.list_price) > owed && owed ? ` <s style="opacity:.6;font-size:13px">${money(pass.list_price, p.currency)}</s>` : ""}</b></div>
    </div>
    ${expired ? `<a class="btn block amber" href="/${esc(p.handle)}" data-nav>${t("Pick a time again")}</a>` : `
      <div class="paybox stack">
        <div class="due-row"><span>${t(later ? "Deposit to hold it" : "To pay now")}</span><b>${money(due, p.currency)}</b></div>
        ${later ? `<div class="due-row soft"><span>${t("At your visit")}</span><b>${money(later, p.currency)}</b></div>` : ""}
        <button class="btn block liquid-btn" id="pay"><span>${t("Pay {x}", { x: money(due, p.currency) })}</span></button>
        <p class="tiny faint" style="text-align:center" id="gwnote">${esc(GW_NOTE[DEMO ? "demo" : p.gateway] || GW_NOTE.link)} · 🔒 ${t("Encrypted")}</p>
        ${IN_APP && (DEMO || p.gateway === "stripe") ? `<div class="inapp-hint"><span>${IS_IOS ? "" : ""}${t("You're inside {app}. Apple Pay and Google Pay work best in your browser.", { app: IN_APP })}</span>
          <a class="btn sm ghost" href="${esc(openOutside(location.href))}">${t(IS_IOS ? "Open in Safari" : "Open in Chrome")}</a>
          <button class="link tiny" id="cplink">${t("Or copy the link")}</button></div>` : ""}
        <button class="btn block ghost" id="paid" hidden>${t("I've paid — confirm my slot")}</button>
        ${Number(pass.deposit) > 0 && Number(pass.deposit) < Number(pass.amount) ? `<p class="tiny faint" style="text-align:center">The deposit comes off your total. It's kept if you miss the visit${p.noshow_fee_pct ? ` (missed visits: ${p.noshow_fee_pct}% of the price)` : ""}.</p>` : ""}
        <button class="link small" id="rel" style="display:block;margin:0 auto">${t("Cancel and release this time")}</button>
      </div>`}
    ${VIRAL}
  </div>`;
  if (expired) return;
  const exp = +new Date(pass.hold_expires_at);
  const tick = () => { const left = Math.max(0, exp - Date.now()), el = document.getElementById("ht"); if (!el) return;
    el.textContent = `${Math.floor(left / 60000)}:${pad(Math.floor(left / 1000) % 60)}`; el.classList.toggle("low", left < 120000);
    if (left <= 0) renderPass(id); };
  tick(); tickers.push(setInterval(tick, 1000));
  const finish = () => { sessionStorage.setItem("slot_fresh", id); renderPass(id); };
  if (returning) { // Back from Stripe/Razorpay: wait for the signed webhook to confirm.
    let n = 0; tickers.push(setInterval(async () => { n++; const ps = await api.getPass(id).catch(() => null);
      if (ps && ps.status === "confirmed") { history.replaceState({}, "", location.pathname); finish(); }
      else if (n === 20) { const g = document.getElementById("gwnote"); if (g) g.textContent = "Still waiting for the bank. If money left your account, your slot will confirm on its own — you can close this page."; } }, 2500));
  }
  const paid = document.getElementById("paid");
  const showClaim = () => { paid.hidden = false; paid.classList.add("pulse-once"); };
  document.getElementById("pay").onclick = async (e) => {
    const btn = e.currentTarget; btn.disabled = true; btn.querySelector("span").textContent = t("Opening secure checkout…");
    const r = await startPayment(id, { onClaim: showClaim });
    btn.disabled = false; btn.querySelector("span").textContent = t("Pay {x}", { x: money(due, p.currency) });
    if (!r) return;
    if (r.mode === "demo") demoPaySheet(id, r.amount, p.currency, finish);
    if (r.mode === "none") { try { await api.confirm(id); toast("Booked — pay at your visit"); finish(); } catch (err) { toast(errMsg(err)); renderPass(id); } }
  };
  paid.onclick = async () => { paid.disabled = true; paid.textContent = "Confirming…";
    try { await api.claim(id, "transfer"); finish(); } catch (e) { toast(errMsg(e)); renderPass(id); } };
  const cpl = document.getElementById("cplink"); if (cpl) cpl.onclick = () => copy(location.href, t("Link copied — paste it in Safari or Chrome"));
  document.getElementById("rel").onclick = async () => { await api.release(id); toast("Released"); go(`/${p.handle}`); };
}

const taxLine = (p, amount) => { const r = Number(p.tax_rate) || 0; if (!r || !amount) return ""; const part = p.prices_include_tax === false ? amount * r / 100 : amount - amount / (1 + r / 100);
  return `${p.prices_include_tax === false ? "+" : "Incl."} ${p.tax_name || "VAT"} ${r}% · ${money(Math.round(part * 100) / 100, p.currency)}${p.tax_id ? ` · ${p.tax_name || "VAT"} ${p.tax_id}` : ""}`; };
// ================= boot =================
if (!HASH && "serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", route); else route();
