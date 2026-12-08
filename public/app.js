/* Slot — Time-to-Cash OS. Single-file PWA, no build step.
   DEMO mode (data in this browser) runs until config.js has Supabase keys. */
(() => {
"use strict";

// ================= config & constants =================
const CFG = window.SLOT_CONFIG || {};
const DEMO = !(CFG.supabaseUrl && CFG.supabaseKey);
const HASH = !!window.SLOT_HASH; // hosted-preview mode: routes live in #name
const sb = DEMO ? null : window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey);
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
const depositFor = (p, amount) => { const a = Number(amount) || 0, pol = payPolicy(p); if (a <= 0 || pol === "venue") return 0; if (pol === "full") return a; return Math.min(a, Math.max(1, Math.round(a * (p.deposit_pct || 20)) / 100)); };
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
function computeSlots({ key, hours, service, busy, tz, buffer, excludeRange, travel = 0, services = null }) {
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
      const left = seatsLeft(service, start, end, blocked, pd, travel * 60000);
      if (!left) continue;
      seen.add(t); out.push({ start, end, mins: t, label: minToHHMM(t), left });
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
function storyImage(p, link) {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const x = c.getContext("2d");
  x.fillStyle = "#0F3D33"; x.fillRect(0, 0, 1080, 1920);
  x.fillStyle = "#FFB547"; x.beginPath(); x.arc(980, 160, 260, 0, 7); x.fill();
  x.fillStyle = "#F5F1E8"; x.font = `600 44px ${FONT_B}`; x.fillText("Book your next slot with", 90, 380);
  x.font = `800 112px ${FONT_D}`; let y = wrapText(x, p.display_name, 90, 510, 900, 118);
  if (p.tagline) { x.font = `500 42px ${FONT_B}`; x.globalAlpha = .8; y = wrapText(x, p.tagline, 90, y + 10, 900, 56); x.globalAlpha = 1; }
  x.fillStyle = "#fff"; roundRect(x, 240, 920, 600, 600, 48); x.fill(); drawQR(x, link, 270, 950, 540);
  x.fillStyle = "#F5F1E8"; x.font = `700 46px ${FONT_D}`; x.textAlign = "center"; x.fillText(link.replace(/^https?:\/\//, "").replace(/\?.*$/, ""), 540, 1650);
  x.font = `500 36px ${FONT_B}`; x.globalAlpha = .75; x.fillText("Scan or tap the link · Pick a time · Done", 540, 1720); x.globalAlpha = .5; x.fillText("Powered by Slot", 540, 1840);
  return c;
}
function posterImage(p, link, slots, tz, when = "today") {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const x = c.getContext("2d");
  x.fillStyle = "#FFB547"; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = "#10201C"; x.font = `700 40px ${FONT_B}`; x.fillText(p.display_name.toUpperCase(), 80, 130);
  x.font = `800 110px ${FONT_D}`; wrapText(x, `${slots.length} ${when === "today" ? "last-minute " : ""}slot${slots.length > 1 ? "s" : ""} open ${when}`, 80, 280, 920, 112);
  let yy = 640; x.font = `700 54px ${FONT_D}`;
  slots.slice(0, 6).forEach((s, i) => { const col = i % 2, row = Math.floor(i / 2); x.fillStyle = "#0F3D33"; roundRect(x, 80 + col * 470, yy + row * 120, 440, 96, 48); x.fill(); x.fillStyle = "#F5F1E8"; x.textAlign = "center"; x.fillText(fmtTime(s.start, tz), 300 + col * 470, yy + row * 120 + 66); x.textAlign = "left"; });
  x.fillStyle = "#fff"; roundRect(x, 80, 1060, 220, 220, 24); x.fill(); drawQR(x, link, 90, 1070, 200);
  x.fillStyle = "#10201C"; x.font = `700 46px ${FONT_D}`; x.fillText("Tap to claim →", 340, 1150); x.font = `500 34px ${FONT_B}`; x.fillText(link.replace(/^https?:\/\//, "").replace(/\?.*$/, ""), 340, 1205);
  return c;
}
function deskPoster(p, link) {
  const c = document.createElement("canvas"); c.width = 1240; c.height = 1754; const x = c.getContext("2d");
  x.fillStyle = "#F5F1E8"; x.fillRect(0, 0, 1240, 1754);
  x.fillStyle = "#0F3D33"; x.fillRect(0, 0, 1240, 520);
  x.fillStyle = "#FFB547"; x.font = `700 46px ${FONT_B}`; x.fillText("SCAN TO BOOK", 100, 170);
  x.fillStyle = "#F5F1E8"; x.font = `800 104px ${FONT_D}`; wrapText(x, p.display_name, 100, 300, 1040, 110);
  x.fillStyle = "#fff"; roundRect(x, 270, 620, 700, 700, 48); x.fill(); drawQR(x, link, 300, 650, 640);
  x.fillStyle = "#10201C"; x.textAlign = "center"; x.font = `700 54px ${FONT_D}`; x.fillText("Your next visit in 3 taps", 620, 1440);
  x.font = `500 38px ${FONT_B}`; x.fillStyle = "#4A5A55"; x.fillText("Point your phone camera here · pick a time · get your pass", 620, 1510);
  x.font = `700 40px ${FONT_D}`; x.fillStyle = "#0F3D33"; x.fillText(link.replace(/^https?:\/\//, "").replace(/\?.*$/, ""), 620, 1600);
  x.font = `500 30px ${FONT_B}`; x.fillStyle = "#8A968F"; x.fillText("Powered by Slot", 620, 1690);
  return c;
}
function roundRect(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
async function imageSheet(canvas, title, filename, shareText) {
  const url = canvas.toDataURL("image/png");
  let file = null; try { const blob = await new Promise((r) => canvas.toBlob(r, "image/png")); file = new File([blob], filename, { type: "image/png" }); } catch {}
  const canShare = file && navigator.canShare && navigator.canShare({ files: [file] });
  const s = sheet(`<h3>${esc(title)}</h3>
    <img src="${url}" alt="" style="width:100%;border-radius:16px;border:1px solid var(--line)">
    ${canShare ? `<button class="btn block wa" id="sh">Share image</button>` : ""}
    ${!HASH ? `<a class="btn block ghost" href="${url}" download="${esc(filename)}">Save image</a>` : ""}
    <p class="tiny faint" style="text-align:center">Or press and hold the image to save it, then post it to your WhatsApp Status.</p>
    ${shareText ? `<button class="btn block ghost" id="cp">Copy caption</button>` : ""}`);
  const sh = s.el.querySelector("#sh"); if (sh) sh.onclick = async () => { try { await navigator.share({ files: [file], text: shareText || "" }); } catch {} };
  const cp = s.el.querySelector("#cp"); if (cp) cp.onclick = () => copy(shareText, "Caption copied");
}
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
function waPhone({ title, sub, note, ask, flow, chips = [], start, onWebOpen, onWebClose }) {
  const wrap = document.createElement("div"); wrap.className = "wap-wrap";
  wrap.innerHTML = `<div class="wap" role="dialog" aria-modal="true" aria-label="WhatsApp preview">
    <header class="wap-top"><button class="wap-back" aria-label="Close">‹</button><div class="wap-av">${esc(initials(title))}</div>
      <div class="wap-who"><b>${esc(title)}</b><small id="wap-st">${esc(sub)}</small></div><span class="wap-ic" aria-hidden="true">⋮</span></header>
    <div class="wap-body" id="wap-body"><div class="wap-day">Today</div><div class="wap-note">${esc(note)}</div></div>
    <div class="wap-chips" id="wap-chips">${chips.map((q) => `<button type="button" data-q="${esc(q)}" dir="auto">${esc(q)}</button>`).join("")}</div>
    <form class="wap-in" id="wap-f"><div class="wap-field"><span aria-hidden="true">🙂</span><input id="wap-i" placeholder="Message" autocomplete="off" dir="auto"></div><button class="wap-send" aria-label="Send">➤</button></form>
    <div id="wap-foot"></div>
  </div>`;
  document.body.appendChild(wrap); document.body.style.overflow = "hidden"; requestAnimationFrame(() => wrap.classList.add("open"));
  const phone = wrap.querySelector(".wap"), body = wrap.querySelector("#wap-body"), input = wrap.querySelector("#wap-i"), st = wrap.querySelector("#wap-st");
  const close = () => { wrap.classList.remove("open"); document.body.style.overflow = ""; setTimeout(() => wrap.remove(), 220); };
  wrap.querySelector(".wap-back").onclick = close;
  wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
  const now = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  // WhatsApp's own text formatting: *bold* and _italic_
  const fmt = (t) => esc(t).replace(/\*([^*\n]+)\*/g, "<b>$1</b>").replace(/(^|\s)_([^_\n]+)_/g, "$1<i>$2</i>").replace(/\n/g, "<br>");
  const scroll = () => { body.scrollTop = body.scrollHeight; };
  const bubble = (cls, html) => { const d = document.createElement("div"); d.className = "wap-msg " + cls; d.setAttribute("dir", "auto"); d.innerHTML = html; body.appendChild(d); scroll(); return d; };
  const stamp = (out) => `<span class="wap-t">${now()}${out ? ' <i class="wap-tick">✓✓</i>' : ""}</span>`;
  let busy = false;
  const send = async (text, shown) => {
    text = String(text || "").trim(); if (busy || !text) return;
    bubble("out", `<div class="wap-txt">${fmt(shown || text)}${stamp(true)}</div>`); input.value = ""; busy = true; st.textContent = "typing…";
    const dots = bubble("in", `<div class="wap-txt"><span class="wap-dots"><i></i><i></i><i></i></span></div>`);
    try { const out = await ask(text); await new Promise((r) => setTimeout(r, 380)); dots.remove(); render(out); }
    catch (e) { dots.remove(); bubble("in", `<div class="wap-txt">⚠️ ${esc(errMsg(e))}${stamp()}</div>`); }
    busy = false; st.textContent = sub;
  };
  const render = (out) => {
    const u = out.ui, txt = `<div class="wap-txt">${fmt(u ? u.body : out.text)}${u && u.footer ? `<small class="wap-foot-note">${esc(u.footer)}</small>` : ""}${stamp()}</div>`;
    if (!u) return bubble("in", txt);
    const btns = u.type === "buttons" ? u.buttons.map((b) => `<button type="button" class="wap-btn" data-id="${esc(b.id)}" data-t="${esc(b.title)}"><span>↩</span>${esc(b.title)}</button>`).join("")
      : u.type === "list" ? `<button type="button" class="wap-btn" data-list><span>☰</span>${esc(u.button)}</button>`
      : u.type === "cta" ? `<button type="button" class="wap-btn" data-url="${esc(u.url)}"><span>↗</span>${esc(u.button)}</button>`
      : u.type === "flow" ? `<button type="button" class="wap-btn" data-flow><span>▤</span>${esc(u.button)}</button>` : "";
    const d = bubble("in rich", txt + `<div class="wap-btns">${btns}</div>`);
    d.querySelectorAll("[data-id]").forEach((b) => b.onclick = () => send(b.dataset.id, b.dataset.t));
    const lb = d.querySelector("[data-list]"); if (lb) lb.onclick = () => listSheet(u);
    const ub = d.querySelector("[data-url]"); if (ub) ub.onclick = () => { const url = ub.dataset.url;
      if (url.startsWith(location.origin)) return openWeb(url);
      if (/^https?:\/\//.test(url) && !url.includes("(test")) window.open(url, "_blank", "noopener"); else toast("In a real chat this opens the customer's booking page"); };
    const fb = d.querySelector("[data-flow]"); if (fb) fb.onclick = () => openFlow();
  };

  // A link to the business's page opens the way WhatsApp opens links: a browser sliding over the chat.
  const openWeb = (url) => {
    const w = document.createElement("div"); w.className = "wap-web";
    w.innerHTML = `<div class="wweb-top"><button type="button" aria-label="Close">✕</button><span><b>${esc(title)}</b><small>${esc(location.host)}</small></span><button type="button" aria-hidden="true" tabindex="-1">⋮</button></div><iframe title="${esc(title)}" src="${esc(url)}"></iframe>`;
    phone.appendChild(w); requestAnimationFrame(() => w.classList.add("open"));
    const before = onWebOpen ? onWebOpen() : null;
    w.querySelector("button").onclick = async () => { w.classList.remove("open"); setTimeout(() => w.remove(), 280);
      if (onWebClose) { const msg = await onWebClose(await before).catch(() => null); if (msg) { const dots = bubble("in", `<div class="wap-txt"><span class="wap-dots"><i></i><i></i><i></i></span></div>`); setTimeout(() => { dots.remove(); render(msg); }, 700); } } };
  };

  // A list message opens a sheet of choices with radio buttons, then Send — like WhatsApp.
  const listSheet = (u) => {
    const ls = document.createElement("div"); ls.className = "wap-list";
    ls.innerHTML = `<div class="wap-lcard"><div class="wap-lhead"><button type="button" class="wap-lx" aria-label="Close">✕</button><b>${esc(u.button)}</b></div>
      <div class="wap-lbody">${u.sections.map((s) => `${s.title ? `<div class="wap-lsec">${esc(s.title)}</div>` : ""}${s.rows.map((r) => `<label class="wap-row"><span><b dir="auto">${esc(r.title)}</b>${r.description ? `<small dir="auto">${esc(r.description)}</small>` : ""}</span><input type="radio" name="wr" value="${esc(r.id)}" data-t="${esc(r.title)}"><i></i></label>`).join("")}`).join("")}</div>
      <div class="wap-lfoot"><button type="button" class="wap-lsend" disabled>Send</button></div></div>`;
    phone.appendChild(ls); requestAnimationFrame(() => ls.classList.add("open"));
    const shut = () => { ls.classList.remove("open"); setTimeout(() => ls.remove(), 220); };
    const go = ls.querySelector(".wap-lsend");
    ls.querySelectorAll("input").forEach((r) => r.onchange = () => { go.disabled = false; });
    ls.querySelector(".wap-lx").onclick = shut; ls.onclick = (e) => { if (e.target === ls) shut(); };
    go.onclick = () => { const r = ls.querySelector("input:checked"); if (!r) return; shut(); send(r.value, r.dataset.t); };
  };

  // The booking form that opens inside WhatsApp. Draws the same Flow JSON that Meta shows customers.
  const openFlow = async () => {
    const fx = document.createElement("div"); fx.className = "wap-flow";
    fx.innerHTML = `<div class="wfl-top"><button type="button" class="wfl-x" aria-label="Close">✕</button><b id="wfl-title"></b><span aria-hidden="true">⋮</span></div>
      <div class="wfl-body" id="wfl-body"></div><div class="wfl-foot" id="wfl-foot"></div><div class="wfl-snack" id="wfl-snack"></div>`;
    phone.appendChild(fx); requestAnimationFrame(() => fx.classList.add("open"));
    const shut = () => { fx.classList.remove("open"); setTimeout(() => fx.remove(), 250); };
    fx.querySelector(".wfl-x").onclick = shut;
    const fb = fx.querySelector("#wfl-body"), ff = fx.querySelector("#wfl-foot"), snackEl = fx.querySelector("#wfl-snack");
    let screen = null, data = {}, form = {}, trail = [];
    const snack = (m) => { snackEl.textContent = m; snackEl.classList.add("show"); setTimeout(() => snackEl.classList.remove("show"), 3200); };
    const bind = (x) => { if (typeof x !== "string") return x; const m = x.match(/^\$\{(data|form)\.(\w+)\}$/); return m ? (m[1] === "data" ? data : form)[m[2]] : x; };
    const deep = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, x]) => [k, bind(x)]));
    const go = async (req) => {
      fx.classList.add("busy");
      try { const res = await flow(req); if (res.screen !== screen) { trail.push(screen); form = {}; } screen = res.screen; data = res.data || {}; draw(); if (data.error_message) snack(data.error_message); }
      catch (e) { snack(errMsg(e)); }
      fx.classList.remove("busy");
    };
    const fmtDate = (k) => { try { return new Date(k + "T12:00:00Z").toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }); } catch (e) { return k; } };
    const cal = (c, el) => { // a month calendar, like the WhatsApp date picker
      const min = bind(c["min-date"]), max = bind(c["max-date"]), off = new Set(bind(c["unavailable-dates"]) || []);
      let [y, m] = (form[c.name] || min).split("-").map(Number);
      const paint = () => {
        const first = new Date(Date.UTC(y, m - 1, 1)), days = new Date(Date.UTC(y, m, 0)).getUTCDate(), lead = first.getUTCDay();
        const key = (d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        el.innerHTML = `<div class="wfl-cal"><div class="wfl-cm"><button type="button" data-mv="-1" aria-label="Previous month">‹</button><b>${first.toLocaleDateString([], { month: "long", year: "numeric", timeZone: "UTC" })}</b><button type="button" data-mv="1" aria-label="Next month">›</button></div>
          <div class="wfl-cg">${["S", "M", "T", "W", "T", "F", "S"].map((d) => `<i>${d}</i>`).join("")}${"<span></span>".repeat(lead)}${Array.from({ length: days }, (_, i) => { const k = key(i + 1), no = k < min || k > max || off.has(k);
            return `<button type="button" data-k="${k}" class="${form[c.name] === k ? "on" : ""}" ${no ? "disabled" : ""}>${i + 1}</button>`; }).join("")}</div></div>`;
        el.querySelectorAll("[data-mv]").forEach((b) => b.onclick = () => { m += +b.dataset.mv; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } paint(); });
        el.querySelectorAll("[data-k]").forEach((b) => b.onclick = () => { form[c.name] = b.dataset.k; draw(); });
      };
      paint();
    };
    const draw = () => {
      const def = SLOT_FLOW.screens.find((s) => s.id === screen); if (!def) return;
      fx.querySelector("#wfl-title").textContent = def.title;
      const kids = def.layout.children, foot = kids.find((c) => c.type === "Footer");
      kids.forEach((c) => { if (c["init-value"] !== undefined && form[c.name] === undefined) form[c.name] = bind(c["init-value"]); });
      fb.innerHTML = "";
      kids.filter((c) => c.type !== "Footer").forEach((c, i) => {
        const el = document.createElement("div"); el.className = "wfl-c"; el.setAttribute("dir", "auto");
        if (c.type === "TextHeading") el.innerHTML = `<h3>${esc(bind(c.text))}</h3>`;
        else if (c.type === "TextSubheading") el.innerHTML = `<h4>${esc(bind(c.text))}</h4>`;
        else if (c.type === "TextBody") el.innerHTML = `<p>${esc(bind(c.text)).replace(/\n/g, "<br>")}</p>`;
        else if (c.type === "Dropdown") { el.innerHTML = `<label class="wfl-f"><small>${esc(bind(c.label))}</small><select><option value="">${esc(bind(c.label))}</option>${(bind(c["data-source"]) || []).map((o) => `<option value="${esc(o.id)}" ${form[c.name] === o.id ? "selected" : ""}>${esc(o.title)}${o.description ? " — " + esc(o.description) : ""}</option>`).join("")}</select></label>`;
          el.querySelector("select").onchange = (e) => { form[c.name] = e.target.value || undefined; draw(); }; }
        else if (c.type === "DatePicker") { el.innerHTML = `<button type="button" class="wfl-f wfl-date"><small>${esc(bind(c.label))}</small><span>${form[c.name] ? esc(fmtDate(form[c.name])) : "&nbsp;"}</span><i>📅</i></button><div class="wfl-calwrap"></div>`;
          const cw = el.querySelector(".wfl-calwrap"); el.querySelector(".wfl-date").onclick = () => { if (cw.innerHTML) cw.innerHTML = ""; else cal(c, cw); };
          if (!form[c.name]) cal(c, cw); }
        else if (c.type === "RadioButtonsGroup") { el.innerHTML = `<div class="wfl-lbl">${esc(bind(c.label))}</div><div class="wfl-radios">${(bind(c["data-source"]) || []).map((o) => `<label class="wfl-r"><span>${esc(o.title)}</span><input type="radio" name="${esc(c.name)}" value="${esc(o.id)}" ${form[c.name] === o.id ? "checked" : ""}><i></i></label>`).join("")}</div>`;
          el.querySelectorAll("input").forEach((r) => r.onchange = () => { form[c.name] = r.value; paintFoot(); }); }
        else if (c.type === "TextInput") { el.innerHTML = `<label class="wfl-f"><small>${esc(bind(c.label))}</small><input value="${esc(form[c.name] || "")}" autocomplete="name"></label>`;
          el.querySelector("input").oninput = (e) => { form[c.name] = e.target.value; paintFoot(); }; }
        else if (c.type === "OptIn") { el.innerHTML = `<label class="wfl-opt"><input type="checkbox" ${form[c.name] ? "checked" : ""}><span>${esc(bind(c.label))}</span></label>`;
          el.querySelector("input").onchange = (e) => { form[c.name] = e.target.checked; }; }
        fb.appendChild(el);
      });
      const paintFoot = () => {
        const ready = kids.filter((c) => c.required).every((c) => form[c.name] !== undefined && String(form[c.name]).trim() !== "");
        ff.innerHTML = `<button type="button" class="wfl-go" ${ready ? "" : "disabled"}>${esc(bind(foot.label))}</button><small>Managed by ${esc(title)}. <u>Learn more</u></small>`;
        ff.querySelector(".wfl-go").onclick = async () => {
          const a = foot["on-click-action"], payload = deep(a.payload);
          if (a.name === "data_exchange") return go({ action: "data_exchange", screen, data: payload });
          if (a.name === "complete") { shut(); send(`@done:${payload.booking_id || ""}`, `✓ ${data.title || "Done"}`); }
        };
      };
      paintFoot();
    };
    go({ action: "INIT" });
  };

  input.closest("form").onsubmit = (e) => { e.preventDefault(); send(input.value); };
  wrap.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => send(b.dataset.q));
  if (start) setTimeout(() => send(start), 250);
  return { el: phone, foot: wrap.querySelector("#wap-foot"), close };
}

// Slot picker used for rescheduling (client and provider).
function pickSlot({ p, service, hours, busy, excludeRange, title = "Pick a new time" }) {
  return new Promise((resolve) => {
    const tz = p.timezone, days = Array.from({ length: 21 }, (_, i) => addDays(todayIn(tz), i));
    const slotsOn = (k) => computeSlots({ key: k, hours, service, busy, tz, buffer: p.buffer_min, excludeRange, travel: p.travel_min || 0 });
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

// ================= push alerts =================
const pushState = () => { if (DEMO) return localStorage.getItem("slot_push") ? "on" : "ready"; if (HASH || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? "install" : "unsupported";
  return Notification.permission === "granted" ? (localStorage.getItem("slot_push") ? "on" : "ready") : Notification.permission === "denied" ? "blocked" : "ready"; };
async function enablePush() {
  if (DEMO) { localStorage.setItem("slot_push", "demo"); toast("Alerts on (demo) — the live app pings your phone for every booking"); return true; }
  try {
    const perm = await Notification.requestPermission(); if (perm !== "granted") { toast("Alerts are blocked in your browser settings."); return false; }
    const reg = await navigator.serviceWorker.ready;
    const key = Uint8Array.from(atob((CFG.vapidKey || "").replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await api.savePush(sub); localStorage.setItem("slot_push", "1"); toast("Alerts on 🔔 You'll hear about every booking and payment"); return true;
  } catch (e) { toast("Couldn't turn on alerts: " + errMsg(e)); return false; }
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

// ================= Connect WhatsApp (Meta Embedded Signup, incl. WhatsApp Business app coexistence) =================
const WA_MODES = {
  coexist: { i: "💼", t: "WhatsApp Business app", s: "Keep chatting on your phone as today. Slot adds the assistant, reminders and campaigns to the same number.", tag: "Recommended · 3 min" },
  personal: { i: "💬", t: "Normal WhatsApp", s: "Move to the free WhatsApp Business app first. Your chats, contacts and number come with you.", tag: "2 min switch" },
  cloud: { i: "✨", t: "A new number for Slot", s: "Fully automatic, best for busy teams. This number can't be used in the WhatsApp app.", tag: "Advanced" },
};
const metaReady = () => !!(CFG.metaAppId && CFG.metaConfigId);
function loadFbSdk() {
  if (window.FB) return Promise.resolve(window.FB);
  return new Promise((res, rej) => {
    window.fbAsyncInit = () => { window.FB.init({ appId: CFG.metaAppId, autoLogAppEvents: true, xfbml: false, version: "v21.0" }); res(window.FB); };
    const s = document.createElement("script"); s.src = "https://connect.facebook.net/en_US/sdk.js"; s.async = true; s.defer = true; s.crossOrigin = "anonymous";
    s.onerror = () => rej(new Error("Couldn't load Meta's sign-in. Check your connection.")); document.head.appendChild(s);
  });
}
// Opens Meta's official window. Resolves with { code, waba_id, phone_number_id, coexist } or rejects if cancelled.
async function metaSignup(mode) {
  const FB = await loadFbSdk();
  return new Promise((resolve, reject) => {
    let info = null, code = null;
    const done = () => { if (info && code) { removeEventListener("message", onMsg); resolve({ code, ...info }); } };
    const onMsg = (e) => {
      if (!/(^|\.)facebook\.com$/.test(new URL(e.origin).hostname)) return;
      let d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
      if (!d || d.type !== "WA_EMBEDDED_SIGNUP") return;
      if (/^FINISH/.test(d.event)) { info = { waba_id: d.data.waba_id, phone_number_id: d.data.phone_number_id, coexist: d.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING" }; done(); }
      else if (d.event === "CANCEL") { removeEventListener("message", onMsg); reject(new Error(d.data && d.data.current_step ? `Stopped at “${String(d.data.current_step).replace(/_/g, " ").toLowerCase()}”. You can pick up again any time.` : "Connection cancelled.")); }
      else if (d.event === "ERROR") { removeEventListener("message", onMsg); reject(new Error((d.data && d.data.error_message) || "Meta reported an error.")); }
    };
    addEventListener("message", onMsg);
    FB.login((r) => { if (r.authResponse && r.authResponse.code) { code = r.authResponse.code; done(); } else if (!info) { removeEventListener("message", onMsg); reject(new Error("Connection cancelled.")); } },
      { config_id: CFG.metaConfigId, response_type: "code", override_default_response_type: true,
        extras: { setup: {}, ...(mode === "cloud" ? {} : { featureType: "whatsapp_business_app_onboarding" }), sessionInfoVersion: "3" } });
  });
}

// The guided journey: 1 pick your WhatsApp · 2 connect with Meta · 3 you're live.
function waSheet(me, { mode: startMode = "", onDone } = {}) {
  const st = { step: startMode && startMode !== "personal" ? 2 : 1, mode: startMode === "personal" ? "" : startMode || "", busy: false, acc: null, err: "", requested: false };
  const s = sheet(`<div id="wz"></div>`, { onClose: () => onDone && onDone(st.acc) });
  const dots = () => `<div class="wz-dots">${["Your WhatsApp", "Connect", "Live"].map((l, i) => `<span class="${i + 1 < st.step ? "done" : i + 1 === st.step ? "on" : ""}"><i>${i + 1 < st.step ? "✓" : i + 1}</i>${l}</span>`).join("")}</div>`;
  const draw = () => {
    const el = s.el.querySelector("#wz");
    if (st.step === 1) {
      el.innerHTML = `${dots()}<div class="wz-hero"><div class="wz-logo">💬</div><h3>Which WhatsApp do you use for business?</h3><p class="small muted">Slot plugs straight into it — customers keep messaging the number they already know.</p></div>
        <div class="wz-opts">${Object.entries(WA_MODES).map(([k, m]) => `<button class="wz-opt ${k === "coexist" ? "rec" : ""}" data-m="${k}"><i>${m.i}</i><span><b>${m.t}</b><small>${m.s}</small></span><em>${m.tag}</em></button>`).join("")}</div>`;
      el.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => { if (b.dataset.m === "personal") { st.step = 1.5; } else { st.mode = b.dataset.m; st.step = 2; } draw(); });
    } else if (st.step === 1.5) {
      el.innerHTML = `${dots()}<h3>Switch to WhatsApp Business — free, 2 minutes</h3>
        <ol class="wz-nuggets"><li><b>Back up your chats</b><span>WhatsApp → Settings → Chats → Chat backup.</span></li>
          <li><b>Install WhatsApp Business</b><span>Same green icon with a “B”. Free from your app store.</span></li>
          <li><b>Open it and use the same number</b><span>It offers to move your chats across. Tap continue.</span></li></ol>
        <div class="row" style="gap:8px"><a class="btn ghost" style="flex:1" target="_blank" rel="noopener" href="https://apps.apple.com/app/whatsapp-business/id1386412966">iPhone</a><a class="btn ghost" style="flex:1" target="_blank" rel="noopener" href="https://play.google.com/store/apps/details?id=com.whatsapp.w4b">Android</a></div>
        <button class="liquid-btn block" id="sw"><span>Done — I'm on WhatsApp Business</span></button>`;
      el.querySelector("#sw").onclick = () => { st.mode = "coexist"; st.step = 2; draw(); };
    } else if (st.step === 2) {
      const co = st.mode === "coexist";
      el.innerHTML = `${dots()}<h3>Connect with Meta</h3><p class="small muted">Meta's official window opens. Slot never sees your Facebook password.</p>
        <div class="wz-ready"><span>📘 Facebook login</span><span>📱 Your phone${co ? " with WhatsApp Business" : ""}</span><span>⏱ ${co ? "3" : "4"} minutes</span></div>
        <ol class="wz-nuggets"><li><b>Log in with Facebook</b><span>The account you use for your business page — or create one.</span></li>
          <li><b>Pick your business</b><span>Choose it, or create it with just a name. A website is optional.</span></li>
          ${co ? `<li><b>Approve on your phone</b><span>Enter your number, then open WhatsApp Business and tap the notification to share chats with Slot.</span></li>`
               : `<li><b>Verify the new number</b><span>Enter the number and the 6-digit code Meta sends by SMS or call.</span></li>`}</ol>
        ${st.err ? `<div class="paynote rose">${esc(st.err)}</div>` : ""}
        <button class="fb-btn" id="go" ${st.busy ? "disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/></svg><span>${st.busy ? "Connecting…" : metaReady() || DEMO ? "Continue with Facebook" : "Request my connection"}</span></button>
        ${!metaReady() && !DEMO ? `<p class="tiny faint" style="text-align:center">Slot's Meta partner approval is being finished. Request now and we'll connect you personally — usually within a day.</p>` : ""}
        <button class="btn block ghost" id="back">‹ Choose a different WhatsApp</button>`;
      el.querySelector("#back").onclick = () => { st.step = 1; st.err = ""; draw(); };
      el.querySelector("#go").onclick = async () => {
        st.busy = true; st.err = ""; draw();
        try {
          if (DEMO) { await new Promise((r) => setTimeout(r, 1200)); st.acc = await api.waConnect({ mode: st.mode, demo: true, phone: me.whatsapp }); }
          else if (!metaReady()) { st.acc = await api.waRequest(st.mode); st.requested = true; }
          else { const r = await metaSignup(st.mode); st.acc = await api.waConnect({ code: r.code, waba_id: r.waba_id, phone_number_id: r.phone_number_id, mode: r.coexist || st.mode === "coexist" ? "coexist" : "cloud" }); }
          st.step = 3;
        } catch (e) { st.err = errMsg(e); }
        st.busy = false; draw();
      };
    } else {
      const a = st.acc || {};
      el.innerHTML = st.requested ? `${dots()}<div class="wz-hero"><div class="done-burst">✓</div><h3>Request received</h3>
          <p class="small muted">We'll WhatsApp you to finish the connection together. Meanwhile your booking link, the test chat and every other part of Slot work as normal.</p></div>
          <button class="liquid-btn block" id="ok"><span>Great</span></button>`
        : `${dots()}<div class="wz-hero"><div class="done-burst">✓</div><h3>WhatsApp is connected</h3></div>
        <div class="wz-acc"><div class="wz-acc-top"><span class="wz-wa">💬</span><div><b>${esc(a.verified_name || me.display_name)}</b><small>${esc(a.display_phone || "+" + digits(me.whatsapp || ""))}</small></div><span class="gst on">● Live</span></div>
          <div class="wz-chips"><span>${a.mode === "coexist" ? "Business app + Slot" : "Slot number"}</span><span>Quality ${esc((a.quality || "green").toString().toLowerCase())}</span><span>Assistant on</span></div></div>
        <ol class="wz-nuggets"><li><b>Customers get instant answers</b><span>“Free tomorrow evening?” — the assistant replies and books, 24/7, in their language.</span></li>
          <li><b>Reminders & passes send from your number</b><span>Autopilot and campaigns too — no more copy-paste.</span></li>
          ${a.mode === "coexist" ? `<li><b>You stay in control</b><span>Reply yourself in WhatsApp Business and the assistant steps back from that chat for 12 hours.</span></li>` : ""}</ol>
        <p class="tiny faint">Try it: send “hi” to your number from another phone.</p>
        <button class="liquid-btn block" id="ok"><span>Done</span></button>`;
      el.querySelector("#ok").onclick = () => s.close();
    }
  };
  draw();
  return s;
}
// Small status card used in onboarding, Setup and the live screen.
function waCard(acc, { compact = false } = {}) {
  const on = acc && acc.status === "active", req = acc && acc.status === "requested";
  return `<button class="wa-card ${on ? "on" : ""}" id="wacard"><span class="wa-glyph">💬</span><span class="wa-txt"><b>${on ? "WhatsApp connected" : req ? "WhatsApp connection requested" : "Connect your WhatsApp"}</b>
    <small>${on ? esc(acc.display_phone || "Live") + " · assistant, reminders & campaigns on" : req ? "We'll finish it with you shortly" : compact ? "The heart of Slot — 3 minutes" : "The heart of Slot: your assistant, reminders and campaigns run from your own number. 3 minutes."}</small></span>
    <em>${on ? "✓" : "→"}</em></button>`;
}

// ================= data layer =================
const DemoStore = {
  key: "slot_demo_v7",
  load() { let s = null; try { s = JSON.parse(localStorage.getItem(this.key)); } catch {} if (!s) s = this.seed(); if (!s.club_ledger) { initDemoClub(s); this.save(s); }
    if (s.provider.tax_rate == null) { Object.assign(s.provider, { country: "AE", tax_name: "VAT", tax_rate: 5, tax_id: "100234567800003", prices_include_tax: true }); this.save(s); } return s; },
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
  const left = seatsLeft(svc, start, end, busy, gapFor(p, svc) * 60000, (p.travel_min || 0) * 60000);
  if (left < seats) throw new Error(svc.capacity > 1 && left === 0 && busy.some((b) => b.service_id === svc.id && +new Date(b.starts_at) === +start) ? "class_full" : "slot_taken");
  return end;
}
function demoCredit(s, b, newStatus) {
  if (!b.pass_id || !["held","confirmed"].includes(b.status) || !["released","cancelled"].includes(newStatus)) return;
  const ps = s.passes.find((x) => x.id === b.pass_id); if (ps && ps.credits_used > 0) ps.credits_used--;
}
const sortById = (list) => list.sort((a, b) => a.starts_at.localeCompare(b.starts_at));

const api = DEMO ? {
  async session() { return { user: { id:"demo-provider", email:"demo@slot" } }; },
  async signOut() { localStorage.removeItem(DemoStore.key); },
  async providerByHandle(h) { const s = DemoStore.load(); return s.provider.handle === h ? s.provider : null; },
  async services() { return DemoStore.load().services.filter((x) => x.active).sort((a, b) => a.sort - b.sort); },
  async allServices() { return DemoStore.load().services; },
  async hours() { return DemoStore.load().hours; },
  async busy(h, from, to) { const s = DemoStore.load();
    return s.bookings.filter((b) => ACTIVE(b) && new Date(b.starts_at) < to && new Date(b.ends_at) > from)
      .map((b) => ({ starts_at:b.starts_at, ends_at:b.ends_at, service_id:b.service_id, seats:b.seats || 1, exclusive: !!b.is_block || occOf(s, b.service_id).capacity === 1 })); },
  async book(h, serviceId, start, name, phone, seats = 1) {
    const s = DemoStore.load(), svc = s.services.find((x) => x.id === serviceId), p = s.provider;
    if ((name || "").trim().length < 2) throw new Error("name_required");
    if (digits(phone).length < 8) throw new Error("phone_required");
    seats = svc.capacity > 1 ? Math.max(1, Math.min(seats, 50)) : 1;
    const end = demoCheckSlot(s, svc, start, null, seats);
    const pr = priceAt(svc, start);
    let amount = pr.price * seats, list = svc.price * seats, pass = null, newPass = false;
    if (svc.sessions > 1) {
      pass = s.passes.find((x) => x.service_id === svc.id && x.client_phone === digits(phone) && x.status === "active" && x.credits_used < x.credits_total);
      if (pass) { amount = 0; list = 0; } else { pass = { id:"p" + Date.now(), provider_id:p.id, service_id:svc.id, client_phone:digits(phone), client_name:name.trim(), credits_total:svc.sessions, credits_used:0, amount:svc.price, status:"active" }; s.passes.push(pass); newPass = true; amount = list = svc.price; }
      pass.credits_used++;
    }
    const b = { id:"b" + Date.now(), provider_id:p.id, service_id:svc.id, pass_id: pass && pass.id, client_name:name.trim(), client_phone:digits(phone), seats, exclusive: svc.capacity === 1,
      starts_at:start.toISOString(), ends_at:end.toISOString(), status:"confirmed", amount, list_price:list, paid:false, channel:CHANNEL, created_at:new Date().toISOString() };
    s.bookings.push(b); DemoStore.save(s);
    return { booking_id:b.id, starts_at:b.starts_at, ends_at:b.ends_at, amount, list_price:list, discount_pct:pr.pct, currency:p.currency, new_pass:newPass, seats, credits_left: pass ? pass.credits_total - pass.credits_used : null };
  },
  async hold(h, serviceId, start, name, phone, seats = 1) {
    const r = await this.book(h, serviceId, start, name, phone, seats);
    const s = DemoStore.load(), b = s.bookings.find((x) => x.id === r.booking_id);
    b.status = "held"; b.hold_expires_at = new Date(Date.now() + 15 * 60000).toISOString();
    b.deposit = depositFor(s.provider, b.amount); b.prepaid = 0; b.payment_status = b.deposit > 0 ? "pending" : "none"; DemoStore.save(s);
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
        lastminute_pct:x.lastminute_pct || 0, lastminute_hours:x.lastminute_hours || 3, sort:i, active:true, days: svcDays(x.days) };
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
    const wasDone = b.status === "completed"; Object.assign(b, patch); if (patch.status === "completed" && !wasDone) demoClubEarn(s, b); DemoStore.save(s);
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
  async allServices() { const s = await this.session(); const { data } = await sb.from("services").select("*").eq("provider_id", s.user.id); return data || []; },
  async hours(pid) { const { data, error } = await sb.from("availability").select("weekday,start_time,end_time,service_id").eq("provider_id", pid); if (error) throw error;
    return data.map((h) => ({ ...h, start_time:h.start_time.slice(0, 5), end_time:h.end_time.slice(0, 5) })); },
  async busy(h, from, to) { const { data, error } = await sb.rpc("get_occupancy", { p_handle:h, p_from:from.toISOString(), p_to:to.toISOString() }); if (error) throw error; return data; },
  async book(h, serviceId, start, name, phone, seats = 1) { const { data, error } = await sb.rpc("book_slot", { p_handle:h, p_service_id:serviceId, p_starts_at:start.toISOString(), p_client_name:name, p_client_phone:phone, p_channel:CHANNEL, p_seats:seats }); if (error) throw error; return data; },
  async hold(h, serviceId, start, name, phone, seats = 1) { const { data, error } = await sb.rpc("hold_slot", { p_handle:h, p_service_id:serviceId, p_starts_at:start.toISOString(), p_client_name:name, p_client_phone:phone, p_channel:CHANNEL, p_seats:seats, p_hold_minutes:15, p_confirm:false }); if (error) throw error; return data; },
  async clients() { const { data } = await sb.from("clients").select("*"); return data || []; },
  async clubLedger() { const { data } = await sb.from("club_ledger").select("phone,delta,unit,kind,note,created_at").order("created_at", { ascending: false }).limit(20000); return data || []; },
  async addLedger(r) { const s = await this.session(); const { error } = await sb.from("club_ledger").insert({ provider_id: s.user.id, phone: r.phone, delta: r.delta, unit: r.unit || "pts", kind: r.kind, note: r.note || null }); if (error) throw error; },
  async redemptions() { const { data } = await sb.from("club_redemptions").select("*").eq("status", "ready").order("created_at", { ascending: false }); return data || []; },
  async useRedemption(id) { const { error } = await sb.from("club_redemptions").update({ status: "used", used_at: new Date().toISOString() }).eq("id", id); if (error) throw error; },
  async saveClub(club) { const s = await this.session(); const { error } = await sb.from("providers").update({ club }).eq("id", s.user.id); if (error) throw error; },
  async member(bookingId) { if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return null; const { data, error } = await sb.rpc("get_member", { p_booking_id: bookingId }); if (error) throw error; return data; },
  async redeem(bookingId, rid) { const { data, error } = await sb.rpc("redeem_reward", { p_booking_id: bookingId, p_reward_id: rid }); if (error) throw error; return data; },
  async saveClient(phone, patch) { const s = await this.session(); const { data, error } = await sb.from("clients").upsert({ provider_id: s.user.id, phone, ...patch, updated_at: new Date().toISOString() }, { onConflict: "provider_id,phone" }).select("*").single(); if (error) throw error; return data; },
  async crmMessages() { const { data } = await sb.from("crm_messages").select("client_phone,kind,campaign_id,sent_at").gte("sent_at", new Date(Date.now() - 365 * 86400000).toISOString()).order("sent_at", { ascending: false }).limit(5000); return data || []; },
  async logMessage(m) { const s = await this.session(); await sb.from("crm_messages").insert({ provider_id: s.user.id, client_phone: m.client_phone, kind: m.kind, campaign_id: m.campaign_id || null }); },
  async campaigns() { const { data } = await sb.from("campaigns").select("*").order("created_at", { ascending: false }).limit(50); return data || []; },
  async addCampaign(c) { const s = await this.session(); const { data, error } = await sb.from("campaigns").insert({ provider_id: s.user.id, ...c }).select("*").single(); if (error) throw error; return data; },
  async saveCrm(crm) { const s = await this.session(); const { error } = await sb.from("providers").update({ crm }).eq("id", s.user.id); if (error) throw error; },
  async forgetClient(phone) { const s = await this.session();
    await sb.from("clients").delete().eq("provider_id", s.user.id).eq("phone", phone); await sb.from("crm_messages").delete().eq("provider_id", s.user.id).eq("client_phone", phone);
    const { error } = await sb.from("bookings").update({ client_name: "Deleted client", client_phone: "" }).eq("provider_id", s.user.id).eq("client_phone", phone); if (error) throw error; },
  async joinList(h, name, phone, source) { const { error } = await sb.rpc("join_list", { p_handle: h, p_name: name, p_phone: phone, p_source: source }); if (error) throw error; },
  async checkinLookup(h, phone) { const { data, error } = await sb.rpc("checkin_lookup", { p_handle: h, p_phone: phone }); if (error) throw error; return data; },
  async savePaymentAccounts(list) { const s = await this.session();
    for (const a of list) { const { error } = await sb.from("payment_accounts").upsert({ provider_id: s.user.id, gateway: a.gateway, details: a.details || {}, is_primary: !!a.is_primary }, { onConflict: "provider_id,gateway" }); if (error) throw error; } },
  async paymentAccounts() { const { data } = await sb.from("payment_accounts").select("gateway,status,details,is_primary"); return data || []; },
  async waAccount() { const { data } = await sb.from("whatsapp_accounts").select("*").maybeSingle(); return data; },
  async pricing() { const { data, error } = await sb.rpc("slot_pricing"); if (error) throw error; return data; },
  async waRequest(mode) { const s = await this.session(); const { data, error } = await sb.from("whatsapp_accounts").upsert({ provider_id: s.user.id, mode: mode === "cloud" ? "cloud" : "coexist", status: "requested" }).select("*").single(); if (error) throw error; return data; },
  async waConnect(body) { const s = await this.session(); const r = await fetch(CFG.supabaseUrl + "/functions/v1/slot-wa/connect", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.access_token }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "connect_failed"); return j.account; },
  async waDisconnect() { const s = await this.session(); await fetch(CFG.supabaseUrl + "/functions/v1/slot-wa/disconnect", { method: "POST", headers: { Authorization: "Bearer " + s.access_token } }); },
  async connectStripe(ret) { const s = await this.session(); const r = await fetch(API_URL + "/connect/stripe", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.access_token }, body: JSON.stringify({ return_url: ret }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || "connect_failed"); return j; },
  async refreshStripe() { const s = await this.session(); const r = await fetch(API_URL + "/connect/stripe/refresh", { method: "POST", headers: { Authorization: "Bearer " + s.access_token } }); return r.json(); },
  async savePush(sub) { const s = await this.session(), j = sub.toJSON();
    const { error } = await sb.from("push_subscriptions").upsert({ provider_id: s.user.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, lang: LANG }, { onConflict: "endpoint" }); if (error) throw error; },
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
  async myProvider() { const s = await this.session(); if (!s) return null; const { data, error } = await sb.from("providers").select("*").eq("id", s.user.id).maybeSingle(); if (error) throw error; return data; },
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
        kind:x.kind || "appointment", capacity:x.capacity || 1, lastminute_pct:x.lastminute_pct || 0, lastminute_hours:x.lastminute_hours || 3, sort:i, active:true, days: svcDays(x.days) };
      if (x.id) { const { error } = await sb.from("services").update(row).eq("id", x.id); if (error) throw error; map[x.key] = x.id; }
      else { const { data, error } = await sb.from("services").insert(row).select("id").single(); if (error) throw error; map[x.key] = data.id; }
    }
    const { error: e3 } = await sb.from("availability").delete().eq("provider_id", uid); if (e3) throw e3;
    if (hours.length) { const { error } = await sb.from("availability").insert(hours.map((h) => ({ weekday:h.weekday, start_time:h.start_time, end_time:h.end_time, service_id: h.svc ? map[h.svc] || null : null, provider_id: uid }))); if (error) throw error; }
  },
  async bookings(from, to) { const { data, error } = await sb.from("bookings").select("*").neq("status", "released").gte("starts_at", from.toISOString()).lt("starts_at", to.toISOString()).order("starts_at"); if (error) throw error; return data; },
  async passes() { const { data } = await sb.from("passes").select("*").neq("status", "void"); return data || []; },
  async waitlist(fromDay, toDay) { const { data } = await sb.from("waitlist").select("*").gte("day", fromDay).lte("day", toDay).order("created_at"); return data || []; },
  async removeWaitlist(id) { await sb.from("waitlist").delete().eq("id", id); },
  async updateBooking(id, patch) { const { error } = await sb.from("bookings").update(patch).eq("id", id); if (error) throw error; },
  async setPlace(id, address) { const { error } = await sb.rpc("set_booking_place", { p_id: id, p_address: address }); if (error) throw error; },
  async addBooking(row) { const s = await this.session(); const { data, error } = await sb.from("bookings").insert({ ...row, provider_id: s.user.id }).select("*").single(); if (error) throw error; return data; },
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
    if (path === "/app") return renderApp();
    if (path === "/start") return DEMO ? renderOnboarding() : renderApp();
    if (path === "/developers") return renderDevelopers();
    const pm = path.match(/^\/p[-/]([\w-]+)$/); if (pm) return renderPass(pm[1]);
    const hm = path.match(HASH ? /^\/m-([\w-]{12,40})$/ : /^\/m\/([\w-]{12,40})$/); if (hm) return renderHome(hm[1]);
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
  const [services, hours] = await Promise.all([api.services(p.id), api.hours(p.id)]);
  document.title = `Book ${p.display_name} · Slot`;
  const tz = p.timezone, skin = skinFor(p);
  const days = Array.from({ length: 21 }, (_, i) => addDays(todayIn(tz), i));
  const st = { svc: services[0] || null, day: null, part: "all", slot: null, busy: [], wl: false, seats: 1, arrive: ARRIVE };
  const savings = (s) => { if (s.sessions < 2) return 0; const single = services.find((x) => x.sessions === 1 && x.duration_min === s.duration_min && x.price > 0); return single ? Math.max(0, single.price * s.sessions - s.price) : 0; };
  async function loadBusy() { st.busy = await api.busy(handle, dayBoundsUtc(days[0], tz)[0], dayBoundsUtc(days[days.length - 1], tz)[1]); }
  await loadBusy();
  const slotsOn = (k) => st.svc ? computeSlots({ key: k, hours, service: st.svc, busy: st.busy, tz, buffer: p.buffer_min, travel: p.travel_min || 0, services }) : [];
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

  const ctaText = () => {
    const pr = priceAt(st.svc, st.slot.start), total = st.svc.sessions > 1 ? st.svc.price : pr.price * st.seats;
    const dep = depositFor(p, total), pol = payPolicy(p);
    return `${t("Lock {when}", { when: `${esc(fmtDate(st.slot.start, tz, { weekday:"short" }))} ${esc(fmtTime(st.slot.start, tz))}` })}${st.seats > 1 ? ` · ${st.seats} ${t("Seats").toLowerCase()}` : ""}${total ? (pol === "full" ? " " + t("& pay {x}", { x: money(total, p.currency) }) : pol === "deposit" ? ` · ${t("{x} deposit", { x: money(dep, p.currency) })}` : " · " + money(total, p.currency)) : ""}${pr.pct && st.svc.sessions === 1 ? ` (−${pr.pct}%)` : ""}`;
  };
  const payNote = () => { if (!st.svc.price) return ""; const pol = payPolicy(p), total = st.svc.sessions > 1 ? st.svc.price : priceAt(st.svc, st.slot.start).price * st.seats, dep = depositFor(p, total);
    const ns = p.noshow_fee_pct ? t(" Missed visits are charged {p}% of the price.", { p: p.noshow_fee_pct }) : "";
    if (pol === "full") return t("You'll pay securely right after locking your slot. Cancel up to {h} h before for a refund.", { h: p.cutoff_hours ?? 4 }) + ns;
    if (pol === "deposit") return t("{dep} deposit now to hold it, {rest} at your visit. The deposit is kept if you don't show up.", { dep: money(dep, p.currency), rest: money(total - dep, p.currency) }) + ns;
    return t("Pay at your appointment.") + ns; };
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
        <h3>${LANG === "en" ? `Choose a ${esc(skin.session.toLowerCase())}` : t("Choose a service")}</h3>
        ${services.map((s) => { const sv = savings(s); return `<button class="svc ${st.svc && st.svc.id === s.id ? "on" : ""}" data-svc="${s.id}">
          <span><strong>${esc(s.name)}</strong><span class="small muted">${s.duration_min} ${t("min")}${s.capacity > 1 ? ` · ${t("Group of up to {n}", { n: s.capacity })}` : ""}${s.sessions > 1 ? ` · ${t("{n} sessions", { n: s.sessions })}` : ""}${s.mode === "online" ? ` · ${t("Online")}` : s.mode === "home" ? ` · 🚗 ${t("Comes to you")}` : ""}${svcDays(s.days) ? ` · ${svcDays(s.days).map((x) => t(WEEKDAYS[x])).join(", ")}` : ""}</span>
          ${sv ? `<span class="pill amber" style="margin-top:6px">${t("Save {x}", { x: money(sv, p.currency) })}</span>` : ""}${s.lastminute_pct ? `<span class="pill" style="margin-top:6px">${t("{p}% off last-minute", { p: s.lastminute_pct })}</span>` : ""}</span>
          <span class="price">${s.price ? money(s.price, p.currency) : t("Free")}</span></button>`; }).join("")}
      </section>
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
        <label class="f"><span>${t("Full name")}</span><input class="input" id="nm" autocomplete="name" placeholder="e.g. Aisha Rahman"></label>
        <label class="f"><span>${t("WhatsApp number")}</span><input class="input" id="ph" type="tel" inputmode="tel" autocomplete="tel" placeholder="+971 50 123 4567"></label>`}
        ${isVisit(st.svc) ? `<label class="f"><span>${esc(t("Where should {name} come?", { name: firstName(p.display_name) }))}</span><textarea class="input addr" id="addr" rows="2" autocomplete="street-address" placeholder="${esc(t("Building, flat / villa no., area · gate code"))}">${esc(savedAddr(handle))}</textarea></label>
        <button type="button" class="link small" id="geo">📍 ${esc(t("Use my current location"))}</button>` : ""}
        <label class="row small consent" style="gap:8px"><input type="checkbox" id="optin"> ${esc(t("Send me offers & reminders on WhatsApp"))}</label>
        <p class="tiny faint">${st.svc.sessions > 1 ? `Already hold a pass for this? One credit is used — nothing more to pay. ` : ""}${payNote()}</p>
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
    $app.querySelectorAll("[data-svc]").forEach((b) => b.onclick = () => { st.svc = services.find((s) => s.id === b.dataset.svc); st.slot = null; st.seats = 1; st.day = firstOpen(); draw(); });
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
      try { await api.joinWaitlist(handle, st.svc.id, st.day, document.getElementById("wnm").value, document.getElementById("wph").value); toast("You're on the waitlist. We'll WhatsApp you if a slot frees up."); st.wl = false; draw(); }
      catch (e) { toast(errMsg(e)); wj.disabled = false; }
    };
    const ab = document.getElementById("ar-book"); if (ab) ab.onclick = () => { st.arrive = ""; draw(); $app.querySelector(".svc, .slots") && $app.querySelector(".svc, .slots").scrollIntoView({ behavior: "smooth", block: "center" }); };
    const av = document.getElementById("ar-vip"); if (av) av.onclick = () => {
      const s = sheet(`<h3>${esc(t("Join {name}'s VIP list", { name: p.display_name }))}</h3><p class="small muted">${esc(t("First to hear about open slots, offers and birthday treats. On WhatsApp, never spam. Leave any time."))}</p>
        <label class="f"><span>${t("Your name")}</span><input class="input" id="vn" autocomplete="name"></label>
        <label class="f"><span>${t("WhatsApp number")}</span><input class="input" id="vp" type="tel" inputmode="tel" autocomplete="tel" placeholder="+971 50 123 4567"></label>
        <button class="liquid-btn block" id="vgo"><span>${esc(t("Yes, add me"))}</span></button>`);
      s.el.querySelector("#vgo").onclick = async () => { const n = s.el.querySelector("#vn").value.trim(), ph = s.el.querySelector("#vp").value;
        if (n.length < 2) return toast(ERRORS.name_required); if (digits(ph).length < 8) return toast(ERRORS.phone_required);
        try { await api.joinList(handle, n, ph, ARRIVE === "qr" ? "qr" : "nfc"); s.el.querySelector(".sheet, .sheet-body, h3").parentElement.innerHTML = `<div class="done-burst">✦</div><h3 style="text-align:center">${esc(t("You're on the list, {name}!", { name: firstName(n) }))}</h3><p class="muted" style="text-align:center">${esc(t("Watch WhatsApp for your first treat."))}</p>`; }
        catch (e) { toast(errMsg(e)); } }; };
    const ai = document.getElementById("ar-in"); if (ai) ai.onclick = () => {
      const s = sheet(`<h3>${esc(t("Check in"))}</h3><label class="f"><span>${t("WhatsApp number you booked with")}</span><input class="input" id="cip" type="tel" inputmode="tel" autocomplete="tel" placeholder="+971 50 123 4567"></label>
        <button class="liquid-btn block" id="cigo"><span>${esc(t("I'm here"))}</span></button>`);
      s.el.querySelector("#cigo").onclick = async () => { const ph = s.el.querySelector("#cip").value; if (digits(ph).length < 8) return toast(ERRORS.phone_required);
        try { const r = await api.checkinLookup(handle, ph);
          if (!r) return toast(t("No booking found around now for that number. You can book below."));
          const when = fmtTime(r.starts_at, tz);
          s.el.querySelector("#cigo").parentElement.innerHTML = `<div class="done-burst">✓</div><h3 style="text-align:center">${esc(t("You're checked in for {time}", { time: when }))}</h3>
            ${p.whatsapp ? `<a class="btn block wa" target="_blank" rel="noopener" href="${waLink(p.whatsapp, `Hi! I'm here for my ${when} booking 👋`)}">${esc(t("Tell {name} I'm here", { name: firstName(p.display_name) }))}</a>` : ""}
            <a class="btn block ghost" href="${HASH ? "#p-" + r.booking_id : "/p/" + r.booking_id}" data-nav>${esc(t("Open my pass"))}</a>`; }
        catch (e) { toast(errMsg(e)); } }; };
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
      const name = document.getElementById("nm").value.trim(), phone = document.getElementById("ph").value;
      if (name.length < 2) { sw.reset(); return toast(ERRORS.name_required); }
      if (digits(phone).length < 8) { sw.reset(); return toast(ERRORS.phone_required); }
      const addr = isVisit(st.svc) ? (document.getElementById("addr") || {}).value.trim() : "";
      if (isVisit(st.svc) && addr.length < 6) { sw.reset(); document.getElementById("addr").focus(); return toast(t("Add the address so {name} knows where to come.", { name: firstName(p.display_name) })); }
      c.classList.add("busy"); c.querySelector(".sw-label").textContent = t("Locking your slot…");
      try { const prepay = payPolicy(p) !== "venue" && st.svc.price > 0;
        const res = prepay ? await api.hold(handle, st.svc.id, st.slot.start, name, phone, st.seats) : await api.book(handle, st.svc.id, st.slot.start, name, phone, st.seats);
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
      <div class="pass-what"><b>${esc(svc.name)}</b> · ${svc.duration_min} min${(pass.seats || 1) > 1 ? ` · ${pass.seats} seats` : ""}<br><span style="opacity:.75">with ${esc(p.display_name)}${svc.mode === "online" ? " · Online" : visit ? " · " + t("comes to you") : p.location ? ` · ${esc(p.location)}` : ""}</span></div>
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
    ${pass.status === "confirmed" && rest > 0 && !pass.paid && ps !== "verify" && payPolicy(p) !== "venue" ? `<button class="btn block liquid-btn" id="paynow"><span>${t("Pay {x} now", { x: money(rest, p.currency) })}</span></button><button class="btn block ghost" id="paidnow" hidden>${t("I've paid")}</button>` : ""}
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
        <button class="btn block ghost" id="paid" hidden>${t("I've paid — confirm my slot")}</button>
        ${payPolicy(p) === "deposit" ? `<p class="tiny faint" style="text-align:center">The deposit comes off your total. It's kept if you miss the visit${p.noshow_fee_pct ? ` (missed visits: ${p.noshow_fee_pct}% of the price)` : ""}.</p>` : ""}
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
  document.getElementById("rel").onclick = async () => { await api.release(id); toast("Released"); go(`/${p.handle}`); };
}

// ================= developers / AI assistants =================
function renderDevelopers() {
  document.title = "Slot API & AI assistants";
  const code = (t) => `<pre class="code"><button class="btn xs ghost cp">Copy</button><code>${esc(t)}</code></pre>`;
  $app.innerHTML = `<div class="wrap stack-lg">
    ${topbar()}
    <section class="stack"><span class="pill">For developers & AI assistants</span><h1 style="font-size:34px">Book any Slot provider from anywhere.</h1>
      <p class="muted">One engine, every channel. The same live inventory powers the booking page, WhatsApp, walk-ins, partner websites and AI assistants — so nothing is ever double-booked.</p></section>
    <section class="card stack"><h3>🤖 Connect an AI assistant (MCP)</h3>
      <p class="small muted">Slot speaks the Model Context Protocol. In any AI assistant that supports custom MCP connectors, add this URL. The assistant can then look up a provider, find open times and book with the person's confirmation.</p>
      ${code(API_URL)}
      <div class="small"><b>Tools:</b> <code>get_provider</code> · <code>find_open_slots</code> · <code>book_slot</code> · <code>get_booking</code> · <code>reschedule_booking</code></div>
      <p class="tiny faint">Bookings made this way are tagged "AI assistant" in the provider's channel report.</p></section>
    <section class="card stack"><h3>🔌 REST API</h3>
      <p class="small muted">No key needed for public booking actions — the same access as a provider's booking page.</p>
      ${code(`GET  ${API_URL}/providers/{handle}
GET  ${API_URL}/providers/{handle}/slots?days=7
POST ${API_URL}/providers/{handle}/bookings
GET  ${API_URL}/bookings/{id}`)}
      <b class="small">Example booking</b>
      ${code(`curl -X POST ${API_URL}/providers/dr-ananya/bookings \
  -H "Content-Type: application/json" \
  -d '{"service_id":"…","starts_at":"2026-12-08T17:00:00+04:00",
       "client_name":"Rahul Mehta","client_phone":"+971501234567"}'`)}</section>
    <section class="card stack"><h3>🌐 Website widget</h3><p class="small muted">Paste where the booking page should appear on any website:</p>
      ${code(`<script src="${HASH ? "https://slot-app-iscl.netlify.app" : origin}/embed.js" data-handle="your-handle"><\/script>`)}</section>
    ${VIRAL}
  </div>`;
  $app.querySelectorAll(".cp").forEach((b) => b.onclick = () => copy(b.nextElementSibling.textContent, "Copied"));
}

// ================= provider app =================
async function renderApp() {
  document.title = "Slot";
  const session = await api.session();
  if (!session) return renderLogin();
  const me = await api.myProvider();
  if (!me) return renderOnboarding();
  try { if (new URLSearchParams(location.search).get("connected") === "stripe") { history.replaceState({}, "", "/app");
    const r = await api.refreshStripe(); toast(r.status === "active" ? "Stripe connected ✓ Cards & Apple Pay are on" : "Stripe is checking your details — we'll switch payments on when they're done"); } } catch {}
  renderDashboard(me);
}
function renderLogin(sentTo) {
  $app.innerHTML = `<div class="wrap stack-lg">
    ${topbar()}
    <div class="stack"><h1 style="font-size:34px">${sentTo ? "Check your email" : "Start in 60 seconds"}</h1>
      <p class="muted">${sentTo ? `We sent a sign-in link to <b>${esc(sentTo)}</b>. Tap it on this phone, or type the code if the email shows one.` : "No password. We'll email you a one-tap sign-in link."}</p></div>
    <div class="card stack">
      ${sentTo ? `<label class="f"><span>Code (if your email has one)</span><input class="input code-input" id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8"></label>
        <button class="btn block" id="verify">Sign in</button><button class="link small" id="back">Use a different email</button>`
      : `<label class="f"><span>Email</span><input class="input" id="email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com"></label>
        <button class="btn block" id="send">Email me a sign-in link</button>`}
    </div>
    <p class="tiny faint" style="text-align:center">WhatsApp sign-in is coming soon.</p>
  </div>`;
  if (!sentTo) {
    const send = document.getElementById("send");
    send.onclick = async () => { const email = document.getElementById("email").value.trim(); if (!/^\S+@\S+\.\S+$/.test(email)) return toast("Enter a valid email.");
      send.disabled = true; send.textContent = "Sending…"; try { await api.sendCode(email); renderLogin(email); } catch (e) { toast(errMsg(e)); send.disabled = false; send.textContent = "Email me a sign-in link"; } };
  } else {
    document.getElementById("back").onclick = () => renderLogin();
    const v = document.getElementById("verify");
    v.onclick = async () => { v.disabled = true; try { await api.verifyCode(sentTo, document.getElementById("code").value.trim()); renderApp(); } catch (e) { toast(errMsg(e)); v.disabled = false; } };
  }
}
if (sb) sb.auth.onAuthStateChange((evt) => { if (evt === "SIGNED_IN" && location.pathname === "/app" && !document.getElementById("dash") && !document.getElementById("onb")) renderApp(); });

// ---------- onboarding: archetype → speak your schedule → preview → payout → live ----------
function parsedToDraft(parsed, prov) {
  const services = parsed.services.map((s, i) => ({ key: "n" + i, name: s.name, duration_min: s.duration_min, price: s.price, sessions: s.sessions, mode: s.mode, meet_url: "",
    kind: s.capacity > 1 ? "class" : "appointment", capacity: s.capacity || 1, lastminute_pct: 0, lastminute_hours: 3 }));
  const sig = (s) => JSON.stringify(s.windows.map((w) => [w.weekday, w.start, w.end]).sort());
  const shared = parsed.services.length > 0 && parsed.services.every((s) => sig(s) === sig(parsed.services[0]));
  const hours = [];
  parsed.services.forEach((s, i) => { if (shared && i > 0) return; s.windows.forEach((w) => hours.push({ weekday: w.weekday, start_time: minToHHMM(w.start), end_time: minToHHMM(Math.min(w.end, 1439)), svc: shared ? null : "n" + i })); });
  if (parsed.display_name && !prov.display_name) prov.display_name = parsed.display_name;
  if (parsed.currency) prov.currency = parsed.currency;
  return { services, hours };
}
// ================= onboarding v2: Business → Inventory → Channels → Payments → Go live =================
// Country catalogue: currency, time zone, dialling code, how people there pay, and which providers fit.
const COUNTRIES = {
  AE: { name: "United Arab Emirates", flag: "🇦🇪", cur: "AED", tz: "Asia/Dubai", dial: "971", pays: ["Apple Pay", "Google Pay", "Visa · Mastercard", "Tabby · Tamara (pay later)", "Cash"], gws: ["stripe", "checkout", "ngenius", "telr", "tabby", "link"] },
  SA: { name: "Saudi Arabia", flag: "🇸🇦", cur: "SAR", tz: "Asia/Riyadh", dial: "966", pays: ["mada", "Apple Pay", "STC Pay", "Visa · Mastercard", "Tabby · Tamara"], gws: ["moyasar", "hyperpay", "checkout", "tabby", "link"] },
  QA: { name: "Qatar", flag: "🇶🇦", cur: "QAR", tz: "Asia/Qatar", dial: "974", pays: ["Apple Pay", "Visa · Mastercard", "NAPS debit"], gws: ["checkout", "link"] },
  KW: { name: "Kuwait", flag: "🇰🇼", cur: "KWD", tz: "Asia/Kuwait", dial: "965", pays: ["KNET", "Apple Pay", "Visa · Mastercard"], gws: ["checkout", "link"] },
  OM: { name: "Oman", flag: "🇴🇲", cur: "OMR", tz: "Asia/Muscat", dial: "968", pays: ["Visa · Mastercard", "Apple Pay"], gws: ["checkout", "link"] },
  BH: { name: "Bahrain", flag: "🇧🇭", cur: "BHD", tz: "Asia/Bahrain", dial: "973", pays: ["BenefitPay", "Apple Pay", "Visa · Mastercard"], gws: ["checkout", "link"] },
  IN: { name: "India", flag: "🇮🇳", cur: "INR", tz: "Asia/Kolkata", dial: "91", pays: ["UPI (GPay, PhonePe, Paytm)", "RuPay · Visa · Mastercard", "Netbanking", "Wallets", "Cash"], gws: ["razorpay", "upi", "cashfree", "phonepe", "link"] },
  GB: { name: "United Kingdom", flag: "🇬🇧", cur: "GBP", tz: "Europe/London", dial: "44", pays: ["Apple Pay", "Google Pay", "Cards", "Klarna"], gws: ["stripe", "link"] },
  US: { name: "United States", flag: "🇺🇸", cur: "USD", tz: "America/New_York", dial: "1", pays: ["Apple Pay", "Google Pay", "Cards", "Cash App Pay"], gws: ["stripe", "link"] },
  SG: { name: "Singapore", flag: "🇸🇬", cur: "SGD", tz: "Asia/Singapore", dial: "65", pays: ["PayNow", "Apple Pay", "Cards"], gws: ["stripe", "link"] },
  NG: { name: "Nigeria", flag: "🇳🇬", cur: "NGN", tz: "Africa/Lagos", dial: "234", pays: ["Cards", "Bank transfer", "USSD"], gws: ["paystack", "flutterwave", "link"] },
  KE: { name: "Kenya", flag: "🇰🇪", cur: "KES", tz: "Africa/Nairobi", dial: "254", pays: ["M-Pesa", "Cards"], gws: ["mpesa", "flutterwave", "link"] },
  ZA: { name: "South Africa", flag: "🇿🇦", cur: "ZAR", tz: "Africa/Johannesburg", dial: "27", pays: ["Cards", "Instant EFT"], gws: ["paystack", "link"] },
  GH: { name: "Ghana", flag: "🇬🇭", cur: "GHS", tz: "Africa/Accra", dial: "233", pays: ["Mobile money", "Cards"], gws: ["paystack", "flutterwave", "link"] },
};
// Country packs: tax, usual day off, data-protection law, local payment partners. One platform; the country tunes the journey.
const PACKS = {
  AE: { tax: ["VAT", 5, "TRN"], off: [], law: "UAE PDPL", rails: "Stripe Connect · Tabby · Tamara" },
  SA: { tax: ["VAT", 15, "VAT no."], off: [5], law: "Saudi PDPL", rails: "Moyasar · HyperPay · Tap (mada, Apple Pay)", einv: "ZATCA e-invoice (FATOORAH)" },
  QA: { tax: ["Tax", 0, ""], off: [5], law: "Qatar PDPPL", rails: "Checkout.com · payment link" },
  KW: { tax: ["Tax", 0, ""], off: [5], law: "Kuwait DPPR", rails: "KNET via partner · payment link" },
  OM: { tax: ["VAT", 5, "VATIN"], off: [5], law: "Oman PDPL", rails: "Checkout.com · payment link" },
  BH: { tax: ["VAT", 10, "VAT no."], off: [5], law: "Bahrain PDPL", rails: "BenefitPay · Checkout.com" },
  IN: { tax: ["GST", 18, "GSTIN"], off: [0], law: "India DPDP Act", rails: "Razorpay (UPI, RuPay, cards)", einv: "GST e-invoice above the turnover limit" },
  GB: { tax: ["VAT", 20, "VAT no."], off: [0], law: "UK GDPR", rails: "Stripe Connect" },
  US: { tax: ["Sales tax", 0, ""], off: [0], law: "State privacy laws", rails: "Stripe Connect" },
  SG: { tax: ["GST", 9, "GST no."], off: [0], law: "Singapore PDPA", rails: "Stripe Connect (PayNow)" },
  NG: { tax: ["VAT", 7.5, "TIN"], off: [0], law: "Nigeria NDPA", rails: "Paystack · Flutterwave" },
  KE: { tax: ["VAT", 16, "PIN"], off: [0], law: "Kenya DPA", rails: "M-Pesa · Flutterwave" },
  ZA: { tax: ["VAT", 15, "VAT no."], off: [0], law: "South Africa POPIA", rails: "Paystack" },
  GH: { tax: ["VAT", 15, "TIN"], off: [0], law: "Ghana DPA", rails: "Paystack · Flutterwave" },
};
const packFor = (cc) => PACKS[cc] || { tax: ["Tax", 0, ""], off: [0], law: "Local data-protection law", rails: "Payment link" };
const taxLine = (p, amount) => { const r = Number(p.tax_rate) || 0; if (!r || !amount) return ""; const part = p.prices_include_tax === false ? amount * r / 100 : amount - amount / (1 + r / 100);
  return `${p.prices_include_tax === false ? "+" : "Incl."} ${p.tax_name || "VAT"} ${r}% · ${money(Math.round(part * 100) / 100, p.currency)}${p.tax_id ? ` · ${p.tax_name || "VAT"} ${p.tax_id}` : ""}`; };

// Payment providers. kind: stripe = Slot's Stripe Connect sign-up · upi / link = active as soon as entered · request = Slot switches it on for you.
const GATEWAYS = {
  stripe:      { name: "Stripe",            logo: "S",  hue: "#635BFF", what: "Cards, Apple Pay, Google Pay", how: "Sign up with Stripe inside Slot — about 5 minutes with your trade licence and bank details.", kind: "stripe", fast: true },
  razorpay:    { name: "Razorpay",          logo: "R",  hue: "#0C2451", what: "UPI, cards, netbanking, wallets", how: "Connect your Razorpay account. Money settles to your bank automatically.", kind: "request" },
  upi:         { name: "UPI ID",            logo: "₹",  hue: "#097939", what: "Straight to your bank via any UPI app", how: "Just your UPI ID. Clients pay from GPay, PhonePe or Paytm; you confirm with one tap.", kind: "upi", fast: true },
  cashfree:    { name: "Cashfree",          logo: "C",  hue: "#6933D3", what: "UPI, cards, netbanking", how: "We'll switch Cashfree on for you and email you to finish.", kind: "request" },
  phonepe:     { name: "PhonePe PG",        logo: "P",  hue: "#5F259F", what: "UPI, cards", how: "We'll switch PhonePe on for you and email you to finish.", kind: "request" },
  checkout:    { name: "Checkout.com",      logo: "✓",  hue: "#111827", what: "Cards, Apple Pay, local methods", how: "For larger businesses. We'll connect it with you.", kind: "request" },
  ngenius:     { name: "Network International", logo: "N", hue: "#00205B", what: "Cards & Apple Pay (N-Genius)", how: "Already bank with Network? We'll connect your N-Genius account.", kind: "request" },
  telr:        { name: "Telr",              logo: "T",  hue: "#E4002B", what: "Cards, Apple Pay, local methods", how: "We'll connect your Telr account with you.", kind: "request" },
  tabby:       { name: "Tabby",             logo: "t",  hue: "#3BFFC1", ink: "#0A0A0A", what: "Pay in 4, no interest", how: "Let clients split bigger bookings. We'll switch Tabby on for you.", kind: "request" },
  tamara:      { name: "Tamara",            logo: "t",  hue: "#F7BE7A", ink: "#0A0A0A", what: "Pay later in installments", how: "We'll switch Tamara on for you.", kind: "request" },
  moyasar:     { name: "Moyasar",           logo: "M",  hue: "#1D4ED8", what: "mada, Apple Pay, STC Pay, cards", how: "We'll connect your Moyasar account with you.", kind: "request" },
  hyperpay:    { name: "HyperPay",          logo: "H",  hue: "#0EA5E9", what: "mada, cards, Apple Pay", how: "We'll connect your HyperPay account with you.", kind: "request" },
  paystack:    { name: "Paystack",          logo: "P",  hue: "#00C3F7", ink: "#0A0A0A", what: "Cards, bank transfer, USSD", how: "We'll connect your Paystack account with you.", kind: "request" },
  flutterwave: { name: "Flutterwave",       logo: "F",  hue: "#F5A623", ink: "#0A0A0A", what: "Cards, mobile money, transfer", how: "We'll connect your Flutterwave account with you.", kind: "request" },
  mpesa:       { name: "M-Pesa",            logo: "M",  hue: "#4CAF50", what: "Lipa na M-Pesa", how: "We'll connect your Till or Paybill number.", kind: "request" },
  link:        { name: "My payment link",   logo: "🔗", hue: "#334155", what: "Any provider's payment page", how: "Paste a link from PayPal, Telr, Ziina or any provider. You confirm payments with one tap.", kind: "link", fast: true },
};
const CHANNEL_SETUP = [
  ["whatsapp", "💬", "WhatsApp assistant", "Answers and books 24/7, in 4 languages"],
  ["instagram", "📸", "Instagram", "A Book button in your bio and stories"],
  ["google", "🔎", "Google Maps", "\"Book online\" on your Google profile"],
  ["qr", "🧾", "QR at your door or desk", "Walk-ins scan and book — or check in"],
  ["website", "🌐", "Your website", "A booking widget that stays in sync"],
  ["tiktok", "🎵", "TikTok & Facebook", "Link in bio, tracked separately"],
];
const guessCountry = () => { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; const hit = Object.entries(COUNTRIES).find(([, c]) => c.tz === tz);
  if (hit) return hit[0]; if (/Kolkata|Calcutta/.test(tz)) return "IN"; if (/Dubai|Muscat/.test(tz)) return "AE"; const l = (navigator.language || "").split("-")[1]; return COUNTRIES[l] ? l : "AE"; };
const gwBadge = (g, st) => st === "active" ? `<span class="gst on">✓ Connected</span>` : st === "pending" ? `<span class="gst wait">Finishing sign-up</span>` : st === "requested" ? `<span class="gst wait">Activation requested</span>` : GATEWAYS[g].fast ? `<span class="gst">Instant</span>` : `<span class="gst">On request</span>`;

// Choose your business: search 100+ types, or browse by category. Built for one thumb.
function playbookPicker(onPick) {
  const PBK = window.SlotPlaybooks; let cat = "popular", q = "";
  const s = sheet(`<div class="pbp"><h3>What kind of business?</h3>
    <input class="input pbp-q" id="pbq" type="search" placeholder="Search: yoga, dentist, football, tutor…" autocomplete="off" enterkeyhint="search">
    <div class="pbp-cats" id="pbc">${[["popular", "★", "Popular"], ...PBK.CATS].map(([k, ic, n]) => `<button data-c="${k}" class="${k === cat ? "on" : ""}">${ic} ${esc(n)}</button>`).join("")}</div>
    <div class="pbp-list" id="pbl"></div></div>`);
  const list = s.el.querySelector("#pbl");
  const paint = () => {
    const rows = q ? PBK.search(q) : cat === "popular" ? PBK.POPULAR.map(PBK.byId) : PBK.ALL.filter((p) => p.cat === cat);
    list.innerHTML = rows.length ? rows.map((p) => { const sv = p.svcs.split(";").slice(0, 3).map((x) => x.split("|")[0]).join(" · ");
      return `<button class="pbp-row" data-id="${p.id}"><i>${p.icon}</i><span><b>${esc(p.name)}</b><small>${esc(sv)}</small></span><em>›</em></button>`; }).join("")
      : `<div class="pbp-none"><p class="small muted">No exact match — start with “Something else” and shape it your way.</p><button class="pbp-row" data-id="other"><i>✨</i><span><b>Something else</b><small>Start simple, add your own services</small></span><em>›</em></button></div>`;
    list.querySelectorAll("[data-id]").forEach((b) => b.onclick = () => { s.close(); onPick(b.dataset.id); });
  };
  s.el.querySelector("#pbq").oninput = (e) => { q = e.target.value; s.el.querySelectorAll("[data-c]").forEach((x) => x.classList.toggle("on", !q && x.dataset.c === cat)); paint(); };
  s.el.querySelectorAll("[data-c]").forEach((b) => b.onclick = () => { cat = b.dataset.c; q = ""; s.el.querySelector("#pbq").value = ""; s.el.querySelectorAll("[data-c]").forEach((x) => x.classList.toggle("on", x === b)); paint(); b.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); });
  paint();
}

function renderOnboarding() {
  const cc0 = guessCountry();
  const prov = { display_name: "", handle: "", tagline: "", whatsapp: "", country: cc0, currency: COUNTRIES[cc0].cur, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || COUNTRIES[cc0].tz,
    buffer_min: 0, payment_mode: "venue", payment_link: "", skin: "", location: "", maps_url: "", review_url: "", cutoff_hours: 4,
    pay_policy: "deposit", deposit_pct: 20, noshow_fee_pct: 0, gateway: "link", upi_id: null, channels: ["whatsapp", "instagram", "google", "qr"], wa_mode: "coexist",
    tax_name: packFor(cc0).tax[0], tax_rate: packFor(cc0).tax[1], tax_id: null, prices_include_tax: true };
  const accounts = {}; // gateway -> {status, details}
  let draft = null, text = "", step = 1, how = "", dir = 1, handleTouched = false;
  // The playbook: the chosen business template, its bricks (on/off) and its checklist.
  const PBK = window.SlotPlaybooks; let pb = null, bricks = {}, todos = {};
  const choosePlaybook = (id) => { pb = PBK.byId(id); if (!pb) return; const o = pb.o;
    prov.skin = pb.skin; prov.cutoff_hours = o.cut ?? 4; prov.travel_min = o.trv ?? (pb.svcs.includes("|home") ? 20 : 0);
    bricks = { reminders: true, cutoff: true, deposit: typeof o.dep === "number" && o.dep > 0, prepay: o.dep === "full", noshow: !!o.ns, buffer: !!o.buf, trial: !!o.trial,
      pack: pb.svcs.split(";").some((x) => +(x.split("|")[4] || 1) > 1), club: !!o.club, rebook: !!o.rebook, thanks: true, winback: !!o.rebook, birthday: !!o.club, gifts: !!o.gifts };
    todos = Object.fromEntries((o.todo || []).map((k) => [k, true]));
    how = "tpl"; draft = playbookDraft(); };
  const playbookDraft = () => { const all = PBK.services(pb, prov.currency), trial = pb.o.trial ? PBK.services({ id: pb.id + "t", svcs: pb.o.trial }, prov.currency)[0] : null;
    const services = all.filter((x) => bricks.pack || x.sessions === 1); if (trial && bricks.trial) services.push(trial);
    return { services: services.length ? services : all.slice(0, 1), hours: PBK.hours(pb.hours, packFor(prov.country).off || []) }; };
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const STEPS = ["Business", "Inventory", "Channels", "Payments"];
  const C = () => COUNTRIES[prov.country];

  // The card that builds itself as they go — like a new bank card being issued.
  const bizCard = () => { const sk = pb ? { icon: pb.icon } : SKINS[prov.skin] || SKINS.general, live = Object.entries(accounts).filter(([, a]) => a.status === "active").map(([g]) => GATEWAYS[g].name);
    return `<div class="bizcard ${prov.display_name ? "filled" : ""}">
      <div class="bc-top"><span class="bc-chip">${sk.icon}</span><span class="bc-flag">${C().flag} ${esc(prov.currency)}</span></div>
      <div class="bc-name">${esc(prov.display_name || "Your business")}</div>
      <div class="bc-link">${esc((HASH ? "slot.me" : location.host) + "/" + (prov.handle || slugify(prov.display_name) || "your-name"))}</div>
      <div class="bc-row">
        <span>${draft ? `${draft.services.length} service${draft.services.length === 1 ? "" : "s"}` : "No services yet"}</span>
        <span>${step >= 3 ? prov.channels.map((c) => (CHANNEL_SETUP.find((x) => x[0] === c) || [])[1] || "").join(" ") : ""}</span>
        <span>${live.length ? "💳 " + esc(live[0]) : step >= 4 ? "💵 Cash" : ""}</span>
      </div></div>`; };
  const shell = (body, { cta = "Continue", ctaId = "next", disabled = false, secondary = "" } = {}) => `<div class="onb ${dir > 0 ? "fwd" : "back"}" id="onb">
      <div class="onb-top">
        <button class="onb-back" id="bk" ${step === 1 ? "hidden" : ""} aria-label="Back">‹</button>
        <div class="onb-prog">${STEPS.map((s, i) => `<div class="${i + 1 < step ? "done" : i + 1 === step ? "on" : ""}"><i></i><span>${s}</span></div>`).join("")}</div>
      </div>
      ${bizCard()}
      <div class="onb-body">${body}</div>
      <div class="onb-cta"><button class="btn block liquid-btn" id="${ctaId}" ${disabled ? "disabled" : ""}><span>${cta}</span></button>${secondary}</div>
    </div>`;
  const go = (n) => { dir = n > step ? 1 : -1; step = n; draw(); window.scrollTo(0, 0); };

  function draw() {
    if (step === 1) return stepBusiness();
    if (step === 2) return stepInventory();
    if (step === 3) return stepChannels();
    if (step === 4) return stepPayments();
    return stepReview();
  }

  // ---- 1. Business ----
  function stepBusiness() {
    const top = ["AE", "SA", "IN", "QA", "KW", "GB"], more = Object.keys(COUNTRIES).filter((k) => !top.includes(k));
    $app.innerHTML = shell(`
      <h1 class="onb-h">Let's set up your business</h1>
      <p class="onb-sub">One time, about two minutes. You can change anything later.</p>
      <div class="onb-q">Where do you work?</div>
      <div class="flagrow">${top.map((k) => `<button class="flagb ${prov.country === k ? "on" : ""}" data-cc="${k}"><i>${COUNTRIES[k].flag}</i>${esc(COUNTRIES[k].name.replace("United Arab Emirates", "UAE").replace("United Kingdom", "UK").replace("Saudi Arabia", "Saudi"))}</button>`).join("")}
        <select class="flagb sel" id="ccm" aria-label="Other country"><option value="">More…</option>${more.map((k) => `<option value="${k}" ${prov.country === k ? "selected" : ""}>${COUNTRIES[k].flag} ${esc(COUNTRIES[k].name)}</option>`).join("")}</select></div>
      <div class="onb-q">What kind of business?</div>
      ${pb ? `<button class="pb-chosen" id="pbpick"><i>${pb.icon}</i><span><b>${esc(pb.name)}</b><small>${esc((PBK.CATS.find((c) => c[0] === pb.cat) || [])[2] || "")} · best practice loaded</small></span><em>Change</em></button>`
        : `<div class="typegrid">${PBK.POPULAR.slice(0, 8).map((id) => { const x = PBK.byId(id); return `<button class="typeb" data-pb="${id}"><i>${x.icon}</i><b>${esc(x.name)}</b></button>`; }).join("")}</div>
      <button class="pb-search" id="pbpick">🔎 <span>Search ${PBK.ALL.length}+ business types</span><em>›</em></button>`}
      <label class="f"><span>Business name clients see</span><input class="input big" id="dn" value="${esc(prov.display_name)}" placeholder="e.g. Glow Salon Jumeirah" autocomplete="organization"></label>
      <label class="f"><span>Your booking link</span><div class="prefix"><b>${esc(HASH ? "slot.me" : location.host)}/</b><input class="input" id="hd" value="${esc(prov.handle)}" ${DEMO ? "disabled" : ""} autocapitalize="off"></div></label>
      <label class="f"><span>Business WhatsApp</span><div class="prefix"><b>+${esc(C().dial)}</b><input class="input" id="wa" type="tel" inputmode="tel" value="${esc(prov.whatsapp.replace(new RegExp("^" + C().dial), ""))}" placeholder="50 123 4567"></div></label>`,
      { disabled: !ready1() });
    const dn = document.getElementById("dn"), hd = document.getElementById("hd"), wa = document.getElementById("wa");
    const sync = () => { prov.display_name = dn.value.trim(); if (!handleTouched) { prov.handle = DEMO ? "demo" : slugify(dn.value); hd.value = prov.handle; } else prov.handle = slugify(hd.value);
      prov.whatsapp = C().dial + digits(wa.value).replace(new RegExp("^(00)?" + C().dial), "").replace(/^0+/, "");
      const card = $app.querySelector(".bizcard"); card.outerHTML = bizCard(); document.getElementById("next").disabled = !ready1(); };
    dn.oninput = sync; wa.oninput = sync; hd.oninput = () => { handleTouched = true; sync(); };
    const setCountry = (k) => { prov.country = k; prov.currency = COUNTRIES[k].cur; prov.timezone = COUNTRIES[k].tz; prov.tax_name = packFor(k).tax[0]; prov.tax_rate = packFor(k).tax[1]; if (k === "IN") prov.gateway = "upi"; if (pb) draft = playbookDraft(); draw(); };
    $app.querySelectorAll("[data-cc]").forEach((b) => b.onclick = () => setCountry(b.dataset.cc));
    document.getElementById("ccm").onchange = (e) => e.target.value && setCountry(e.target.value);
    $app.querySelectorAll("[data-pb]").forEach((b) => b.onclick = () => { choosePlaybook(b.dataset.pb); draw(); });
    document.getElementById("pbpick").onclick = () => playbookPicker((id) => { choosePlaybook(id); draw(); });
    document.getElementById("next").onclick = () => {
      if (!DEMO && (prov.handle.length < 3 || RESERVED.has(prov.handle))) return toast("Pick a link name of at least 3 letters.");
      go(2); };
  }
  const ready1 = () => !!pb && prov.display_name.length >= 2 && digits(prov.whatsapp).length - C().dial.length >= 7;

  // ---- 2. Inventory ----
  function stepInventory() {
    const sk = SKINS[prov.skin] || SKINS.general;
    $app.innerHTML = shell(`
      <h1 class="onb-h">What do you sell, and when?</h1>
      <p class="onb-sub">Your services, prices and opening hours become bookable slots on every channel at once.</p>
      <div class="howgrid">
        <button class="howb ${how === "ai" ? "on" : ""}" data-how="ai"><i>✨</i><b>Describe it</b><small>Speak or type, Slot builds it</small></button>
        <button class="howb ${how === "tpl" ? "on" : ""}" data-how="tpl"><i>${pb ? pb.icon : "⚡"}</i><b>${pb ? "Best-practice template" : "Use a template"}</b><small>${esc(pb ? pb.name : "Ready-made for " + sk.label.split(" /")[0].toLowerCase())}</small></button>
        <button class="howb ${how === "manual" ? "on" : ""}" data-how="manual"><i>✍️</i><b>Add myself</b><small>Service by service</small></button>
      </div>
      ${how === "ai" ? `<div class="speak"><textarea class="input" id="tx" rows="4" placeholder="${esc(EXAMPLES[prov.skin] || EXAMPLES.general || "")}">${esc(text)}</textarea>
          ${Rec ? `<button class="mic" id="mic" aria-label="Speak"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg></button>` : ""}</div>
        <button class="btn block ghost" id="build">✨ Build my schedule</button>` : ""}
      ${draft ? invPreview() : ""}
      ${pb ? playbookBricks() : ""}`, { disabled: !(draft && draft.services.length && draft.services.every((s) => s.name)) });
    $app.querySelectorAll("[data-how]").forEach((b) => b.onclick = () => { how = b.dataset.how;
      if (how === "tpl") { if (pb) draft = playbookDraft(); else { const p = window.SlotParser.parseSchedule(EXAMPLES[prov.skin] || EXAMPLES.salon, { currency: prov.currency }); draft = parsedToDraft(p, { ...prov, display_name: prov.display_name || "x" }); } }
      if (how === "manual") draft = { services: [{ key: "n0", name: "", duration_min: 60, price: 0, sessions: 1, mode: "venue", meet_url: "", kind: "appointment", capacity: 1, lastminute_pct: 0, lastminute_hours: 3 }],
        hours: [1, 2, 3, 4, 5].map((wd) => ({ weekday: wd, start_time: "09:00", end_time: "18:00", svc: null })) };
      if (how === "ai") draft = null;
      draw(); });
    const tx = document.getElementById("tx"); if (tx) tx.oninput = () => { text = tx.value; };
    const build = document.getElementById("build"); if (build) build.onclick = () => {
      text = tx.value.trim(); if (text.length < 10) return toast("Describe your services and hours in a sentence or two.");
      const p = window.SlotParser.parseSchedule(text, { currency: prov.currency });
      if (!p.services.length) return toast("I couldn't find days or times. Try: 'Mon to Fri, 9am to 5pm, 60 minutes, " + prov.currency + " 200'.");
      draft = parsedToDraft(p, prov); draw(); };
    const mic = document.getElementById("mic");
    if (mic) mic.onclick = () => { const r = new Rec(); r.lang = { ar: "ar-AE", hi: "hi-IN", ml: "ml-IN" }[LANG] || navigator.language || "en-US"; r.interimResults = true;
      const before = tx.value ? tx.value.trim() + " " : ""; mic.classList.add("live");
      r.onresult = (e) => { tx.value = before + Array.from(e.results).map((x) => x[0].transcript).join(" "); text = tx.value; };
      r.onend = () => mic.classList.remove("live"); r.onerror = () => { mic.classList.remove("live"); toast("Couldn't hear that — try typing."); }; try { r.start(); } catch { mic.classList.remove("live"); } };
    bindInv(); bindBricks();
    document.getElementById("bk").onclick = () => { readInv(); go(1); };
    document.getElementById("next").onclick = () => { readInv(); if (!draft.services.every((s) => s.name.trim() && s.duration_min >= 5 && s.price >= 0)) return toast("Give each service a name, minutes and a price.");
      if (!draft.hours.length) return toast("Pick at least one working day."); go(3); };
  }
  const invPreview = () => `<div class="invlist">${draft.services.map((s, i) => `<div class="invrow" data-i="${i}">
      <input class="input" data-k="name" value="${esc(s.name)}" placeholder="Service name" aria-label="Service name">
      <div class="invnums"><label><input class="input" data-k="duration_min" type="number" min="5" step="5" inputmode="numeric" value="${s.duration_min}"><span>min</span></label>
        <label><input class="input" data-k="price" type="number" min="0" inputmode="decimal" value="${s.price}"><span>${esc(prov.currency)}</span></label>
        ${draft.services.length > 1 ? `<button class="x" data-rm="${i}" aria-label="Remove">✕</button>` : ""}</div>
      <button class="inv-where" data-wh="${i}">${esc(whereLabel(s))} <span>›</span></button></div>`).join("")}
      <button class="link small" id="addsv">+ Add a service</button></div>
    <div class="onb-q">Open on</div>
    <div class="daypick">${[1, 2, 3, 4, 5, 6, 0].map((wd) => `<button class="${draft.hours.some((h) => h.weekday === wd) ? "on" : ""}" data-wd="${wd}">${WEEKDAYS[wd].slice(0, 2)}</button>`).join("")}</div>
    <div class="grid2"><label class="f"><span>From</span><input class="input" id="hs" type="time" value="${(draft.hours[0] || {}).start_time || "09:00"}"></label>
      <label class="f"><span>Until</span><input class="input" id="he" type="time" value="${(draft.hours[0] || {}).end_time || "18:00"}"></label></div>
    ${draft.hours.length ? `<p class="tiny faint">${summarizeHours(draft.hours, draft.services)}</p>` : ""}`;
  // The Lego: every best practice of this trade as a brick to keep or remove. Required bricks are locked.
  const brickText = (t) => { const o = pb.o, trial = o.trial ? o.trial.split("|")[0] : "", clubName = { rewards: "Points & tiers", membership: "Membership club", stamps: "Stamp card" }[o.club] || "Stamp card";
    return t.replace("{cut}", o.cut ?? 4).replace("{dep}", typeof o.dep === "number" && o.dep ? o.dep : 20).replace("{ns}", o.ns || 50).replace("{buf}", o.buf || 10).replace("{trial}", trial || "A first session free").replace("{club}", clubName).replace("{rebook}", o.rebook || 30); };
  const playbookBricks = () => { const o = pb.o, must = new Set(o.must || []), rel = PBK.BRICKS.filter(([k]) => !(k === "deposit" && o.dep === "full") && !(k === "prepay" && o.dep !== "full") && !(k === "trial" && !o.trial));
    const on = Object.values(bricks).filter(Boolean).length + Object.values(todos).filter(Boolean).length;
    return `<div class="pb-head"><div class="onb-q">The ${esc(pb.name)} playbook</div><span class="pill">${on} on</span></div>
      <p class="tiny faint" style="margin-top:-4px">What the best ${esc(pb.name.toLowerCase())} businesses do. Keep what fits, switch off what doesn't — change it any time.</p>
      <div class="bricks pbb">${rel.map(([k, ic, t, d, req]) => `<button class="pbrick ${bricks[k] ? "on" : ""} ${req ? "req" : ""}" data-bk="${k}" ${req ? "aria-disabled=\"true\"" : ""}><i>${ic}</i><span><b>${esc(t)}</b><small>${esc(brickText(d))}</small></span><em>${req ? "🔒" : bricks[k] ? "✓" : "+"}</em></button>`).join("")}</div>
      ${(o.todo || []).length ? `<div class="onb-q">Checklist for your first weeks</div><div class="pbtodo">${o.todo.map((k) => { const x = PBK.TODO[k]; if (!x) return ""; const req = must.has(k);
        return `<button class="ptodo ${todos[k] ? "on" : ""} ${req ? "req" : ""}" data-td="${k}" title="${esc(x[2])}"><i>${x[0]}</i>${esc(x[1])}${req ? " 🔒" : ""}</button>`; }).join("")}</div>` : ""}`; };
  const bindBricks = () => { if (!pb) return;
    $app.querySelectorAll("[data-bk]").forEach((b) => b.onclick = () => { const k = b.dataset.bk, req = (PBK.BRICKS.find((x) => x[0] === k) || [])[4];
      if (req) return toast("This one protects your time — it stays on.");
      readInv(); bricks[k] = !bricks[k];
      if (k === "deposit" && bricks.deposit) bricks.prepay = false; if (k === "prepay" && bricks.prepay) bricks.deposit = false;
      if (k === "trial" || k === "pack") { const keep = draft.services.filter((x) => !x.key.startsWith(pb.id)); draft.services = [...playbookDraft().services, ...keep]; }
      draw(); });
    $app.querySelectorAll("[data-td]").forEach((b) => b.onclick = () => { const k = b.dataset.td; if ((pb.o.must || []).includes(k)) return toast("Required for this kind of business."); todos[k] = !todos[k]; b.classList.toggle("on", !!todos[k]); });
  };
  const readInv = () => { if (!draft) return; $app.querySelectorAll(".invrow").forEach((el) => { const s = draft.services[+el.dataset.i];
    el.querySelectorAll("[data-k]").forEach((inp) => { s[inp.dataset.k] = inp.dataset.k === "name" ? inp.value.trim() : Number(inp.value); }); }); };
  const bindInv = () => {
    if (!draft) return;
    $app.querySelectorAll(".invrow input").forEach((i) => i.oninput = () => { readInv(); document.getElementById("next").disabled = !draft.services.every((s) => s.name); });
    $app.querySelectorAll("[data-wh]").forEach((b) => b.onclick = () => { readInv(); const s = draft.services[+b.dataset.wh]; whereSheet(s, () => { if (isVisit(s) && !prov.travel_min) prov.travel_min = 20; draw(); }); });
    $app.querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => { readInv(); const s = draft.services.splice(+b.dataset.rm, 1)[0]; draft.hours = draft.hours.filter((h) => h.svc !== s.key); draw(); });
    const add = document.getElementById("addsv"); if (add) add.onclick = () => { readInv(); draft.services.push({ key: "n" + Date.now(), name: "", duration_min: 60, price: 0, sessions: 1, mode: "venue", meet_url: "", kind: "appointment", capacity: 1, lastminute_pct: 0, lastminute_hours: 3 }); draw(); };
    const hs = document.getElementById("hs"), he = document.getElementById("he");
    const setTimes = () => { draft.hours.forEach((h) => { h.start_time = hs.value; h.end_time = he.value; }); };
    if (hs) { hs.onchange = () => { setTimes(); draw(); }; he.onchange = () => { setTimes(); draw(); }; }
    $app.querySelectorAll("[data-wd]").forEach((b) => b.onclick = () => { readInv(); const wd = +b.dataset.wd;
      if (draft.hours.some((h) => h.weekday === wd)) draft.hours = draft.hours.filter((h) => h.weekday !== wd);
      else draft.hours.push({ weekday: wd, start_time: hs.value, end_time: he.value, svc: null }); draw(); });
  };

  // ---- 3. Channels ----
  function stepChannels() {
    $app.innerHTML = shell(`
      <h1 class="onb-h">Where will clients find you?</h1>
      <p class="onb-sub">WhatsApp is the heart of Slot. Tell us which one you use — you'll connect it in one tap right after going live.</p>
      <div class="onb-q">Your WhatsApp</div>
      <div class="wz-opts">${Object.entries(WA_MODES).map(([k, m]) => `<button class="wz-opt ${prov.wa_mode === k ? "picked" : ""} ${k === "coexist" ? "rec" : ""}" data-wam="${k}"><i>${m.i}</i><span><b>${m.t}</b><small>${m.s}</small></span><em>${prov.wa_mode === k ? "✓" : m.tag}</em></button>`).join("")}</div>
      <div class="onb-q">Other channels</div>
      <div class="chlist">${CHANNEL_SETUP.map(([k, i, l, d]) => `<button class="chrow ${prov.channels.includes(k) ? "on" : ""}" data-chn="${k}"><i>${i}</i><span><b>${esc(l)}</b><small>${esc(d)}</small></span><em class="tog"></em></button>`).join("")}
        <div class="chrow fixed"><i>🚶</i><span><b>Walk-ins & phone</b><small>Always on — add them with the + button</small></span><em class="tog on"></em></div></div>`,
      { disabled: false });
    $app.querySelectorAll("[data-chn]").forEach((b) => b.onclick = () => { const k = b.dataset.chn; prov.channels = prov.channels.includes(k) ? prov.channels.filter((x) => x !== k) : [...prov.channels, k];
      b.classList.toggle("on"); $app.querySelector(".bizcard").outerHTML = bizCard(); });
    $app.querySelectorAll("[data-wam]").forEach((b) => b.onclick = () => { prov.wa_mode = b.dataset.wam; try { localStorage.setItem("slot_wa_mode", prov.wa_mode); } catch {} stepChannels(); });
    document.getElementById("bk").onclick = () => go(2);
    document.getElementById("next").onclick = () => go(4);
  }

  // ---- 4. Payments ----
  function stepPayments() {
    const c = C(), list = c.gws.filter((g) => GATEWAYS[g]);
    const anyActive = Object.values(accounts).some((a) => a.status === "active");
    $app.innerHTML = shell(`
      <h1 class="onb-h">Get paid your way</h1>
      <p class="onb-sub">${c.flag} In ${esc(c.name.replace("United Arab Emirates", "the UAE").replace("United Kingdom", "the UK").replace("United States", "the US"))}, your clients pay with:</p>
      <div class="paychips">${c.pays.map((p) => `<span>${esc(p)}</span>`).join("")}</div>
      <div class="onb-q">When do clients pay?</div>
      <div class="seg"><button data-pp="venue" class="${prov.pay_policy === "venue" ? "on" : ""}">At the visit</button><button data-pp="deposit" class="${prov.pay_policy === "deposit" ? "on" : ""}">Deposit</button><button data-pp="full" class="${prov.pay_policy === "full" ? "on" : ""}">In full</button></div>
      ${prov.pay_policy === "deposit" ? `<div class="chips">${[10, 20, 30, 50].map((x) => `<button class="chipb ${prov.deposit_pct === x ? "on" : ""}" data-dp="${x}">${x}% deposit</button>`).join("")}</div>` : ""}
      <p class="tiny faint">${prov.pay_policy === "venue" ? "Clients pay when they arrive. You can still take cards and UPI at the desk." : "Paying upfront is the strongest protection against no-shows. Deposits are kept automatically if someone doesn't come."}</p>
      <div class="onb-q">Connect how you receive money</div>
      <div class="gwlist">${list.map((g) => { const G = GATEWAYS[g], a = accounts[g];
        return `<button class="gwrow ${a && a.status === "active" ? "on" : ""}" data-gwc="${g}"><span class="gwlogo" style="background:${G.hue};color:${G.ink || "#fff"}">${esc(G.logo)}</span>
          <span class="gwtxt"><b>${esc(G.name)}</b><small>${esc(G.what)}</small></span>${gwBadge(g, a && a.status)}</button>`; }).join("")}
        <div class="gwrow fixed"><span class="gwlogo" style="background:#E7E1D3;color:#10201C">💵</span><span class="gwtxt"><b>Cash & card at the desk</b><small>Always available — mark paid in one tap</small></span><span class="gst on">✓ On</span></div>
      </div>
      <p class="tiny faint">🔒 Money goes straight from your client to your account. Slot never holds your money.</p>
      <div class="pack"><div class="pack-h">${c.flag} ${esc(c.name)} pack</div>
        <div class="pack-r"><span>🧾 ${esc(prov.tax_name)} ${prov.tax_rate}%</span><button class="tog-btn" id="incl"><em class="tog ${prov.prices_include_tax ? "on" : ""}"></em></button><small>${prov.prices_include_tax ? "Your prices include tax" : "Tax is added on top"}</small></div>
        <div class="pack-r"><span>🔐 ${esc(packFor(prov.country).law)}</span><small>Consent, export and deletion built in</small></div>
        ${packFor(prov.country).einv ? `<div class="pack-r"><span>📄 ${esc(packFor(prov.country).einv)}</span><small>Add your tax number in Setup</small></div>` : ""}
        <div class="pack-r"><span>🤝 ${esc(packFor(prov.country).rails)}</span><small>Local payment partners</small></div></div>`,
      { cta: anyActive || prov.pay_policy === "venue" ? "Continue" : "Continue — connect later", secondary: "" });
    $app.querySelectorAll("[data-pp]").forEach((b) => b.onclick = () => { prov.pay_policy = b.dataset.pp; draw(); });
    $app.querySelectorAll("[data-dp]").forEach((b) => b.onclick = () => { prov.deposit_pct = +b.dataset.dp; draw(); });
    $app.querySelectorAll("[data-gwc]").forEach((b) => b.onclick = () => connectSheet(b.dataset.gwc));
    document.getElementById("incl").onclick = () => { prov.prices_include_tax = !prov.prices_include_tax; draw(); };
    document.getElementById("bk").onclick = () => go(3);
    document.getElementById("next").onclick = () => go(5);
  }
  function connectSheet(g) {
    const G = GATEWAYS[g], a = accounts[g];
    const s = sheet(`<div class="cx-head"><span class="gwlogo lg" style="background:${G.hue};color:${G.ink || "#fff"}">${esc(G.logo)}</span><div><h3>${esc(G.name)}</h3><p class="small muted">${esc(G.what)}</p></div></div>
      <p class="small">${esc(G.how)}</p>
      ${G.kind === "upi" ? `<label class="f"><span>Your UPI ID</span><input class="input big" id="cx-upi" placeholder="yourname@okhdfcbank" autocapitalize="off" value="${esc((a && a.details.upi_id) || "")}"></label>` : ""}
      ${G.kind === "link" ? `<label class="f"><span>Your payment link</span><input class="input" id="cx-link" placeholder="https://…" autocapitalize="off" value="${esc((a && a.details.link) || "")}"></label>` : ""}
      <ul class="cx-steps">${G.kind === "stripe" ? `<li>Slot opens Stripe's secure sign-up</li><li>You add your business and bank details on Stripe</li><li>Back in Slot — cards & Apple Pay switch on</li>`
        : G.kind === "request" ? `<li>You request ${esc(G.name)} here</li><li>Slot's team activates it and emails you</li><li>It switches on — nothing to change in your link</li>` : `<li>Clients pay you directly</li><li>They tap "I've paid"</li><li>You confirm with one tap in Slot</li>`}</ul>
      <button class="btn block liquid-btn" id="cx-go"><span>${G.kind === "stripe" ? "Continue to Stripe" : G.kind === "request" ? (a ? "Requested ✓" : `Request ${esc(G.name)}`) : "Connect"}</span></button>
      ${a ? `<button class="link small" id="cx-rm" style="display:block;margin:4px auto 0">Remove</button>` : ""}
      <p class="tiny faint" style="text-align:center">🔒 Slot never sees your card or bank passwords.</p>`);
    const goBtn = s.el.querySelector("#cx-go");
    goBtn.onclick = async () => {
      if (G.kind === "upi") { const v = s.el.querySelector("#cx-upi").value.trim(); if (!/^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,64}$/.test(v)) return toast("That doesn't look like a UPI ID (name@bank).");
        accounts.upi = { status: "active", details: { upi_id: v } }; prov.upi_id = v; prov.gateway = "upi"; }
      else if (G.kind === "link") { const v = s.el.querySelector("#cx-link").value.trim(); if (!/^https:\/\/\S{4,}$/.test(v)) return toast("Paste the full link, starting with https://");
        accounts.link = { status: "active", details: { link: v } }; prov.payment_link = v; if (!Object.values(accounts).some((x, i) => x.status === "active" && Object.keys(accounts)[i] !== "link")) prov.gateway = "link"; }
      else if (G.kind === "stripe") {
        goBtn.disabled = true; goBtn.querySelector("span").textContent = "Opening Stripe…";
        await new Promise((r) => setTimeout(r, 900));
        // The real Stripe sign-up needs the business saved first; it runs right after "Go live".
        accounts.stripe = { status: DEMO ? "active" : "pending", details: {}, connectAfterSave: !DEMO }; if (DEMO) prov.gateway = "stripe";
        s.close(); toast(DEMO ? "Stripe connected (demo) ✓" : "Stripe sign-up opens right after you go live"); return draw();
      }
      else accounts[g] = { status: "requested", details: {} };
      s.close(); draw(); toast(G.kind === "request" ? `${G.name} requested — we'll email you when it's on` : `${G.name} connected ✓`);
    };
    const rm = s.el.querySelector("#cx-rm"); if (rm) rm.onclick = () => { delete accounts[g]; if (prov.gateway === g) prov.gateway = "link"; s.close(); draw(); };
  }

  // ---- Review & go live ----
  function stepReview() {
    const live = Object.entries(accounts).filter(([, a]) => a.status === "active"), other = Object.entries(accounts).filter(([, a]) => a.status !== "active");
    const policy = { venue: "Clients pay at the visit", deposit: `${prov.deposit_pct}% deposit when booking`, full: "Clients pay in full when booking" }[prov.pay_policy];
    $app.innerHTML = shell(`
      <h1 class="onb-h">Ready to go live</h1>
      <p class="onb-sub">Here's your business on Slot.</p>
      <div class="review">
        <div class="rv"><i>🏷</i><span><b>${esc(prov.display_name)}</b><small>${esc((HASH ? "slot.me" : location.host) + "/" + prov.handle)} · ${C().flag} ${esc(prov.currency)}</small></span><button class="link tiny" data-edit="1">Edit</button></div>
        <div class="rv"><i>🗓</i><span><b>${draft.services.length} service${draft.services.length === 1 ? "" : "s"}</b><small>${draft.services.map((s) => esc(s.name)).slice(0, 3).join(" · ")}</small></span><button class="link tiny" data-edit="2">Edit</button></div>
        <div class="rv"><i>📣</i><span><b>${prov.channels.length + 1} channels</b><small>${prov.channels.map((c) => esc((CHANNEL_SETUP.find((x) => x[0] === c) || [, , c])[2])).join(" · ")} · Walk-ins</small></span><button class="link tiny" data-edit="3">Edit</button></div>
        <div class="rv"><i>💳</i><span><b>${esc(policy)}</b><small>${live.length ? live.map(([g]) => esc(GATEWAYS[g].name)).join(" · ") + " · " : ""}Cash & card${other.length ? ` · ${other.map(([g]) => esc(GATEWAYS[g].name)).join(", ")} (activating)` : ""}</small></span><button class="link tiny" data-edit="4">Edit</button></div>
      </div>
      ${prov.pay_policy !== "venue" && !live.length && !accounts.stripe ? `<p class="paynote">No online payment connected yet — bookings will say "pay at the visit" until you connect one.</p>` : ""}`,
      { cta: "Go live 🚀", ctaId: "live" });
    $app.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => go(+b.dataset.edit));
    document.getElementById("bk").onclick = () => go(4);
    document.getElementById("live").onclick = async (e) => {
      const btn = e.currentTarget; btn.disabled = true; btn.querySelector("span").textContent = "Going live…";
      const online = live.length || accounts.stripe;
      if (pb) { const o = pb.o;
        prov.cutoff_hours = o.cut ?? prov.cutoff_hours; prov.buffer_min = bricks.buffer ? Math.min(120, o.buf || 10) : 0; prov.noshow_fee_pct = bricks.noshow ? (o.ns || 50) : 0;
        prov.pay_policy = bricks.prepay ? "full" : bricks.deposit ? "deposit" : "venue"; if (bricks.deposit) prov.deposit_pct = Math.max(5, typeof o.dep === "number" && o.dep ? o.dep : 20);
        const t = o.terms || [];
        prov.crm = { journeys: { thanks: !!bricks.thanks, rebook: !!bricks.rebook, birthday: !!bricks.birthday, winback: !!bricks.winback, package: !!bricks.pack },
          playbook: { id: pb.id, name: pb.name, icon: pb.icon, rebook_days: o.rebook || 0, todo: Object.keys(todos).filter((k) => todos[k] || (o.must || []).includes(k)), done: [], must: o.must || [],
            terms: t.length ? { client: t[0], clients: t[1], session: t[2] } : null } };
        const club = defaultClub({ ...prov }, o.club || "stamps");
        if (!bricks.club) Object.keys(club).forEach((k) => { if (club[k] && typeof club[k] === "object" && "on" in club[k] && k !== "gifts") club[k].on = false; });
        club.gifts = { ...(club.gifts || {}), on: !!bricks.gifts }; club.on = !!(bricks.club || bricks.gifts); prov.club = club; }
      const { wa_mode, ...provCols } = prov;
      const p = { ...provCols, pay_policy: online ? prov.pay_policy : "venue", payment_mode: online && prov.pay_policy !== "venue" ? "link" : "venue",
        upi_id: prov.upi_id || null, handle: DEMO ? "demo" : prov.handle };
      try {
        await api.saveSetup({ provider: p, services: draft.services, hours: draft.hours });
        await api.savePaymentAccounts(Object.entries(accounts).map(([gateway, a]) => ({ gateway, details: a.details || {}, is_primary: gateway === prov.gateway })));
        if (accounts.stripe && accounts.stripe.connectAfterSave) {
          const r = await api.connectStripe(`${origin}/app`).catch((err) => ({ mode: "error", err }));
          if (r.mode === "redirect") { location.href = r.url; return; }
          if (r.mode === "queued") toast("Stripe sign-up is reserved — we'll email you the moment it's ready.");
        }
        renderLive(await api.myProvider());
      } catch (err) { toast(errMsg(err)); btn.disabled = false; btn.querySelector("span").textContent = "Go live 🚀"; }
    };
  }
  draw();
}

function summarizeHours(hours, services) {
  const groups = {};
  hours.forEach((h) => { const k = `${h.svc || ""}|${h.start_time}|${h.end_time}`; (groups[k] = groups[k] || []).push(h.weekday); });
  const fmt = (t) => { const m = hhmmToMin(t), h = Math.floor(m / 60) % 12 || 12, mm = m % 60; return `${h}${mm ? ":" + pad(mm) : ""}${m < 720 ? "am" : "pm"}`; };
  const dayList = (ds) => { const o = [1,2,3,4,5,6,0].filter((d) => ds.includes(d)); if (o.length === 7) return "Every day";
    const idx = o.map((d) => [1,2,3,4,5,6,0].indexOf(d)); const contiguous = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
    return contiguous && o.length > 2 ? `${WEEKDAYS[o[0]]}–${WEEKDAYS[o[o.length - 1]]}` : o.map((d) => WEEKDAYS[d]).join(", "); };
  return Object.entries(groups).map(([k, ds]) => { const [svc, s, e] = k.split("|"); const sv = svc && services.find((x) => x.key === svc);
    return `${dayList(ds)} ${fmt(s)}–${fmt(e)}${sv ? ` · ${esc(sv.name)}` : ""}`; }).join("<br>");
}

// "Aha" screen after going live
function renderLive(me) {
  const link = linkFor(me.handle);
  const auto = `Hi! 👋 Thanks for your message. You can see my open times and book instantly here: ${refLink(me.handle, "wa")}`;
  $app.innerHTML = `<div class="wrap stack-lg">
    <div class="live-hero"><div class="confetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join("")}</div>
      <span class="pill" style="background:var(--amber);color:var(--ink)">You're live</span>
      <h1 style="font-size:34px;margin-top:12px">${hiName(me.display_name) ? esc(hiName(me.display_name)) + ", your" : "Your"} booking link is ready.</h1>
      <div class="liveurl">${esc(link.replace(/^https?:\/\//, ""))}</div>
      <div class="qr-box" style="align-self:center">${qrSvg(link, 150)}</div>
    </div>
    <div id="wa-slot">${waCard(null)}</div>
    <button class="btn block wa" id="status">Share to WhatsApp Status</button>
    <button class="btn block ghost" id="ig">Copy for Instagram bio</button>
    <button class="btn block ghost" id="auto">Set your WhatsApp auto-reply</button>
    <a class="btn block" href="/app" data-nav>Open my agenda</a>
  </div>`;
  const waBind = async () => { const acc = await api.waAccount().catch(() => null), slot = document.getElementById("wa-slot"); if (!slot) return; slot.innerHTML = waCard(acc);
    slot.querySelector("#wacard").onclick = () => acc && acc.status === "active" ? toast("WhatsApp is connected ✓") : waSheet(me, { mode: (() => { try { return localStorage.getItem("slot_wa_mode") || ""; } catch { return ""; } })(), onDone: waBind }); };
  waBind();
  document.getElementById("status").onclick = () => imageSheet(storyImage(me, link), "Your WhatsApp Status graphic", `slot-${me.handle}-status.png`, `Book your next ${(SKINS[me.skin] || SKINS.general).session.toLowerCase()} with me 👉 ${link}`);
  document.getElementById("ig").onclick = () => copy(`📅 Book a slot ↓\n${refLink(me.handle, "ig")}`, "Copied — paste it into your Instagram bio");
  document.getElementById("auto").onclick = () => { const s = sheet(`<h3>WhatsApp auto-reply</h3><p class="small muted">In WhatsApp Business: Settings → Business tools → Greeting message (and Away message). Paste this:</p>
    <div class="card small" style="white-space:pre-wrap">${esc(auto)}</div><button class="btn block" id="cpa">Copy message</button>`); s.el.querySelector("#cpa").onclick = () => copy(auto, "Auto-reply copied"); };
}

// ---------- full setup editor (manual onboarding + Setup tab) ----------
async function renderSetup(existing, isNew, seed, onDone) {
  const prov = existing ? { ...existing } : { ...seed };
  let services = existing ? (await api.services(existing.id)).map((s) => ({ ...s, key: s.id })) : [{ key:"n0", name:"", duration_min:60, price:0, sessions:1, mode:"venue", meet_url:"", kind:"appointment", capacity:1, lastminute_pct:0, lastminute_hours:3 }];
  let hours = existing ? (await api.hours(existing.id)).map((h) => ({ ...h, svc: h.service_id || null })) : [1,2,3,4,5].map((wd) => ({ weekday:wd, start_time:"09:00", end_time:"17:00", svc:null }));
  let handleTouched = !!existing, nk = 1;
  const gcfg = await api.payConfig();
  prov.pay_policy = payPolicy(prov); prov.deposit_pct = prov.deposit_pct || 20; prov.noshow_fee_pct = prov.noshow_fee_pct || 0;
  prov.gateway = prov.gateway || (prov.currency === "INR" ? "upi" : "stripe");
  const target = isNew ? $app : document.getElementById("panel");
  const draw = () => {
    const svcOpts = (sel) => `<option value="">All services</option>${services.filter((s) => s.name.trim()).map((s) => `<option value="${esc(s.key)}" ${sel === s.key ? "selected" : ""}>${esc(s.name)}</option>`).join("")}`;
    target.innerHTML = `<div class="${isNew ? "wrap " : ""}stack-lg" ${isNew ? 'id="onb"' : ""}>
      ${isNew ? topbar() + `<div class="stack"><h1 style="font-size:32px">Set up your booking link</h1><p class="muted">You can change everything later.</p></div>` + demoBanner() : ""}
      <section class="card stack">
        <h3>You</h3>
        <label class="f"><span>Name clients see</span><input class="input" id="dn" value="${esc(prov.display_name)}" placeholder="e.g. Maya Kapoor or Lotus Dance Studio"></label>
        <label class="f"><span>Your link</span><div class="prefix"><b>${esc(HASH ? "slot.me" : location.host)}/</b><input class="input" id="hd" value="${esc(prov.handle)}" ${DEMO ? "disabled" : ""} placeholder="maya"></div></label>
        <label class="f"><span>One-line description</span><input class="input" id="tg" value="${esc(prov.tagline || "")}" placeholder="e.g. Physiotherapy · Home visits in Dubai Marina"></label>
        <label class="f"><span>Your WhatsApp number</span><input class="input" id="wa" type="tel" value="${esc(prov.whatsapp || "")}" placeholder="+971 50 123 4567"></label>
        <div class="grid2">
          <label class="f"><span>Currency</span><select class="input" id="cur">${["AED","INR","SAR","QAR","OMR","KWD","BHD","USD","GBP","EUR","KES","NGN","ZAR","EGP"].map((c) => `<option ${c === prov.currency ? "selected" : ""}>${c}</option>`).join("")}</select></label>
          <label class="f"><span>Business type</span><select class="input" id="skin">${Object.entries(SKINS).map(([k, v]) => `<option value="${k}" ${k === prov.skin ? "selected" : ""}>${v.label}</option>`).join("")}</select></label>
        </div>
        <label class="f"><span>Address clients come to</span><input class="input" id="loc" value="${esc(prov.location || "")}" placeholder="e.g. Al Wasl Clinic, Jumeirah, Dubai"></label>
        <div class="row" style="gap:8px;align-items:flex-end"><label class="f" style="flex:1"><span>Tax</span><input class="input" id="txn" value="${esc(prov.tax_name ?? packFor(prov.country).tax[0])}" maxlength="12"></label>
          <label class="f" style="width:90px"><span>Rate %</span><input class="input" id="txr" type="number" step="0.5" min="0" max="30" value="${prov.tax_rate ?? packFor(prov.country).tax[1]}"></label></div>
        <label class="f"><span>Tax registration number (${esc(packFor(prov.country).tax[2] || "optional")})</span><input class="input" id="txi" value="${esc(prov.tax_id || "")}" placeholder="Shown on every receipt once added" maxlength="30"></label>
        <label class="row small" style="gap:8px"><input type="checkbox" id="txinc" ${prov.prices_include_tax !== false ? "checked" : ""}> My prices include tax</label>
        <label class="f"><span>Google Maps link (optional)</span><input class="input" id="maps" value="${esc(prov.maps_url || "")}" placeholder="https://maps.app.goo.gl/…"></label>
        <label class="f"><span>Google review link (sent after sessions)</span><input class="input" id="rev" value="${esc(prov.review_url || "")}" placeholder="https://g.page/r/…/review"></label>
      </section>
      <section class="card stack">
        <div class="row between"><h3>What you sell</h3><button class="btn sm ghost" id="addsvc">+ Add</button></div>
        <p class="tiny faint">Set "Sessions" above 1 to sell a package. Clients pay once; each booking uses a credit.</p>
        ${services.map((s, i) => `<div class="stack svcbox" data-i="${i}">
          <div class="row"><input class="input" data-k="name" value="${esc(s.name)}" placeholder="e.g. 1-on-1 guitar lesson">${services.length > 1 ? `<button class="x" data-del="${i}" aria-label="Remove">✕</button>` : ""}</div>
          <div class="grid3">
            <label class="f"><span>Price (${esc(prov.currency)})</span><input class="input" data-k="price" type="number" min="0" inputmode="decimal" value="${s.price}"></label>
            <label class="f"><span>Minutes</span><input class="input" data-k="duration_min" type="number" min="5" step="5" inputmode="numeric" value="${s.duration_min}"></label>
            <label class="f"><span>Sessions</span><input class="input" data-k="sessions" type="number" min="1" inputmode="numeric" value="${s.sessions}"></label>
          </div>
          <div class="grid2">
            <label class="f"><span>Type</span><select class="input" data-k="kind"><option value="appointment" ${s.kind !== "class" ? "selected" : ""}>1-on-1</option><option value="class" ${s.kind === "class" ? "selected" : ""}>Group class</option></select></label>
            ${s.kind === "class" ? `<label class="f"><span>Seats per class</span><input class="input" data-k="capacity" type="number" min="2" max="500" inputmode="numeric" value="${Math.max(2, s.capacity || 2)}"></label>` : `<label class="f"><span>Last-minute discount %</span><input class="input" data-k="lastminute_pct" type="number" min="0" max="90" step="5" inputmode="numeric" value="${s.lastminute_pct || 0}"></label>`}
          </div>
          ${s.kind !== "class" && s.lastminute_pct ? `<label class="f"><span>Apply it when unsold this many hours before</span><input class="input" data-k="lastminute_hours" type="number" min="1" max="72" inputmode="numeric" value="${s.lastminute_hours || 3}"></label>` : ""}
          <div class="grid2">
            <label class="f"><span>Where</span><select class="input" data-k="mode"><option value="venue" ${s.mode === "venue" ? "selected" : ""}>In person</option><option value="online" ${s.mode === "online" ? "selected" : ""}>Online</option><option value="home" ${s.mode === "home" ? "selected" : ""}>I go to the client</option></select></label>
            ${s.mode === "online" ? `<label class="f"><span>Video link</span><input class="input" data-k="meet_url" value="${esc(s.meet_url || "")}" placeholder="https://meet.google.com/…"></label>` : "<span></span>"}
          </div>
          <div><span class="small" style="font-weight:600">Days</span>${dayChips(s.days, i)}</div></div>`).join("")}
      </section>
      <section class="card stack">
        <h3>When you work</h3>
        <div>${[1,2,3,4,5,6,0].map((wd) => { const ws = hours.map((h, i) => ({ ...h, i })).filter((h) => h.weekday === wd);
          return `<div class="hours-row"><div style="padding-top:8px"><button class="toggle ${ws.length ? "on" : ""}" data-tog="${wd}" aria-label="Toggle ${WEEKDAYS[wd]}"></button></div>
          <div><b style="display:block;margin:8px 0 6px">${WEEKDAYS[wd]}</b>${ws.length ? ws.map((w) => `<div class="win">
            <input class="input" type="time" data-h="${w.i}" data-hk="start_time" value="${w.start_time}"> – <input class="input" type="time" data-h="${w.i}" data-hk="end_time" value="${w.end_time}">
            <button class="x" data-hdel="${w.i}" aria-label="Remove">✕</button></div>
            ${services.filter((s) => s.name.trim()).length > 1 ? `<select class="input forsvc" data-h="${w.i}" data-hk="svc">${svcOpts(w.svc)}</select>` : ""}`).join("") + `<button class="link tiny" data-hadd="${wd}">+ add another time block</button>` : `<span class="faint small">Closed</span>`}</div></div>`; }).join("")}</div>
        <div class="grid2">
          <label class="f"><span>Break between bookings (min)</span><input class="input" id="buf" type="number" min="0" max="120" step="5" value="${prov.buffer_min}"></label>
          <label class="f"><span>Self-reschedule until (hours before)</span><input class="input" id="cut" type="number" min="0" max="168" value="${prov.cutoff_hours ?? 4}"></label>
        </div>
        ${services.some(isVisit) ? `<label class="f"><span>Travel time around visits (min)</span><input class="input" id="trv" type="number" min="0" max="240" step="5" value="${prov.travel_min || 0}"></label>
        <p class="tiny faint">Kept free before and after every visit so you're never rushing across town.</p>` : ""}
        <label class="f"><span>Time zone</span><input class="input" id="tz" value="${esc(prov.timezone)}"></label>
      </section>
      <section class="card stack">
        <h3>Getting paid</h3>
        <p class="tiny faint">Asking for money upfront is the strongest protection against no-shows.</p>
        <div class="seg"><button data-pp="venue" class="${prov.pay_policy === "venue" ? "on" : ""}">At the visit</button><button data-pp="deposit" class="${prov.pay_policy === "deposit" ? "on" : ""}">Deposit</button><button data-pp="full" class="${prov.pay_policy === "full" ? "on" : ""}">Pay in full</button></div>
        ${prov.pay_policy === "deposit" ? `<div><span class="small" style="font-weight:600">Deposit</span><div class="chips" style="margin-top:6px">${[10, 20, 30, 50].map((x) => `<button class="chipb ${prov.deposit_pct === x ? "on" : ""}" data-dp="${x}">${x}%</button>`).join("")}</div></div>` : ""}
        ${prov.pay_policy !== "venue" ? `<div><span class="small" style="font-weight:600">How clients pay</span>
          <div class="gwgrid" style="margin-top:6px">${[["stripe", "💳", "Cards & Apple Pay", "Stripe"], ["razorpay", "🇮🇳", "Razorpay", "UPI · cards · India"], ["upi", "📲", "UPI direct", "Your UPI ID · India"], ["link", "🔗", "My payment link", "Telr, PayPal, any"]]
            .map(([k, i, l, d]) => `<button class="gwb ${prov.gateway === k ? "on" : ""}" data-gw="${k}"><i>${i}</i><b>${l}</b><small>${d}</small></button>`).join("")}</div></div>
          ${prov.gateway === "stripe" ? `<p class="tiny ${gcfg.stripe ? "ok" : "faint"}">${gcfg.stripe ? "✓ Stripe is switched on. Payments confirm your slots automatically." : "Stripe switches on once Slot's Stripe keys are added on the server. Until then clients see your payment link, if you add one below."}</p>` : ""}
          ${prov.gateway === "razorpay" ? `<p class="tiny ${gcfg.razorpay ? "ok" : "faint"}">${gcfg.razorpay ? "✓ Razorpay is switched on (rupee prices only)." : "Razorpay switches on once Slot's Razorpay keys are added on the server. Rupee prices only."}</p>` : ""}
          ${prov.gateway === "upi" ? `<label class="f"><span>Your UPI ID</span><input class="input" id="upi" value="${esc(prov.upi_id || "")}" placeholder="name@okhdfcbank" autocapitalize="off"></label><p class="tiny faint">Clients pay from any UPI app, then tap "I've paid". You confirm it with one tap.</p>` : ""}
          ${["link", "stripe", "razorpay"].includes(prov.gateway) && !(prov.gateway === "stripe" && gcfg.stripe) && !(prov.gateway === "razorpay" && gcfg.razorpay) ? `<label class="f"><span>Your payment link${prov.gateway === "link" ? "" : " (backup)"}</span><input class="input" id="pl" value="${esc(prov.payment_link || "")}" placeholder="https://…"></label>` : ""}
          <div><span class="small" style="font-weight:600">No-show fee</span><div class="chips" style="margin-top:6px">${[[0, "None"], [50, "50%"], [100, "100%"]].map(([x, l]) => `<button class="chipb ${prov.noshow_fee_pct === x ? "on" : ""}" data-nf="${x}">${l}</button>`).join("")}</div>
            <p class="tiny faint" style="margin-top:6px">Deposits are kept automatically on a no-show. A fee above that is requested on WhatsApp in one tap.</p></div>` : ""}
      </section>
      <button class="btn block amber" id="save">${isNew ? "Go live" : "Save changes"}</button>
      ${isNew && !DEMO ? `<button class="link small" id="out" style="display:block;margin:0 auto">Sign out</button>` : ""}
    </div>`;
    bind();
  };
  const read = () => {
    const v = (id) => (document.getElementById(id) || {}).value;
    Object.assign(prov, { display_name: v("dn").trim(), handle: DEMO ? prov.handle || "demo" : slugify(v("hd")), tagline: v("tg").trim(), whatsapp: digits(v("wa")), currency: v("cur"), skin: v("skin"),
      location: v("loc").trim(), maps_url: v("maps").trim(), review_url: v("rev").trim(),
      buffer_min: Math.max(0, Math.min(120, +v("buf") || 0)), cutoff_hours: Math.max(0, Math.min(168, +v("cut") || 0)), timezone: v("tz").trim() || prov.timezone });
    if (document.getElementById("trv")) prov.travel_min = Math.max(0, Math.min(240, +v("trv") || 0));
    if (document.getElementById("txn")) Object.assign(prov, { tax_name: v("txn").trim().slice(0, 12) || null, tax_rate: Math.max(0, Math.min(30, Number(v("txr")) || 0)), tax_id: v("txi").trim() || null, prices_include_tax: document.getElementById("txinc").checked });
    if (document.getElementById("pl")) prov.payment_link = v("pl").trim();
    if (document.getElementById("upi")) prov.upi_id = v("upi").trim();
    target.querySelectorAll(".svcbox").forEach((el) => { const s = services[+el.dataset.i];
      el.querySelectorAll("[data-k]").forEach((inp) => { const k = inp.dataset.k; s[k] = ["name","mode","meet_url","kind"].includes(k) ? inp.value : Number(inp.value); });
      if (s.kind === "class") { s.capacity = Math.max(2, s.capacity || 2); s.lastminute_pct = 0; } else s.capacity = 1; });
    target.querySelectorAll("[data-h]").forEach((inp) => { hours[+inp.dataset.h][inp.dataset.hk] = inp.dataset.hk === "svc" ? (inp.value || null) : inp.value; });
  };
  const bind = () => {
    const dn = document.getElementById("dn"), hd = document.getElementById("hd");
    dn.oninput = () => { if (!handleTouched && !DEMO) hd.value = slugify(dn.value); }; hd.oninput = () => { handleTouched = true; };
    document.getElementById("addsvc").onclick = () => { read(); services.push({ key:"n" + nk++, name:"", duration_min:60, price:0, sessions:1, mode:"venue", meet_url:"", kind:"appointment", capacity:1, lastminute_pct:0, lastminute_hours:3 }); draw(); };
    bindDayChips(target, services, () => { read(); draw(); });
    target.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => { read(); const s = services.splice(+b.dataset.del, 1)[0]; hours = hours.filter((h) => h.svc !== s.key); draw(); });
    target.querySelectorAll("select[data-k='mode'],select[data-k='kind']").forEach((sel) => sel.onchange = () => { read(); draw(); });
    target.querySelectorAll("input[data-k='lastminute_pct']").forEach((inp) => inp.onchange = () => { read(); draw(); });
    target.querySelectorAll("[data-tog]").forEach((b) => b.onclick = () => { read(); const wd = +b.dataset.tog;
      if (hours.some((h) => h.weekday === wd)) hours = hours.filter((h) => h.weekday !== wd); else hours.push({ weekday:wd, start_time:"09:00", end_time:"17:00", svc:null }); draw(); });
    target.querySelectorAll("[data-hdel]").forEach((b) => b.onclick = () => { read(); hours.splice(+b.dataset.hdel, 1); draw(); });
    target.querySelectorAll("[data-hadd]").forEach((b) => b.onclick = () => { read(); hours.push({ weekday:+b.dataset.hadd, start_time:"17:00", end_time:"20:00", svc:null }); draw(); });
    target.querySelectorAll("[data-pp]").forEach((b) => b.onclick = () => { read(); prov.pay_policy = b.dataset.pp; draw(); });
    target.querySelectorAll("[data-dp]").forEach((b) => b.onclick = () => { read(); prov.deposit_pct = +b.dataset.dp; draw(); });
    target.querySelectorAll("[data-nf]").forEach((b) => b.onclick = () => { read(); prov.noshow_fee_pct = +b.dataset.nf; draw(); });
    target.querySelectorAll("[data-gw]").forEach((b) => b.onclick = () => { read(); prov.gateway = b.dataset.gw; draw(); });
    const out = document.getElementById("out"); if (out) out.onclick = async () => { await api.signOut(); renderApp(); };
    document.getElementById("save").onclick = async (e) => {
      read();
      if (prov.display_name.length < 2) return toast("Add your name.");
      if (!DEMO && (prov.handle.length < 3 || RESERVED.has(prov.handle))) return toast("Pick a link name of at least 3 letters.");
      try { new Intl.DateTimeFormat("en", { timeZone: prov.timezone }); } catch { return toast("Time zone not recognised (e.g. Asia/Dubai)."); }
      const svcs = services.filter((s) => s.name.trim());
      if (!svcs.length) return toast("Add at least one service.");
      if (svcs.some((s) => !(s.duration_min >= 5) || s.price < 0 || !(s.sessions >= 1))) return toast("Check service minutes, price and sessions.");
      if (hours.some((h) => hhmmToMin(h.end_time) <= hhmmToMin(h.start_time))) return toast("Each time block must end after it starts.");
      if (prov.pay_policy !== "venue") {
        if (prov.gateway === "upi" && !/^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,64}$/.test(prov.upi_id || "")) return toast("Add your UPI ID, like name@okhdfcbank.");
        if (prov.gateway === "link" && !/^https:\/\//.test(prov.payment_link || "")) return toast("Add your payment link (starting with https://).");
        if (["upi", "razorpay"].includes(prov.gateway) && prov.currency !== "INR") return toast("UPI and Razorpay work with rupee (INR) prices only.");
      }
      prov.payment_mode = prov.pay_policy === "venue" ? "venue" : "link";
      if (!prov.upi_id) prov.upi_id = null;
      const btn = e.currentTarget; btn.disabled = true; btn.textContent = "Saving…";
      try {
        const { id, created_at, ...pv } = prov;
        await api.saveSetup({ provider: pv, services: svcs.map((s) => ({ id: s.id, key: s.key, name: s.name.trim(), duration_min: Math.round(s.duration_min), price: s.price, sessions: Math.round(s.sessions), mode: s.mode || "venue", meet_url: s.meet_url || "",
          kind: s.kind === "class" ? "class" : "appointment", capacity: s.kind === "class" ? Math.round(s.capacity || 2) : 1, lastminute_pct: Math.round(s.lastminute_pct || 0), lastminute_hours: Math.round(s.lastminute_hours || 3), days: svcDays(s.days) })),
          hours: hours.map(({ weekday, start_time, end_time, svc }) => ({ weekday, start_time, end_time, svc: svc && svcs.some((s) => s.key === svc) ? svc : null })) });
        toast(isNew ? "Your link is live 🎉" : "Saved");
        if (isNew) renderLive(await api.myProvider()); else onDone && onDone();
      } catch (err) { toast(errMsg(err)); btn.disabled = false; btn.textContent = isNew ? "Go live" : "Save changes"; }
    };
  };
  draw();
}

// ================= provider command center =================
async function renderDashboard(me) {
  const tz = me.timezone, skin = skinFor(me), link = refLink(me.handle, "wa"), plainLink = linkFor(me.handle);
  const st = { tab: "today", day: todayIn(tz), open: null };
  const curSym = (money(0, me.currency).replace(/[\d.,\s\u00a0]/g, "") || "$").slice(0, 3);
  const TRANSFER = me.currency === "INR" ? "UPI" : "Transfer";
  const PAY = [["cash", "💵", "Cash"], ["card", "💳", "Card"], ["transfer", "📲", TRANSFER], ["online", "🔗", "Online"]];
  const payLabel = (m) => (PAY.find((x) => x[0] === m) || [0, "✓", "Paid"]);
  let allSvcs = await api.allServices(), hours = await api.hours(me.id);
  const svcMap = () => Object.fromEntries(allSvcs.map((s) => [s.id, s]));
  const activeSvcs = () => allSvcs.filter((s) => s.active !== false).sort((a, b) => (a.sort || 0) - (b.sort || 0));
  if (!HASH && location.pathname !== "/app") history.replaceState({}, "", "/app");

  $app.innerHTML = `<div class="wrap wide" id="dash">
    ${topbar(`<span class="row" style="gap:8px"><button class="themebtn" id="theme" aria-label="Light or dark">${{ auto: "◐", dark: "☾", light: "☀" }[themeMode()]}</button><button class="btn sm ghost" id="out">${DEMO ? "Reset demo" : "Sign out"}</button></span>`)}
    ${langPicker()}
    ${DEMO ? `<div style="margin-bottom:14px">${demoBanner()}</div>` : ""}
    <div class="tabs"><button data-tab="today">${t("Today")}</button><button data-tab="upcoming">${t("Upcoming")}</button><button data-tab="clients">${esc(t(skin.clients))}</button><button data-tab="setup">${t("Setup")}</button></div>
    <div id="panel"></div>
  </div>
  <nav class="dock" aria-label="Quick actions">
    <button data-dock="today"><i>◷</i>${t("Today")}</button>
    <button data-dock="share"><i>↗</i>${t("Share")}</button>
    <button data-dock="plus" class="plus" aria-label="Add or act"><i>＋</i></button>
    <button data-dock="cash"><i>${esc(curSym.length === 1 ? curSym : "¤")}</i>${t("Cash-up")}</button>
    <button data-dock="clients"><i>☺</i>${esc(t(skin.clients))}</button>
  </nav>`;
  document.getElementById("theme").onclick = (e) => { const m = cycleTheme(); e.currentTarget.textContent = { auto: "◐", dark: "☾", light: "☀" }[m]; toast({ auto: "Theme follows your phone", dark: "Dark mode", light: "Light mode" }[m]); };
  document.getElementById("out").onclick = async () => { await api.signOut(); DEMO ? (toast("Demo reset"), renderApp()) : go("/"); };
  $app.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { st.tab = b.dataset.tab; draw(); });
  $app.querySelectorAll("[data-dock]").forEach((b) => b.onclick = () => {
    const k = b.dataset.dock;
    if (k === "today") { st.tab = "today"; st.day = todayIn(tz); draw(); scrollTo({ top: 0, behavior: "smooth" }); }
    if (k === "clients") { st.tab = "clients"; draw(); scrollTo({ top: 0, behavior: "smooth" }); }
    if (k === "share") shareSheet();
    if (k === "cash") cashUp();
    if (k === "plus") plusSheet();
  });
  // Live: any booking, move or cancel on any channel shows up here instantly.
  const LIVE_MSG = { confirmed: "New booking", held: "Slot on hold", cancelled: "Cancelled", moved: "Rescheduled", paid: "Payment received", released: "Hold expired" };
  cleanups.push(api.live(me.id, (ev) => {
    if (ev.actor === "provider" || !LIVE_MSG[ev.type]) return;
    const d = ev.data || {};
    toast(`${CH_ICON[ev.channel] || "•"} ${LIVE_MSG[ev.type]}${ev.channel && ev.type === "confirmed" ? " via " + (CHANNELS[ev.channel] || ev.channel) : ""}: ${d.client || ""}${d.starts_at ? " · " + fmtTime(d.starts_at, tz) : ""}`);
    if (document.getElementById("dash") && st.tab !== "setup") draw();
  }));

  const busyAll = async (from, to) => (await api.bookings(from, to)).filter((b) => b.status !== "cancelled");
  // Open inventory for a day, grouped into runs, using the shortest service allowed in each block.
  function openRuns(key, bookings) {
    const svcs = activeSvcs(); if (!svcs.length) return [];
    const slots = [];
    const wd = weekdayOf(key);
    const seen = new Set();
    for (const h of hours.filter((x) => x.weekday === wd)) {
      const cands = svcs.filter((s) => !h.service_id || s.id === h.service_id); if (!cands.length) continue;
      const svc = cands.reduce((a, b) => (a.duration_min <= b.duration_min ? a : b));
      computeSlots({ key, hours: [h].map((x) => ({ ...x, service_id: null })), service: svc, busy: bookings, tz, buffer: me.buffer_min })
        .forEach((s) => { if (!seen.has(+s.start)) { seen.add(+s.start); slots.push({ ...s, svc }); } });
    }
    slots.sort((a, b) => a.start - b.start);
    const runs = [];
    for (const s of slots) { const r = runs[runs.length - 1]; if (r && +s.start - +r.end <= (me.buffer_min || 0) * 60000) { r.end = s.end; r.slots.push(s); } else runs.push({ start: s.start, end: s.end, slots: [s] }); }
    return runs;
  }
  const kindOf = (b) => b.is_block ? "block" : b.status === "held" ? "held" : b.status === "confirmed" && b.payment_status === "verify" ? "verify" : b.status === "confirmed" && b.payment_status === "refund_due" ? "refund" : b.status === "cancelled" ? "cancelled" : b.status === "no_show" ? "noshow" : b.status === "completed" ? "done" : b.pass_id ? "credit" : (b.paid || !Number(b.amount)) ? "paid" : "due";
  const chip = (b) => ({ held: `On hold · ${Math.max(0, Math.ceil((+new Date(b.hold_expires_at) - Date.now()) / 60000))}m`, paid: Number(b.amount) ? "Paid" : "Confirmed", due: `${Number(b.prepaid) ? "Deposit ✓ · " : "Due "}${money(leftToPay(b), me.currency)}${Number(b.prepaid) ? " left" : ""}`, verify: `💸 Check ${money(b.deposit || b.amount, me.currency)}`, refund: "Refund due", credit: "Package credit", done: b.paid && Number(b.amount) && b.pay_method ? `${payLabel(b.pay_method)[1]} ${payLabel(b.pay_method)[2]}` : (leftToPay(b) && !b.paid ? `Done · due ${money(leftToPay(b), me.currency)}` : "Done"), cancelled: "Cancelled", noshow: "No-show", block: "Blocked" }[kindOf(b)]);

  function ticket(b, { swipe = true } = {}) {
    if (b.is_block) { const dur = Math.round((new Date(b.ends_at) - new Date(b.starts_at)) / 60000);
      return `<div class="swipe" data-id="${b.id}"><div class="tk block" data-tk="${b.id}"><div class="tk-time"><b>${esc(fmtTime(b.starts_at, tz))}</b><span>${dur}m</span></div>
        <div class="tk-body"><div class="row between"><div style="min-width:0"><b class="nm">⛔ ${esc(b.client_name || "Blocked")}</b><div class="small tk-svc">Nobody can book until ${esc(fmtTime(b.ends_at, tz))}</div></div><span class="tk-chip">Blocked</span></div>
        <div class="tk-acts" id="acts-${b.id}" ${st.open === b.id ? "" : "hidden"}><button class="btn sm ghost" data-act="unblock" data-id="${b.id}">Open this time again</button></div></div></div></div>`; }
    const s = svcMap()[b.service_id] || { name: "Service" }, k = kindOf(b), live = b.status === "confirmed";
    const dur = Math.round((new Date(b.ends_at) - new Date(b.starts_at)) / 60000);
    return `<div class="swipe ${live && swipe ? "can" : ""}" data-id="${b.id}">
      ${live && swipe ? `<div class="under"><span class="ur">✓ Done${!b.paid && Number(b.amount) ? " & paid" : ""}</span><span class="ul">No-show ✕</span></div>` : ""}
      <div class="tk ${k}" data-tk="${b.id}">
        <div class="tk-time"><b>${esc(fmtTime(b.starts_at, tz))}</b><span>${dur}m</span></div>
        <div class="tk-body">
          <div class="row between" style="align-items:flex-start;gap:8px"><div style="min-width:0"><b class="nm">${esc(b.client_name)}</b><div class="small tk-svc"><span class="ch" title="Booked via ${esc(CHANNELS[b.channel] || "Web")}">${CH_ICON[b.channel] || "🌐"}</span> ${esc(s.name)}${(b.seats || 1) > 1 ? ` · ${b.seats} seats` : ""}${isVisit(s) ? " · 🚗" : ""}</div>${b.topic ? `<div class="tiny tk-topic">📘 ${esc(b.topic)}</div>` : ""}</div><span class="tk-chip">${esc(chip(b))}</span></div>
          <div class="tk-acts" id="acts-${b.id}" ${st.open === b.id ? "" : "hidden"}>${actionsFor(b, s)}</div>
        </div>
      </div></div>`;
  }
  function sessionCard(k, bs) {
    const s = svcMap()[bs[0].service_id], live = bs.filter((b) => b.status !== "cancelled");
    const taken = live.reduce((a, b) => a + (b.seats || 1), 0), cap = s.capacity, collected = live.filter((b) => b.paid).reduce((a, b) => a + Number(b.amount), 0);
    const id = "sess-" + k.replace(/[^\w]/g, "");
    return `<div class="tk class-sess ${live.every((b) => b.status === "completed") && live.length ? "done" : ""}" data-sess="${id}">
      <div class="tk-time"><b>${esc(fmtTime(bs[0].starts_at, tz))}</b><span>${s.duration_min}m</span></div>
      <div class="tk-body">
        <div class="row between" style="align-items:flex-start;gap:8px"><div style="min-width:0"><b class="nm">${esc(s.name)}</b><div class="small tk-svc">👥 ${taken} of ${cap} booked${collected ? ` · ${money(collected, me.currency)} in` : ""}</div></div><span class="tk-chip">${cap - taken > 0 ? `${cap - taken} left` : "Full"}</span></div>
        <div class="seatbar"><i style="width:${Math.min(100, Math.round(taken / cap * 100))}%"></i></div>
        <div class="tk-acts col" id="acts-${id}" ${st.open === id ? "" : "hidden"}>
          ${bs.map((b) => `<div class="att ${kindOf(b)}"><div class="row between"><span><span class="ch">${CH_ICON[b.channel] || "🌐"}</span> <b>${esc(b.client_name)}</b>${(b.seats || 1) > 1 ? ` ×${b.seats}` : ""}</span><span class="tk-chip">${esc(chip(b))}</span></div>
            <div class="row wrapflex" style="gap:6px;margin-top:6px">${attActions(b, s)}</div></div>`).join("")}
        </div>
      </div></div>`;
  }
  function attActions(b, s) {
    if (b.status === "confirmed") return `<button class="btn xs" data-act="done" data-id="${b.id}">✓ Here</button>
      ${!b.paid && Number(b.amount) ? `<button class="btn xs ghost" data-act="paid" data-id="${b.id}">Paid</button>` : ""}
      <button class="btn xs ghost" data-act="noshow" data-id="${b.id}">No-show</button>
      <a class="btn xs wa" target="_blank" rel="noopener" href="${waLink(b.client_phone, `Hi ${firstName(b.client_name)}, see you at ${s.name}, ${fmtTime(b.starts_at, tz)}. Your Slot Pass: ${passLink(b.id)}`)}">Pass</a>
      <button class="btn xs ghost danger" data-act="cancel" data-id="${b.id}">Cancel</button>`;
    return actionsFor(b, s).replace(/btn sm/g, "btn xs");
  }
  // Before and on the way to a session: the polite messages a good teacher or visiting pro sends, one tap each.
  function visitStrip(b, s) {
    const first = firstName(b.client_name), when = new Date(b.starts_at), mins = (+when - Date.now()) / 60000, visit = isVisit(s);
    if (mins < -30 || (s.capacity || 1) > 1) return "";
    const day = dayKey(partsInTz(when, tz)), tomorrow = addDays(todayIn(tz), 1), at = fmtTime(when, tz);
    const topic = b.topic ? ` We'll work on: ${b.topic}.` : "";
    const msgs = [];
    if (day >= tomorrow) msgs.push(["🗓", day === tomorrow ? "See you tomorrow" : "Confirm", `Hi ${first}, just confirming ${day === tomorrow ? "tomorrow" : fmtDate(when, tz, { weekday:"long", day:"numeric", month:"short" })} at ${at} — ${s.name}${visit ? " at your place" : ""}.${topic} See you then 🙂`]);
    if (mins > 0 && mins < 18 * 60) msgs.push(["⏰", "In 1 hour", visit ? `Hi ${first}, I'll be with you in about an hour, at ${at}. Please make sure someone is home 🙏${topic}` : `Hi ${first}, a gentle reminder: we start in about an hour, at ${at}.${topic} See you soon!`]);
    if (visit && mins < 3 * 60) { [10, 20, 30].forEach((eta) => msgs.push(["🚗", `On my way · ${eta}m`, `Hi ${first}, I'm on my way 🚗 — about ${eta} minutes.`])); msgs.push(["👋", "I've arrived", `Hi ${first}, I've arrived 👋`]); }
    const addr = b.address || "", pin = (addr.match(/https:\/\/maps\.google\.com\/\?q=\S+/) || [])[0], text = addr.replace(/\s*https:\/\/maps\.google\.com\/\?q=\S+/, "").trim();
    const maps = pin || (text ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}` : "");
    return `<div class="visit-strip">
      ${visit ? `<div class="vs-addr">${addr ? `<span>📍 ${esc(text || "Pinned location")}</span><a class="btn sm" target="_blank" rel="noopener" href="${esc(maps)}">Navigate</a>`
        : `<span class="rose-t">📍 No address yet</span><a class="btn sm ghost" target="_blank" rel="noopener" href="${waLink(b.client_phone, `Hi ${first}, could you share the address for ${fmtDate(when, tz, { weekday:"short", day:"numeric", month:"short" })} at ${at}? You can add it on your pass: ${passLink(b.id)} 🙏`)}">Ask for it</a>`}</div>` : ""}
      ${msgs.length ? `<div class="vs-msgs">${msgs.map(([i, l, m]) => `<a class="vs-msg" target="_blank" rel="noopener" href="${waLink(b.client_phone, m)}"><i>${i}</i>${esc(l)}</a>`).join("")}</div>` : ""}
    </div>`;
  }
  function actionsFor(b, s) {
    const pl = passLink(b.id);
    if (b.status === "held") return `<button class="btn sm" data-act="confirm" data-id="${b.id}">Confirm now</button><button class="btn sm ghost danger" data-act="release" data-id="${b.id}">Release</button>`;
    const remind = `Hi ${firstName(b.client_name)}, a reminder of your ${s.name} with ${me.display_name} on ${fmtDate(b.starts_at, tz, { weekday:"long", day:"numeric", month:"short" })} at ${fmtTime(b.starts_at, tz)}. Your Slot Pass: ${pl}`;
    const thanks = `Thank you for coming today, ${firstName(b.client_name)}! 🙏${me.review_url ? ` If you have 30 seconds, a quick review means a lot: ${me.review_url}` : ""} Book your next ${skin.session.toLowerCase()} anytime: ${link}`;
    if (b.status === "confirmed") return `${visitStrip(b, s)}
      ${b.payment_status === "verify" ? `<button class="btn sm amber" data-act="pv_ok" data-id="${b.id}">✓ ${money(b.deposit || b.amount, me.currency)} received</button><button class="btn sm ghost" data-act="pv_no" data-id="${b.id}">Not received</button>` : ""}
      ${b.payment_status === "refund_due" ? `<a class="btn sm ghost" target="_blank" rel="noopener" href="${waLink(b.client_phone, `Hi ${firstName(b.client_name)}, your payment of ${money(b.prepaid, me.currency)} reached us just after that time was taken — sorry! I'll refund you today, or we can pick another time. 🙏`)}">Message about refund</a>` : ""}
      <button class="btn sm" data-act="done" data-id="${b.id}">✓ Complete</button>
      ${!b.paid && leftToPay(b) ? `<button class="btn sm ghost" data-act="paid" data-id="${b.id}">Mark paid</button>` : ""}
      <a class="btn sm wa" target="_blank" rel="noopener" href="${waLink(b.client_phone, remind)}">Send pass</a>
      <button class="btn sm ghost" data-act="move" data-id="${b.id}">Reschedule</button>
      <button class="btn sm ghost" data-act="topic" data-id="${b.id}">📘 ${b.topic ? "Edit topic" : "Add topic"}</button>
      <button class="btn sm ghost" data-act="noshow" data-id="${b.id}">No-show</button>
      <button class="btn sm ghost danger" data-act="cancel" data-id="${b.id}">Cancel</button>`;
    if (b.status === "completed") return `<a class="btn sm wa" target="_blank" rel="noopener" href="${waLink(b.client_phone, thanks)}">Thank & ask for review</a>`;
    return `<a class="btn sm ghost" target="_blank" rel="noopener" href="${waLink(b.client_phone, `Hi ${firstName(b.client_name)}! `)}">WhatsApp</a>`;
  }

  const recentTopics = (list) => [...new Set(list.filter((x) => x.topic).sort((a, z) => z.starts_at.localeCompare(a.starts_at)).map((x) => x.topic))].slice(0, 6);
  async function act(id, kind, el) {
    const list = await api.bookings(new Date(Date.now() - 400 * 86400000), new Date(Date.now() + 120 * 86400000));
    const b = list.find((x) => x.id === id); if (!b) return;
    try {
      if (kind === "done") return completeFlow(b);
      if (kind === "paid") return payHow(b, false);
      if (kind === "noshow") return noShowFlow(b);
      if (kind === "pv_ok") { const dep = Number(b.deposit) || Number(b.amount); await api.updateBooking(id, { payment_status: "paid", prepaid: dep, paid: dep >= Number(b.amount) }); toast(`${money(dep, me.currency)} confirmed ✓`); }
      if (kind === "pv_no") { await api.updateBooking(id, { payment_status: "pending" });
        const t = sheet(`<h3>Payment not found</h3><p class="small muted">The slot stays booked. Ask ${esc(firstName(b.client_name))} to check — or cancel it if they don't reply.</p>
          <a class="btn block wa" target="_blank" rel="noopener" href="${waLink(b.client_phone, `Hi ${firstName(b.client_name)}, I couldn't find your ${money(b.deposit || b.amount, me.currency)} payment for ${fmtDate(b.starts_at, tz, { weekday:"short", day:"numeric", month:"short" })} at ${fmtTime(b.starts_at, tz)}. Could you check? You can pay here: ${passLink(b.id)} 🙏`)}">Ask on WhatsApp</a>`);
        t.el.querySelector("a").addEventListener("click", () => setTimeout(t.close, 300)); }
      if (kind === "topic") {
        const m = sheet(`<h3>Topic for ${esc(firstName(b.client_name))}'s ${esc(skin.session.toLowerCase())}</h3>
          <p class="small muted">${esc(fmtDate(b.starts_at, tz, { weekday:"long", day:"numeric", month:"short" }))} at ${esc(fmtTime(b.starts_at, tz))}. They see it on their pass and in your reminders, so they come prepared.</p>
          <input class="input" id="tp" maxlength="200" value="${esc(b.topic || "")}" placeholder="e.g. Fractions · Chapter 4 reading · Past paper 2023">
          <div class="chips">${recentTopics(list).map((x) => `<button class="chipb" data-tp="${esc(x)}">${esc(x)}</button>`).join("")}</div>
          <button class="btn block" id="tpsave">Save topic</button>`);
        m.el.querySelectorAll("[data-tp]").forEach((c) => c.onclick = () => { m.el.querySelector("#tp").value = c.dataset.tp; });
        m.el.querySelector("#tpsave").onclick = async () => { const v = m.el.querySelector("#tp").value.trim().slice(0, 200);
          try { await api.updateBooking(id, { topic: v || null }); m.close(); toast(v ? "Topic saved 📘" : "Topic removed"); draw(); } catch (e) { toast(errMsg(e)); } };
        return;
      }
      if (kind === "unblock") { await api.updateBooking(id, { status: "cancelled" }); toast("Time is open again"); }
      if (kind === "confirm") { await api.updateBooking(id, { status: "confirmed", hold_expires_at: null }); toast("Confirmed"); }
      if (kind === "release") { await api.updateBooking(id, { status: "released" }); toast("Released"); }
      if (kind === "cancel") {
        if (el && !el.dataset.armed) { el.dataset.armed = "1"; el.textContent = "Tap again to cancel"; return; }
        await api.updateBooking(id, { status: "cancelled" }); toast("Cancelled — slot is open again"); await backfill(b);
      }
      if (kind === "move") {
        const svc = svcMap()[b.service_id];
        const busy = await busyAll(new Date(), new Date(Date.now() + 22 * 86400000));
        const t = await pickSlot({ p: me, service: svc, hours, busy, excludeRange: [b.starts_at, b.ends_at], title: `Move ${firstName(b.client_name)}'s ${skin.session.toLowerCase()}` });
        if (!t) return;
        const end = new Date(+t + svc.duration_min * 60000);
        await api.updateBooking(id, { starts_at: t.toISOString(), ends_at: end.toISOString() });
        const s = sheet(`<h3>Moved to ${esc(fmtDate(t, tz, { weekday:"short", day:"numeric", month:"short" }))}, ${esc(fmtTime(t, tz))}</h3>
          <p class="small muted">Let ${esc(firstName(b.client_name))} know — their pass already shows the new time.</p>
          <a class="btn block wa" target="_blank" rel="noopener" href="${waLink(b.client_phone, `Hi ${firstName(b.client_name)}, your ${svc.name} is now on ${fmtDate(t, tz)} at ${fmtTime(t, tz)}. Updated pass: ${passLink(b.id)}`)}">Tell them on WhatsApp</a>`);
        s.el.querySelector("a").addEventListener("click", () => setTimeout(s.close, 300));
      }
    } catch (e) { toast(errMsg(e)); }
    draw();
  }

  // Waitlist backfill: offer a freed slot to the first 5 people waiting that day.
  async function backfill(b) {
    const key = dayKey(partsInTz(new Date(b.starts_at), tz));
    if (+new Date(b.starts_at) < Date.now()) return;
    const wl = (await api.waitlist(key, key)).slice(0, 5);
    // Score past clients: same weekday and similar hour as the freed slot, recent visits, few no-shows.
    const past = await api.bookings(new Date(Date.now() - 120 * 86400000), new Date(Date.now() + 60 * 86400000));
    const slotMin = minsOfDay(b.starts_at, tz), slotWd = weekdayOf(key), taken = new Set(past.filter((x) => x.status === "confirmed" && dayKey(partsInTz(new Date(x.starts_at), tz)) === key).map((x) => x.client_phone));
    const waiting = new Set(wl.map((w) => w.client_phone)), score = {};
    past.filter((x) => digits(x.client_phone).length >= 8 && x.client_phone !== b.client_phone && !taken.has(x.client_phone) && !waiting.has(x.client_phone) && new Date(x.starts_at) < new Date()).forEach((x) => {
      const c = score[x.client_phone] = score[x.client_phone] || { name: x.client_name, phone: x.client_phone, pts: 0, why: new Set() };
      if (x.status === "no_show") { c.pts -= 3; return; } if (x.status !== "completed") return;
      if (weekdayOf(dayKey(partsInTz(new Date(x.starts_at), tz))) === slotWd) { c.pts += 3; c.why.add(`usually ${WEEKDAYS[slotWd]}s`); }
      if (Math.abs(minsOfDay(x.starts_at, tz) - slotMin) <= 90) { c.pts += 2; c.why.add("same time of day"); }
      if (x.service_id === b.service_id) { c.pts += 1; c.why.add("same service"); }
      if (Date.now() - +new Date(x.starts_at) < 30 * 86400000) c.pts += 1;
    });
    const matches = Object.values(score).filter((c) => c.pts > 2).sort((a, z) => z.pts - a.pts).slice(0, 5);
    const when = `${fmtDate(b.starts_at, tz, { weekday:"long", day:"numeric", month:"short" })} at ${fmtTime(b.starts_at, tz)}`;
    const msg = (w) => `Hi ${firstName(w.client_name)}! A slot just opened with ${me.display_name}: ${when}. First to book gets it 👉 ${link}`;
    sheet(`<h3>Slot freed: ${esc(fmtTime(b.starts_at, tz))}</h3>
      ${wl.length ? `<p class="small muted">${wl.length} ${wl.length === 1 ? "person is" : "people are"} waiting for this day. Tap to offer it — first to book wins.</p>
        ${wl.map((w) => `<a class="btn block wa" target="_blank" rel="noopener" href="${waLink(w.client_phone, msg(w))}">Offer to ${esc(w.client_name)}</a>`).join("")}`
      : `<p class="small muted">No one is on the waitlist for this day.</p>`}
      ${matches.length ? `<h3 style="margin-top:6px">Best matches</h3><p class="tiny faint">Past ${esc(skin.clients.toLowerCase())} most likely to take this slot.</p>
        ${matches.map((c) => `<a class="btn block ghost match" target="_blank" rel="noopener" href="${waLink(c.phone, msg({ client_name: c.name }))}"><span><b>${esc(c.name)}</b><small>${esc([...c.why].join(" · "))}</small></span><span class="pill">${Math.min(99, 40 + c.pts * 8)}%</span></a>`).join("")}` : ""}
      <a class="btn block ghost" target="_blank" rel="noopener" href="${waShare(`⚡ Just opened: ${when} with ${me.display_name}. Grab it 👉 ${link}`)}">Share to WhatsApp</a>`);
  }

  // Swipe right = complete; swipe left = show actions. Tap = toggle actions.
  function bindSwipes(panel) {
    panel.querySelectorAll(".swipe").forEach((w) => {
      const card = w.querySelector(".tk"), id = w.dataset.id;
      let x0 = null, y0 = 0, dx = 0, moved = false;
      card.addEventListener("click", (e) => { if (moved || e.target.closest("button,a")) return; st.open = st.open === id ? null : id;
        panel.querySelectorAll(".tk-acts").forEach((a) => a.hidden = a.id !== "acts-" + st.open); });
      if (!w.classList.contains("can")) return;
      card.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; moved = false; card.style.transition = "none"; }, { passive: true });
      card.addEventListener("touchmove", (e) => { if (x0 == null) return; const ddx = e.touches[0].clientX - x0, ddy = e.touches[0].clientY - y0;
        if (!moved && Math.abs(ddy) > Math.abs(ddx)) { x0 = null; return; } moved = Math.abs(ddx) > 6; dx = Math.max(-140, Math.min(140, ddx));
        card.style.transform = `translateX(${dx}px)`; w.classList.toggle("r", dx > 30); w.classList.toggle("l", dx < -30); }, { passive: true });
      card.addEventListener("touchend", () => { card.style.transition = ""; card.style.transform = ""; w.classList.remove("r", "l");
        if (x0 == null) return; x0 = null;
        if (dx > 90) act(id, "done");
        else if (dx < -90) act(id, "noshow");
        setTimeout(() => { moved = false; }, 50); });
    });
    panel.querySelectorAll("[data-sess]").forEach((c) => c.addEventListener("click", (e) => { if (e.target.closest("button,a")) return; const id = c.dataset.sess; st.open = st.open === id ? null : id;
      panel.querySelectorAll(".tk-acts").forEach((a) => a.hidden = a.id !== "acts-" + st.open); }));
    panel.querySelectorAll("[data-act]").forEach((b) => b.onclick = (e) => { e.stopPropagation(); act(b.dataset.id, b.dataset.act, b); });
  }

  async function walkIn(prefill) {
    const svcs = activeSvcs(); if (!svcs.length) return toast("Add a service in Setup first.");
    const today = todayIn(tz), now = new Date();
    const nowMins = Math.ceil(minsOfDay(now, tz) / 5) * 5;
    const s = sheet(`<h3>${prefill && prefill.name ? `Book ${esc(firstName(prefill.name))} again` : "Quick add"}</h3>
      <label class="f"><span>${esc(skin.client)} name</span><input class="input" id="wn" autocomplete="off" placeholder="Name" value="${esc(prefill && prefill.name || "")}"></label>
      <label class="f"><span>WhatsApp number (optional)</span><input class="input" id="wp" type="tel" inputmode="tel" placeholder="+971…" value="${esc(prefill && prefill.phone ? "+" + prefill.phone : "")}"></label>
      <label class="f"><span>Service</span><select class="input" id="ws">${svcs.map((x) => `<option value="${x.id}" ${prefill && prefill.svc && prefill.svc.id === x.id ? "selected" : ""}>${esc(x.name)} · ${x.duration_min}m · ${x.price ? money(x.price, me.currency) : "Free"}</option>`).join("")}</select></label>
      <div class="grid2"><label class="f"><span>Day</span><input class="input" id="wd" type="date" value="${prefill ? prefill.key : today}"></label>
        <label class="f"><span>Start</span><input class="input" id="wt" type="time" value="${prefill ? minToHHMM(prefill.mins) : minToHHMM(Math.min(nowMins, 1435))}"></label></div>
      <label class="row small" style="gap:8px"><input type="checkbox" id="wpaid" ${prefill && prefill.name ? "" : "checked"}> Paid already (cash on the spot)</label>
      <button class="btn block amber" id="wsave">Add to agenda</button>`);
    if (!(prefill && prefill.name)) s.el.querySelector("#wn").focus();
    s.el.querySelector("#wsave").onclick = async (e) => {
      const name = s.el.querySelector("#wn").value.trim(), phone = digits(s.el.querySelector("#wp").value), svc = svcs.find((x) => x.id === s.el.querySelector("#ws").value);
      const key = s.el.querySelector("#wd").value, mins = hhmmToMin(s.el.querySelector("#wt").value);
      if (name.length < 2) return toast("Add a name.");
      const start = keyToUtc(key, mins, tz), end = new Date(+start + svc.duration_min * 60000);
      e.currentTarget.disabled = true;
      try {
        const amount = svc.sessions > 1 ? Math.round(svc.price / svc.sessions) : svc.price;
        const b = await api.addBooking({ service_id: svc.id, channel: "walkin", client_name: name, client_phone: phone, starts_at: start.toISOString(), ends_at: end.toISOString(), amount, paid: s.el.querySelector("#wpaid").checked, pay_method: s.el.querySelector("#wpaid").checked && amount ? "cash" : null });
        s.close(); st.day = key; st.tab = "today"; await draw();
        if (phone.length >= 8) {
          const t = sheet(`<h3>Added ${esc(firstName(name))} ✓</h3><p class="small muted">Send their Slot Pass so your records and theirs stay in sync.</p>
            <a class="btn block wa" target="_blank" rel="noopener" href="${waLink(phone, `Hi ${firstName(name)}, here's your Slot Pass for ${svc.name} with ${me.display_name}, ${fmtDate(start, tz)} at ${fmtTime(start, tz)}: ${passLink(b.id)}`)}">Send Slot Pass on WhatsApp</a>`);
          t.el.querySelector("a").addEventListener("click", () => setTimeout(t.close, 300));
        } else toast(`Added ${firstName(name)} ✓`);
      } catch (err) { toast(errMsg(err)); e.currentTarget.disabled = false; }
    };
  }

  // ---------- one-thumb flows ----------
  function undoToast(msg, undo) {
    const t = document.getElementById("toast");
    t.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button class="undo">Undo</button>` : ""}`; t.classList.add("show", "act");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show", "act"), 5000);
    const u = t.querySelector(".undo"); if (u) u.onclick = async () => { t.classList.remove("show", "act"); await undo(); draw(); };
  }
  const snapshot = (b) => ({ status: b.status, paid: !!b.paid, pay_method: b.pay_method || null });

  // Ask how they paid with four big buttons. complete=true also marks the visit done.
  // A receipt, not a demand: what was done, what it costs, and the easiest ways to pay.
  function receiptText(b) {
    const sv = svcMap()[b.service_id] || { name: skin.session }, due = leftToPay(b), first = firstName(b.client_name);
    const ways = [me.upi_id ? `UPI: ${me.upi_id}` : "", me.payment_link ? `Pay online: ${me.payment_link}` : ""].filter(Boolean);
    return `Hi ${first}, thank you for today 🙏\n\n🧾 *${sv.name}* · ${fmtDate(b.starts_at, tz, { weekday:"short", day:"numeric", month:"short" })}${b.topic ? `\n📘 ${b.topic}` : ""}\nAmount: *${money(due, me.currency)}*\n\n${ways.length ? ways.join("\n") + "\n" : ""}Receipt & details: ${passLink(b.id)}\n\n— ${me.display_name}`;
  }
  function payHow(b, complete) {
    const s = sheet(`<h3>${complete ? `${esc(firstName(b.client_name))} is done ✓` : `Mark ${esc(firstName(b.client_name))} as paid`}</h3>
      <p class="small muted">${money(leftToPay(b), me.currency)}${Number(b.prepaid) ? ` left (deposit ${money(b.prepaid, me.currency)} already in)` : ""} — how did they pay?</p>
      <div class="paygrid">${PAY.map(([k, i, l]) => `<button class="payb" data-pm="${k}"><i>${i}</i>${esc(l)}</button>`).join("")}</div>
      ${complete && digits(b.client_phone).length >= 8 ? `<a class="btn block wa" id="rcpt" target="_blank" rel="noopener" href="${waLink(b.client_phone, receiptText(b))}">🧾 Not paid yet — send a receipt</a>
        <p class="tiny faint" style="text-align:center;margin-top:-4px">A polite receipt with a pay link. No awkward asking.</p>` : ""}
      ${complete ? `<button class="btn block ghost" data-pm="later">Not paid yet — remind me later</button>` : ""}`);
    const rc = s.el.querySelector("#rcpt"); if (rc) rc.addEventListener("click", async () => { const before = snapshot(b);
      try { await api.updateBooking(b.id, { status: "completed" }); } catch (e) { return toast(errMsg(e)); }
      setTimeout(s.close, 300); await draw(); undoToast(`Receipt sent · ${money(leftToPay(b), me.currency)} due`, () => api.updateBooking(b.id, before)); });
    s.el.querySelectorAll("[data-pm]").forEach((x) => x.onclick = async () => {
      const m = x.dataset.pm, before = snapshot(b);
      const patch = m === "later" ? { status: "completed" } : { ...(complete ? { status: "completed" } : {}), paid: true, pay_method: m };
      try { await api.updateBooking(b.id, patch); } catch (e) { return toast(errMsg(e)); }
      s.close(); await draw();
      undoToast(m === "later" ? `Done · ${money(leftToPay(b), me.currency)} still due` : `${payLabel(m)[2]} ${money(leftToPay(b), me.currency)} ✓`, () => api.updateBooking(b.id, before));
    });
  }
  async function completeFlow(b) {
    if (!b.paid && leftToPay(b) && !b.pass_id) return payHow(b, true);
    const before = snapshot(b);
    try { await api.updateBooking(b.id, { status: "completed", paid: true }); } catch (e) { return toast(errMsg(e)); }
    await draw(); undoToast(`${firstName(b.client_name)} done ✓`, () => api.updateBooking(b.id, before));
  }
  async function noShowFlow(b) {
    const before = snapshot(b);
    try { await api.updateBooking(b.id, { status: "no_show" }); } catch (e) { return toast(errMsg(e)); }
    await draw(); undoToast(`${firstName(b.client_name)} marked no-show${Number(b.prepaid) ? ` · ${money(b.prepaid, me.currency)} deposit kept` : ""}`, () => api.updateBooking(b.id, before));
    if (+new Date(b.ends_at) > Date.now()) return backfill(b);
    const fee = Math.round(Number(b.amount) * (me.noshow_fee_pct || 0)) / 100 - (Number(b.prepaid) || 0);
    if (fee > 0 && digits(b.client_phone).length >= 8) { const t = sheet(`<h3>No-show fee</h3><p class="small muted">Your policy: ${me.noshow_fee_pct}% for missed visits${Number(b.prepaid) ? ", minus the deposit you kept" : ""}.</p>
        <a class="btn block wa" target="_blank" rel="noopener" href="${waLink(b.client_phone, `Hi ${firstName(b.client_name)}, we missed you today at ${fmtTime(b.starts_at, tz)}. As per our booking policy a missed-visit fee of ${money(fee, me.currency)} applies.${me.payment_link ? ` You can pay here: ${me.payment_link}` : ""} Hope to see you soon 🙏`)}">Request ${money(fee, me.currency)} on WhatsApp</a>
        <button class="btn block ghost" id="waive">Waive it this time</button>`);
      t.el.querySelector("a").addEventListener("click", () => setTimeout(t.close, 300)); t.el.querySelector("#waive").onclick = t.close; }
  }


  // Slot only earns when the business does: Slot Pay, other gateways, growth it brings, Club sales. Cash and card at the desk are always free.
  // How fast and how often people book, by where they came from (last 30 days).
  async function speedSheet() {
    const ev = await api.funnel().catch(() => []), by = {};
    ev.forEach((e) => { const ch = /whatsapp/.test(e.channel) ? "whatsapp" : "web"; const c = by[ch] = by[ch] || { view: new Set(), book: [] };
      if (e.event === "view") c.view.add(e.session); if (e.event === "book") c.book.push(e.ms); });
    const med = (a) => { const x = a.filter((n) => n != null).sort((p, q) => p - q); return x.length ? x[Math.floor(x.length / 2)] : null; };
    const dur = (ms) => ms == null ? "—" : ms < 60000 ? Math.round(ms / 1000) + "s" : Math.floor(ms / 60000) + "m " + Math.round(ms % 60000 / 1000) + "s";
    const card = (k, label) => { const c = by[k] || { view: new Set(), book: [] }, v = c.view.size, b = c.book.length;
      return `<div><span class="k">${label}</span><b>${b}</b><small>bookings from ${v} visit${v === 1 ? "" : "s"}${v ? ` · ${Math.round(b / v * 100)}%` : ""}</small><small>Typical time to book: <b style="font-size:14px">${dur(med(c.book))}</b></small></div>`; };
    sheet(`<h3>⏱ Booking speed</h3><p class="small muted">Last 30 days. “From WhatsApp” means they tapped a link in your WhatsApp chat and booked on your page.</p>
      <div class="funnel">${card("web", "Booking page")}${card("whatsapp", "From WhatsApp")}</div>
      <p class="tiny faint">Measured from opening the page to a confirmed booking. Faster and higher is better — the numbers decide, not opinions.</p>`);
  }

  async function feesSheet() {
    const pr = await api.pricing().catch(() => null) || { slot_pay_bps: 100, byo_bps: 75, growth_pct: 5, club_bps: 200, live: false };
    const now = new Date(), start = keyToUtc(todayIn(tz).slice(0, 8) + "01", 0, tz);
    const list = (await api.bookings(start, now)).filter((b) => !b.is_block && b.status !== "cancelled");
    const paidVal = (b) => b.paid ? Number(b.amount) || 0 : Number(b.prepaid) || 0;
    const slotPay = list.filter((b) => b.pay_method === "online").reduce((a, b) => a + paidVal(b), 0);
    const byo = list.filter((b) => ["upi", "link", "transfer"].includes(b.pay_method)).reduce((a, b) => a + paidVal(b), 0);
    const desk = list.filter((b) => ["cash", "card"].includes(b.pay_method)).reduce((a, b) => a + paidVal(b), 0);
    const msgs = (await api.crmMessages().catch(() => [])).filter((m) => ["rebook", "winback", "campaign", "birthday"].includes(m.kind));
    const grown = list.filter((b) => { const bt = +new Date(b.created_at || b.starts_at); return msgs.some((m) => m.client_phone === b.client_phone && bt > +new Date(m.sent_at) && bt < +new Date(m.sent_at) + 7 * MS_D); });
    const growthVal = grown.reduce((a, b) => a + (Number(b.amount) || 0), 0);
    const L = await api.clubLedger().catch(() => []);
    const clubVal = L.filter((l) => l.unit === "cash" && l.kind === "topup" && +new Date(l.created_at) >= +start).reduce((a, l) => a + Number(l.delta), 0);
    const rows = [["💳", "Slot Pay", `${pr.slot_pay_bps / 100}% · taken automatically`, slotPay, slotPay * pr.slot_pay_bps / 1e4],
      ["🔗", "Other gateways (UPI, payment links)", `${pr.byo_bps / 100}% · billed monthly`, byo, byo * pr.byo_bps / 1e4],
      ["🤖", "Bookings Slot brought back", `${pr.growth_pct}% · ${grown.length} booking${grown.length === 1 ? "" : "s"}`, growthVal, growthVal * pr.growth_pct / 100],
      ["✦", "Club wallets & plans", `${pr.club_bps / 100}%`, clubVal, clubVal * pr.club_bps / 1e4],
      ["💵", "Cash & card at your desk", "Always free", desk, 0]];
    const total = rows.reduce((a, r) => a + r[4], 0), r2 = (n) => Math.round(n * 100) / 100;
    sheet(`<div class="fee-hero"><span class="tiny kick">${esc(fmtDate(now, tz, { month: "long", year: "numeric" }))}</span>
        <b>${money(r2(total), me.currency)}</b><small>${pr.live ? "Slot's fees so far this month" : `What Slot would earn this month — <b>nothing is charged</b> in early access${pr.free_until ? ` until ${esc(fmtDate(pr.free_until + "T12:00:00Z", tz, { day: "numeric", month: "short", year: "numeric" }))}` : ""}`}</small></div>
      <div class="fee-rows">${rows.map(([i, n, how, vol, fee]) => `<div class="fee-r"><i>${i}</i><span><b>${esc(n)}</b><small>${esc(how)} · on ${money(r2(vol), me.currency)}</small></span><em>${fee ? money(r2(fee), me.currency) : "Free"}</em></div>`).join("")}</div>
      <p class="small muted">Slot is free to use. We only earn when you get paid through Slot or when Slot brings you a booking. WhatsApp messages are billed by Meta at cost.</p>`);
  }
  // The big + button: everything you do with one thumb.
  function plusSheet() {
    const s = sheet(`<h3>${t("What do you need?")}</h3>
      <div class="plusgrid">
        <button data-p="walk"><i>🚶</i><b>Add ${esc(skin.client.toLowerCase())}</b><small>Walk-in or phone booking</small></button>
        <button data-p="block"><i>⛔</i><b>${t("Block time")}</b><small>Lunch, break, personal</small></button>
        <button data-p="fill" class="hot"><i>⚡</i><b>${t("Fill empty slots")}</b><small>Send today's gaps out</small></button>
        <button data-p="remind"><i>🔔</i><b>${t("Send reminders")}</b><small>Next 24 hours</small></button>
        <button data-p="cash"><i>💵</i><b>${t("Cash-up")}</b><small>Today's money</small></button>
        <button data-p="share"><i>↗</i><b>${t("Share")}</b><small>Every channel</small></button>
        <button data-p="wa" class="wa-tile"><i>🤖</i><b>WhatsApp assistant</b><small>Answers & books 24/7</small></button>
        <button data-p="theme"><i>◐</i><b>Look</b><small>Light · dark · language</small></button>
        <button data-p="fees"><i>％</i><b>Slot fees</b><small>We earn when you do</small></button>
        <button data-p="speed"><i>⏱</i><b>Booking speed</b><small>Web page vs WhatsApp</small></button>
      </div>`);
    s.el.querySelectorAll("[data-p]").forEach((x) => x.onclick = () => { s.close(); ({ walk: () => walkIn(), block: blockTime, fill: boost, remind: reminders, cash: cashUp, share: shareSheet, wa: waChat, fees: feesSheet, speed: speedSheet,
      theme: () => { const m = cycleTheme(); toast({ auto: "Theme follows your phone", dark: "Dark mode", light: "Light mode" }[m]); } })[x.dataset.p](); });
  }

  function blockTime() {
    const svc = activeSvcs().find((x) => (x.capacity || 1) === 1) || activeSvcs()[0]; if (!svc) return toast("Add a service in Setup first.");
    const nowMins = Math.ceil(minsOfDay(new Date(), tz) / 15) * 15;
    const st2 = { why: "Lunch", mins: 60 };
    const s = sheet(`<h3>Block time</h3><p class="small muted">Nobody can book over it, on any channel.</p>
      <div class="chips" id="why">${["Lunch", "Break", "Prayer", "Personal", "Training"].map((w) => `<button class="chipb ${w === st2.why ? "on" : ""}" data-w="${w}">${w}</button>`).join("")}</div>
      <div class="grid2"><label class="f"><span>Day</span><input class="input" id="bd" type="date" value="${st.day}"></label>
        <label class="f"><span>From</span><input class="input" id="bt" type="time" value="${minToHHMM(Math.min(nowMins, 1380))}"></label></div>
      <div class="chips" id="len">${[[15, "15m"], [30, "30m"], [60, "1h"], [120, "2h"], [240, "4h"]].map(([m, l]) => `<button class="chipb ${m === st2.mins ? "on" : ""}" data-m="${m}">${l}</button>`).join("")}</div>
      <button class="btn block" id="bsave">Block it</button>`);
    const pick = (sel, attr, key) => s.el.querySelectorAll(sel).forEach((x) => x.onclick = () => { st2[key] = key === "mins" ? +x.dataset[attr] : x.dataset[attr]; s.el.querySelectorAll(sel).forEach((y) => y.classList.toggle("on", y === x)); });
    pick("#why .chipb", "w", "why"); pick("#len .chipb", "m", "mins");
    s.el.querySelector("#bsave").onclick = async (e) => {
      const key = s.el.querySelector("#bd").value, start = keyToUtc(key, hhmmToMin(s.el.querySelector("#bt").value), tz), end = new Date(+start + st2.mins * 60000);
      e.currentTarget.disabled = true;
      try { await api.addBooking({ service_id: svc.id, channel: "other", client_name: st2.why, client_phone: "", starts_at: start.toISOString(), ends_at: end.toISOString(), amount: 0, paid: true, is_block: true }); }
      catch (err) { e.currentTarget.disabled = false; return toast(/slot_taken|class_full|23P01|overlap|exclu/i.test(String(err && (err.code || err.message) || err)) ? "Someone is already booked in that time. Pick another time, or move them first." : errMsg(err)); }
      s.close(); st.day = key; st.tab = "today"; await draw(); toast(`${st2.why} blocked · ${fmtTime(start, tz)}–${fmtTime(end, tz)}`);
    };
  }

  // Reminders for everyone in the next 24 hours who hasn't had one.
  async function reminders() {
    const list = (await api.bookings(new Date(), new Date(Date.now() + 24 * 3600000))).filter((b) => b.status === "confirmed" && !b.is_block && digits(b.client_phone).length >= 8);
    if (!list.length) return toast("No one to remind in the next 24 hours.");
    const msg = (b) => { const sv = svcMap()[b.service_id] || { name: skin.session };
      return `Hi ${firstName(b.client_name)}, a reminder of your ${sv.name} with ${me.display_name} ${dayKey(partsInTz(new Date(b.starts_at), tz)) === todayIn(tz) ? "today" : "tomorrow"} at ${fmtTime(b.starts_at, tz)}. Your Slot Pass: ${passLink(b.id)}`; };
    const s = sheet(`<h3>Reminders · next 24 hours</h3><p class="small muted">Tap each one — WhatsApp opens with the message ready. Fewer no-shows.</p>
      ${list.map((b) => `<div class="row between remrow"><span style="min-width:0"><b>${esc(b.client_name)}</b><span class="tiny faint"> · ${esc(fmtTime(b.starts_at, tz))}</span></span>
        ${b.reminded_at ? `<span class="pill">Sent ✓</span>` : `<a class="btn sm wa" data-rem="${b.id}" target="_blank" rel="noopener" href="${waLink(b.client_phone, msg(b))}">Send</a>`}</div>`).join("")}`);
    s.el.querySelectorAll("[data-rem]").forEach((a) => a.addEventListener("click", () => {
      api.updateBooking(a.dataset.rem, { reminded_at: new Date().toISOString() }).catch(() => {});
      setTimeout(() => { a.outerHTML = `<span class="pill">Sent ✓</span>`; }, 200); }));
  }

  // Cash-up: what came in today, how, and who still owes.
  async function cashUp() {
    const [from, to] = dayBoundsUtc(st.day, tz), isToday = st.day === todayIn(tz);
    const list = (await api.bookings(from, to)).filter((b) => !b.is_block && !["cancelled", "held"].includes(b.status));
    const paid = list.filter((b) => (b.paid && Number(b.amount)) || Number(b.prepaid)), credits = list.filter((b) => b.pass_id && b.status !== "no_show");
    const owing = list.filter((b) => !b.paid && leftToPay(b) && b.status !== "no_show" && +new Date(b.starts_at) <= Date.now() + 3600000);
    const by = {}, add = (k, v) => { if (v > 0) by[k] = (by[k] || 0) + v; };
    paid.forEach((b) => { const pre = Number(b.prepaid) || 0; add("deposit", pre); if (b.paid) add(b.pay_method || "other", Number(b.amount) - pre); });
    const kept = list.filter((b) => b.status === "no_show" && Number(b.prepaid)).reduce((a, b) => a + Number(b.prepaid), 0);
    const total = Object.values(by).reduce((a, v) => a + v, 0), due = owing.reduce((a, b) => a + leftToPay(b), 0);
    const later = list.filter((b) => !b.paid && leftToPay(b) && b.status === "confirmed" && +new Date(b.starts_at) > Date.now() + 3600000).reduce((a, b) => a + leftToPay(b), 0);
    const day = isToday ? "today" : fmtDate(from, tz, { weekday: "long", day: "numeric", month: "short" });
    const summary = `Slot cash-up · ${day}\nIn: ${money(total, me.currency)}${Object.entries(by).map(([k, v]) => `\n· ${payLabel(k)[2]}: ${money(v, me.currency)}`).join("")}${credits.length ? `\n· Package credits used: ${credits.length}` : ""}${due ? `\nStill due: ${money(due, me.currency)} (${owing.map((b) => firstName(b.client_name)).join(", ")})` : ""}`;
    const s = sheet(`<h3>Cash-up · ${esc(day)}</h3>
      <div class="cashtotal"><span class="small">Collected</span><b>${money(total, me.currency)}</b>${later ? `<span class="tiny">+ ${money(later, me.currency)} booked for later today</span>` : ""}</div>
      <div class="cashrows">${PAY.concat([["deposit", "🔒", "Paid in advance (online)"], ["other", "✓", "Paid (no method)"]]).filter(([k]) => by[k]).map(([k, i, l]) => `<div class="row between"><span>${i} ${esc(l)}</span><b>${money(by[k], me.currency)}</b></div>`).join("") || `<p class="small muted">Nothing collected yet.</p>`}
        ${credits.length ? `<div class="row between"><span>🎟 Package credits</span><b>${credits.length} used</b></div>` : ""}
        ${kept ? `<div class="row between"><span>🛡 Deposits kept (no-shows)</span><b>${money(kept, me.currency)}</b></div>` : ""}</div>
      ${owing.length ? `<h3 style="margin-top:4px">Still to collect · ${money(due, me.currency)}</h3>
        ${owing.map((b) => `<div class="owe"><div class="row between"><span><b>${esc(b.client_name)}</b><span class="tiny faint"> · ${esc(fmtTime(b.starts_at, tz))}</span></span><b>${money(leftToPay(b), me.currency)}</b></div>
          <div class="paygrid sm">${PAY.slice(0, 3).map(([k, i, l]) => `<button class="payb" data-id="${b.id}" data-pm="${k}"><i>${i}</i>${esc(l)}</button>`).join("")}
          ${digits(b.client_phone).length >= 8 ? `<a class="payb" target="_blank" rel="noopener" href="${waLink(b.client_phone, `Hi ${firstName(b.client_name)}, thank you for today! A gentle note that ${money(leftToPay(b), me.currency)} is still open.${me.payment_link ? ` You can pay here: ${me.payment_link}` : ""} 🙏`)}"><i>💬</i>Ask</a>` : ""}</div></div>`).join("")}` : `<p class="small" style="color:var(--emerald)">✓ Nobody owes you anything${isToday ? " so far today" : ""}.</p>`}
      ${me.whatsapp ? `<a class="btn block ghost" target="_blank" rel="noopener" href="${waLink(me.whatsapp, summary)}">Send this summary to my WhatsApp</a>` : `<button class="btn block ghost" id="cpsum">Copy summary</button>`}`);
    s.el.querySelectorAll("button.payb[data-id]").forEach((x) => x.onclick = async () => {
      const b = owing.find((o) => o.id === x.dataset.id), before = snapshot(b);
      try { await api.updateBooking(b.id, { paid: true, pay_method: x.dataset.pm }); } catch (e) { return toast(errMsg(e)); }
      s.close(); await draw(); cashUp(); undoToast(`${payLabel(x.dataset.pm)[2]} ${money(leftToPay(b), me.currency)} from ${firstName(b.client_name)} ✓`, () => api.updateBooking(b.id, before));
    });
    const cp = s.el.querySelector("#cpsum"); if (cp) cp.onclick = () => copy(summary, "Summary copied");
  }

  // WhatsApp test chat: the customer's view of the business's WhatsApp — buttons, lists and the booking form,
  // run by the same brain as the live number. Uses real hours and bookings, but nothing is booked.
  function waChat() {
    let state = null, fake = null, busy31 = null;
    // In demo mode the test chat books for real (into the demo), as a test customer — so the booking page, the customer's page and the calendar all show it.
    const TEST = "971500000777", tok = DEMO ? "d_" + TEST : null;
    if (DEMO) api.saveClient(TEST, { name: "Sara (test)" }).catch(() => {});
    const svcs = () => activeSvcs().map((s) => ({ id: s.id, name: s.name, price: Number(s.price), duration_min: s.duration_min }));
    const today = todayIn(tz), prepay = (price) => payPolicy(me) !== "venue" && price > 0;
    const busyAhead = () => busy31 || (busy31 = busyAll(dayBoundsUtc(today, tz)[0], dayBoundsUtc(addDays(today, 32), tz)[0]));
    const slotsFor = async (k) => { const busy = await busyAhead();
      return activeSvcs().flatMap((svc) => computeSlots({ key: k, hours, service: svc, busy, tz, buffer: me.buffer_min, travel: me.travel_min || 0, services: activeSvcs() }).filter((x) => +x.start > Date.now() + 15 * 60000)
        .map((x) => ({ starts_at: new Date(x.start).toISOString(), service_id: svc.id, service_name: svc.name, price: Number(svc.price) })))
        .filter((x) => !fake || x.starts_at !== fake.starts_at).sort((a, z) => a.starts_at.localeCompare(z.starts_at)); };
    const info = () => fake && { ...fake, held: prepay(fake.price), deposit: depositFor(me, fake.price), pass: "(test booking)" };
    const home = async () => (DEMO ? await api.myHome(tok).catch(() => null) : null);
    const ctx = () => ({ biz: me.display_name, link: linkFor(me.handle), loc: me.location, map: mapsFor(me), name: "Sara", flow: false,
      home: DEMO ? homeUrl(tok) : linkFor(me.handle), bookUrl: (o) => bookUrl(me.handle, { ...(DEMO ? { k: tok } : {}), ...o }), passUrl: (id) => passLink(id),
      services: svcs(), today, addDays, weekdayOf,
      dayName: (k) => fmtDate(keyToUtc(k, 720, tz), tz, { weekday: "long", day: "numeric", month: "short" }),
      hour: (iso) => partsInTz(new Date(iso), tz).h, time: (iso) => fmtTime(iso, tz), money: (n) => money(n, me.currency), slotsFor,
      openDays: async () => { const out = []; for (let i = 0; i <= 31; i++) { const k = addDays(today, i); if ((await slotsFor(k)).length) out.push(k); } return out; },
      usual: async () => { const h = await home(); const b = h && h.past.find((x) => x.service_id === h.usual); return b ? { service_id: b.service_id, starts_at: b.starts_at, day: dayKeyIn(b.starts_at) } : null; },
      book: async (s) => { busy31 = null;
        if (DEMO) { const held = prepay(Number(s.price) || 0), r = held ? await api.hold(me.handle, s.service_id, new Date(s.starts_at), "Sara (test)", TEST, 1) : await api.book(me.handle, s.service_id, new Date(s.starts_at), "Sara (test)", TEST, 1);
          const b = (await api.getPass(r.booking_id)) || {}; return { id: r.booking_id, pass: passLink(r.booking_id), held, deposit: b.deposit || 0 }; }
        fake = { id: `test|${s.service_id}|${s.starts_at}`, service_id: s.service_id, service_name: s.service_name, starts_at: s.starts_at, day: s.day, price: Number(s.price) || 0 };
        return { id: fake.id, pass: "(test booking)", held: prepay(fake.price), deposit: depositFor(me, fake.price) }; },
      bookingInfo: async (id) => { if (!DEMO) return fake && fake.id === id ? info() : null;
        const b = await api.getPass(id).catch(() => null); return b ? { service_name: b.service.name, starts_at: b.starts_at, day: dayKeyIn(b.starts_at), held: b.status === "held", deposit: b.deposit, pass: passLink(id) } : null; },
      upcoming: async () => { if (DEMO) { const h = await home(), b = h && h.upcoming[0]; return b ? { id: b.id, service_id: null, service_name: b.service_name, starts_at: b.starts_at, day: dayKeyIn(b.starts_at) } : null; }
        return fake && { id: fake.id, service_id: fake.service_id, service_name: fake.service_name, starts_at: fake.starts_at, day: fake.day }; },
      move: async (id, s) => { fake = { ...fake, starts_at: s.starts_at, day: s.day }; return { pass: "(test booking)" }; },
      cancel: async () => { fake = null; }, optIn: async () => {} });
    const dayKeyIn = (iso) => { const x = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso)); return x; };
    const ph = waPhone({ title: me.display_name, sub: "Business account", start: "Hi",
      note: DEMO ? "🔒 Test chat — exactly what your customers see on WhatsApp. Bookings here go into your demo as “Sara (test)”." : "🔒 Test chat — exactly what your customers see on WhatsApp. Uses your real hours; nothing is booked.",
      chips: ["Free tomorrow evening?", "Prices?", "Where are you?", "I want to cancel", "متاح بكرة مساء؟", "कल शाम खाली है?"],
      ask: async (text) => { const r = await slotBrain(ctx(), text, state); state = r.state; return r; },
      // After the customer books on the page, WhatsApp brings the confirmation back into the chat.
      onWebOpen: async () => { const h = await home(); return new Set(((h && h.upcoming) || []).map((b) => b.id)); },
      onWebClose: async (before) => { busy31 = null; const h = await home(); const nb = ((h && h.upcoming) || []).find((b) => !before || !before.has(b.id));
        if (!nb) return null; const r = await slotBrain(ctx(), "@done:" + nb.id, state); state = r.state; return { ...r, ui: r.ui ? { ...r.ui, button: r.ui.button } : r.ui }; },
      flow: async (req) => slotFlow(ctx(), { ...req, lang: (state && state.lang) || "en" }) });
    api.waAccount().catch(() => null).then((acc) => { if (!ph.foot.isConnected) return; ph.foot.innerHTML = waCard(acc, { compact: true });
      const c = ph.foot.querySelector("#wacard"); if (c) c.onclick = () => { if (acc && acc.status === "active") return toast("Live on " + (acc.display_phone || "your number") + " ✓"); ph.close(); waSheet(me, { onDone: () => draw() }); }; });
  }

  // Regulars who have gone quiet: 2+ visits, none in 30 days, nothing booked.
  async function quietRegulars() {
    const all = (await api.bookings(new Date(Date.now() - 365 * 86400000), new Date(Date.now() + 90 * 86400000))).filter((b) => !b.is_block);
    const by = {}; all.forEach((b) => { if (digits(b.client_phone).length < 8) return; const c = by[b.client_phone] = by[b.client_phone] || { name: b.client_name, phone: b.client_phone, done: 0, last: null, next: false, svc: {}, wd: {}, mins: {} };
      if (b.status === "completed") { c.done++; c.svc[b.service_id] = (c.svc[b.service_id] || 0) + 1; const k = dayKey(partsInTz(new Date(b.starts_at), tz)); c.wd[weekdayOf(k)] = (c.wd[weekdayOf(k)] || 0) + 1; const m = minsOfDay(b.starts_at, tz); c.mins[m] = (c.mins[m] || 0) + 1; if (!c.last || b.starts_at > c.last) c.last = b.starts_at; }
      if (b.status === "confirmed" && new Date(b.starts_at) > new Date()) c.next = true; });
    return { by, quiet: Object.values(by).filter((c) => c.done >= 2 && !c.next && c.last && Date.now() - +new Date(c.last) > 30 * 86400000).sort((a, z) => z.done - a.done) };
  }
  const usual = (c) => { const top = (o) => Object.entries(o).sort((a, z) => z[1] - a[1])[0]; const sv = top(c.svc), wd = top(c.wd), mn = top(c.mins);
    let key = addDays(todayIn(tz), 1); if (wd) for (let i = 1; i <= 7; i++) { const k = addDays(todayIn(tz), i); if (weekdayOf(k) === +wd[0]) { key = k; break; } }
    return { svc: sv ? svcMap()[sv[0]] : null, key, mins: mn ? +mn[0] : 600 }; };
  function rebook(c) { const u = usual(c); walkIn({ name: c.name, phone: c.phone, svc: u.svc, key: u.key, mins: u.mins }); }
  async function winBack() {
    const { quiet } = await quietRegulars();
    if (!quiet.length) return toast("No regulars have gone quiet. Nice!");
    sheet(`<h3>Win back ${quiet.length} regular${quiet.length > 1 ? "s" : ""}</h3><p class="small muted">They came ${quiet.length > 1 ? "often" : "often"} and haven't booked in a month.</p>
      ${quiet.slice(0, 12).map((c) => { const u = usual(c);
        return `<a class="btn block ghost match" target="_blank" rel="noopener" href="${waLink(c.phone, `Hi ${firstName(c.name)}! It's been a while 😊 ${u.svc ? `Your usual ${u.svc.name} ` : "Your usual time "}${WEEKDAYS[weekdayOf(u.key)]} at ${fmtTime(keyToUtc(u.key, u.mins, tz), tz)} is open — want it? Book here: ${link}`)}"><span><b>${esc(c.name)}</b><small>${c.done} visits · last ${Math.floor((Date.now() - +new Date(c.last)) / 86400000)} days ago</small></span><span class="pill">Message</span></a>`; }).join("")}`);
  }

  // Morning brief: the one thing to do next, decided for you.
  async function brief(dayList, runs) {
    const now = new Date(), hr = partsInTz(now, tz).h;
    const live = dayList.filter((b) => !b.is_block && !["cancelled", "released", "no_show"].includes(b.status));
    const expected = live.reduce((a, b) => a + (Number(b.amount) || 0), 0);
    const futureRuns = runs.filter((r) => +r.end > Date.now() + 15 * 60000);
    const gaps = futureRuns.reduce((a, r) => a + r.slots.filter((x) => +x.start > Date.now()).length, 0);
    const gapText = futureRuns.slice(0, 2).map((r) => `${fmtTime(Math.max(+r.start, Date.now()), tz)}–${fmtTime(r.end, tz)}`).join(", ");
    const next24 = (await api.bookings(now, new Date(Date.now() + 24 * 3600000))).filter((b) => b.status === "confirmed" && !b.is_block && digits(b.client_phone).length >= 8 && !b.reminded_at);
    const held = dayList.filter((b) => b.status === "held" && +new Date(b.hold_expires_at) > Date.now());
    const owing = live.filter((b) => !b.paid && Number(b.amount) && +new Date(b.starts_at) < Date.now());
    const wl = gaps ? await api.waitlist(todayIn(tz), todayIn(tz)) : [];
    const { quiet } = await quietRegulars();
    const acts = [];
    const verify = (await api.bookings(new Date(Date.now() - 2 * 86400000), new Date(Date.now() + 60 * 86400000))).filter((b) => b.status === "confirmed" && b.payment_status === "verify");
    if (verify.length) acts.push({ i: "💸", l: `Check ${verify.length} payment${verify.length > 1 ? "s" : ""}`, s: `${money(verify.reduce((a, b) => a + Number(b.deposit || b.amount), 0), me.currency)} clients say they've paid`, go: () => { st.open = verify[0].id; st.day = dayKey(partsInTz(new Date(verify[0].starts_at), tz)); draw(); }, hot: true });
    const wacc = await api.waAccount().catch(() => null);
    const waAct = !wacc || !["active", "requested"].includes(wacc.status) ? { i: "💬", l: "Connect your WhatsApp", s: "Assistant, reminders & campaigns from your number · 3 min", go: () => waSheet(me, { onDone: () => draw() }), hot: true } : null;
    const reds = clubOf() ? await api.redemptions().catch(() => []) : [];
    if (reds.length) acts.push({ i: "🎁", l: `Hand over ${reds.length} reward${reds.length > 1 ? "s" : ""}`, s: reds.slice(0, 2).map((r) => `${r.title} · ${r.code}`).join(", "), go: () => { st.tab = "clients"; st.crm = "club"; draw(); scrollTo({ top: 0, behavior: "smooth" }); }, hot: true });
    if (held.length) acts.push({ i: "⏳", l: `Confirm ${held.length} on hold`, s: "They're waiting for a yes", go: () => { st.open = held[0].id; draw(); } });
    if (next24.length) acts.push({ i: "🔔", l: `Send ${next24.length} reminder${next24.length > 1 ? "s" : ""}`, s: "Next 24 hours · cuts no-shows", go: reminders });
    if (gaps && wl.length) acts.push({ i: "🙋", l: `Offer gaps to ${wl.length} waiting`, s: gapText, go: () => { const r = futureRuns[0]; backfill({ starts_at: new Date(Math.max(+r.slots.find((x) => +x.start > Date.now()).start, 0)).toISOString(), client_phone: "", service_id: r.slots[0].svc.id }); } });
    if (gaps) acts.push({ i: "⚡", l: `Fill ${gaps} empty slot${gaps > 1 ? "s" : ""}`, s: gapText, go: boost, hot: true });
    if (owing.length) acts.push({ i: "💵", l: `Collect ${money(owing.reduce((a, b) => a + Number(b.amount), 0), me.currency)}`, s: `From ${owing.map((b) => firstName(b.client_name)).slice(0, 3).join(", ")}`, go: cashUp });
    let auto = 0; try { const { list } = await buildPeople(); auto = JOURNEYS.reduce((a, [k]) => a + (crmCfg().journeys[k] ? ready(list, k).go.length : 0), 0); } catch {}
    if (auto) acts.push({ i: "🤖", l: `${auto} message${auto > 1 ? "s" : ""} ready`, s: "Autopilot: thank-yous, rebooks, birthdays", go: () => { st.tab = "clients"; st.crm = "auto"; draw(); scrollTo({ top: 0, behavior: "smooth" }); } });
    else if (quiet.length) acts.push({ i: "💌", l: `Win back ${quiet.length} regular${quiet.length > 1 ? "s" : ""}`, s: "No visit in 30+ days", go: winBack });
    const ps0 = pushState();
    if (ps0 === "ready" && !localStorage.getItem("slot_push_skip")) acts.push({ i: "🔔", l: "Turn on booking alerts", s: "Get pinged for every booking & payment", go: async () => { if (await enablePush()) draw(); } });
    if (ps0 === "install" && !localStorage.getItem("slot_push_skip")) acts.push({ i: "📲", l: "Add Slot to your home screen", s: "Needed on iPhone for booking alerts", go: () => sheet(`<h3>Add Slot to your home screen</h3><p class="muted">In Safari, tap <b>Share</b> then <b>Add to Home Screen</b>. Open Slot from there and tap "Turn on booking alerts".</p>`) });
    const pbk = me.crm && me.crm.playbook;
    if (pbk && pbk.todo && pbk.todo.length) { const left = pbk.todo.filter((k) => !(pbk.done || []).includes(k));
      if (left.length) { const x = window.SlotPlaybooks.TODO[left[0]] || ["📋", left[0]]; acts.unshift({ i: "📋", l: `Your playbook · ${pbk.todo.length - left.length}/${pbk.todo.length} done`, s: `Next: ${x[1]}`, go: playbookSheet }); } }
    if (waAct) acts.unshift(waAct);
    if (!acts.length) acts.push({ i: "↗", l: "Share your link", s: "Keep tomorrow full", go: shareSheet });
    const greet = t(hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening");
    const html = `<div class="brief">
      <div class="brief-top"><span class="small">${greet}${hiName(me.display_name) ? ", " + esc(hiName(me.display_name)) : ""}</span>
        <b>${live.length} ${live.length === 1 ? "booking" : "bookings"} · ${money(expected, me.currency)}${gaps ? ` · ${gaps} gap${gaps > 1 ? "s" : ""}` : ""}</b></div>
      <button class="brief-do ${acts[0].hot ? "hot" : ""}" data-bi="0"><i>${esc(acts[0].i)}</i><span><b>${esc(acts[0].l)}</b><small>${esc(acts[0].s)}</small></span><em>→</em></button>
      ${acts.length > 1 ? `<div class="brief-more">${acts.slice(1, 4).map((a, i) => `<button data-bi="${i + 1}"><i>${esc(a.i)}</i>${esc(a.l)}</button>`).join("")}</div>` : ""}
    </div>`;
    return { html, bind: (root) => root.querySelectorAll("[data-bi]").forEach((x) => x.onclick = () => acts[+x.dataset.bi].go()) };
  }

  // The owner's playbook: the best-practice checklist chosen at sign-up. Tick things off; add or remove bricks.
  function playbookSheet() {
    const PBK = window.SlotPlaybooks, pbk = me.crm.playbook, must = new Set(pbk.must || []);
    const all = Object.keys(PBK.TODO), done = new Set(pbk.done || []);
    const s = sheet(`<h3>${esc(pbk.icon || "📋")} Your ${esc(pbk.name || "")} playbook</h3>
      <p class="small muted">What the best businesses like yours do. Tick each one off as you set it up.</p>
      <div class="stack" id="pbt">${pbk.todo.map((k) => { const x = PBK.TODO[k]; return x ? `<label class="pbt-row ${done.has(k) ? "done" : ""}"><input type="checkbox" data-k="${k}" ${done.has(k) ? "checked" : ""}><i>${x[0]}</i><span><b>${esc(x[1])}${must.has(k) ? " 🔒" : ""}</b><small>${esc(x[2])}</small></span></label>` : ""; }).join("")}</div>
      <details><summary class="small" style="font-weight:600;cursor:pointer">+ Add more from the library</summary><div class="pbtodo" style="margin-top:10px">${all.filter((k) => !pbk.todo.includes(k)).map((k) => `<button class="ptodo" data-add="${k}"><i>${PBK.TODO[k][0]}</i>${esc(PBK.TODO[k][1])}</button>`).join("")}</div></details>
      <p class="tiny faint">Deposits, reminders, follow-ups and your club live in Setup and Clients — change them any time.</p>`);
    const save = async () => { me.crm = { ...me.crm, playbook: { ...pbk } }; try { await api.saveCrm(me.crm); } catch (e) { toast(errMsg(e)); } };
    s.el.querySelectorAll("[data-k]").forEach((c) => c.onchange = () => { const d = new Set(pbk.done || []); c.checked ? d.add(c.dataset.k) : d.delete(c.dataset.k); pbk.done = [...d]; c.closest("label").classList.toggle("done", c.checked); save(); });
    s.el.querySelectorAll("[data-add]").forEach((b) => b.onclick = () => { pbk.todo = [...pbk.todo, b.dataset.add]; save(); s.close(); playbookSheet(); });
  }

  async function boost() {
    const key = todayIn(tz), [from, to] = dayBoundsUtc(key, tz);
    const runs = openRuns(key, await busyAll(from, to)); const slots = runs.flatMap((r) => r.slots);
    if (!slots.length) return sheet(`<h3>No empty slots left today 🎉</h3><p class="muted">You're fully booked. Share your link for the coming days instead.</p><a class="btn block wa" target="_blank" rel="noopener" href="${waShare(`Book your next ${skin.session.toLowerCase()} with me 👉 ${link}`)}">Share my link</a>`);
    const times = slots.slice(0, 6).map((s) => fmtTime(s.start, tz)).join(", ");
    const text = `⚡ ${slots.length} last-minute slot${slots.length > 1 ? "s" : ""} open TODAY with ${me.display_name}: ${times}. Tap to claim 👉 ${link}`;
    const past = await api.bookings(new Date(Date.now() - 180 * 86400000), new Date());
    const clients = [...new Map(past.filter((b) => digits(b.client_phone).length >= 8 && b.status !== "cancelled").map((b) => [b.client_phone, b])).values()].slice(0, 25);
    const s = sheet(`<h3>Fill ${slots.length} empty slot${slots.length > 1 ? "s" : ""} today</h3>
      <div class="card small" style="white-space:pre-wrap">${esc(text)}</div>
      <button class="btn block amber" id="poster">Make a Status poster</button>
      <a class="btn block wa" target="_blank" rel="noopener" href="${waShare(text)}">Send to a chat or group</a>
      ${clients.length ? `<details><summary class="small" style="font-weight:600;cursor:pointer">Message past ${esc(skin.clients.toLowerCase())} one by one (${clients.length})</summary><div class="stack" style="margin-top:10px">
        ${clients.map((b) => `<a class="btn sm ghost block" target="_blank" rel="noopener" href="${waLink(b.client_phone, `Hi ${firstName(b.client_name)}! ${text}`)}">${esc(b.client_name)}</a>`).join("")}</div></details>` : ""}`);
    s.el.querySelector("#poster").onclick = () => imageSheet(posterImage(me, link, slots, tz), "Your last-minute poster", `slot-${me.handle}-today.png`, text);
  }

  // Share: one tile per channel. Every link carries its channel so the mix chart knows where bookings came from.
  async function nextOpen() {
    for (const [i, when] of [[0, "today"], [1, "tomorrow"]]) {
      const key = addDays(todayIn(tz), i), [from, to] = dayBoundsUtc(key, tz);
      const slots = openRuns(key, await busyAll(from, to)).flatMap((r) => r.slots).filter((x) => +x.start > Date.now() + 10 * 60000);
      if (slots.length) return { slots, when };
    }
    return { slots: [], when: "" };
  }
  async function shareSheet() {
    const auto = `Hi! 👋 Thanks for your message. You can see my open times and book instantly here: ${link}`;
    const open = await nextOpen();
    const L = (ref) => refLink(me.handle, ref), cap = (ref) => open.slots.length ? `${open.slots.length} slot${open.slots.length > 1 ? "s" : ""} open ${open.when} with ${me.display_name}: ${open.slots.slice(0, 5).map((x) => fmtTime(x.start, tz)).join(", ")}. Book 👉 ${L(ref)}` : `Book your next ${skin.session.toLowerCase()} with me 👉 ${L(ref)}`;
    const img = (ref) => open.slots.length ? posterImage(me, L(ref), open.slots, tz, open.when) : storyImage(me, L(ref));
    const tiles = [
      ["wa-book", "🤖", "Book-on-WhatsApp link", "Opens a chat that books"],
      ["wa-status", "💬", "WhatsApp Status", open.slots.length ? `Open slots ${open.when}` : "Booking card"],
      ["ig-story", "📸", "Instagram Story", "Image + link sticker"],
      ["wa-chat", "💬", "WhatsApp chat", "Send to a person or group"],
      ["ig-bio", "📸", "Instagram bio", "Copy link"],
      ["fb", "📘", "Facebook", "Post to page or group"],
      ["tt", "🎵", "TikTok bio", "Copy link"],
      ["google", "🔎", "Google Maps", "Booking button link"],
      ["li", "💼", "LinkedIn", "Share post"],
      ["qr", "🧾", "Front-desk QR", "Print & stick"],
      ["web", "🌐", "Your website", "Booking widget"],
    ];
    const s = sheet(`<h3>Share to every channel</h3>
      <div class="liveurl" style="color:var(--ink)">${esc(plainLink.replace(/^https?:\/\//, ""))}</div>
      <div class="chgrid">${tiles.map(([k, i, l, d]) => `<button data-ch="${k}"><i>${i}</i><b>${esc(l)}</b><small>${esc(d)}</small></button>`).join("")}</div>
      <button class="btn block ghost" id="s3">Copy WhatsApp auto-reply</button>
      <a class="btn block ghost" href="/developers" data-nav>Let AI assistants book you</a>
      <a class="btn block ghost" href="/${esc(me.handle)}" data-nav>View my booking page</a>
      <p class="tiny faint" style="text-align:center">Each channel gets its own tracked link — see the results under ${esc(skin.clients)}.</p>`);
    const open_ = (u) => window.open(u, "_blank", "noopener");
    const run = {
      "wa-status": () => imageSheet(img("wa"), "Your WhatsApp Status", `slot-${me.handle}-status.png`, cap("wa")),
      "ig-story": () => imageSheet(img("ig"), "Your Instagram Story", `slot-${me.handle}-story.png`, `Add a link sticker with: ${L("ig")}`),
      "wa-chat": () => open_(waShare(cap("wa"))),
      "wa-book": () => { const u = me.whatsapp ? waLink(me.whatsapp, "Hi") : "";
        if (!u) return toast("Add your WhatsApp number in Setup first");
        const t = sheet(`<h3>Your Book-on-WhatsApp link</h3><p class="small muted">Anyone who taps it lands in a chat with you. Once WhatsApp is connected, your assistant answers instantly with buttons and a booking form — customers never leave WhatsApp.</p>
          <div class="liveurl" style="color:var(--ink)">${esc(u.replace(/^https?:\/\//, ""))}</div>
          <button class="btn block" id="cpw">Copy link</button><button class="btn block ghost" id="tryw">See what customers see</button>
          <p class="tiny faint">Put it in your Instagram bio, Google profile, NFC tag and QR codes.</p>`);
        t.el.querySelector("#cpw").onclick = () => copy(u, "Link copied");
        t.el.querySelector("#tryw").onclick = () => { t.close(); s.close(); waChat(); }; },
      "ig-bio": () => copy(`📅 Book a slot ↓\n${L("ig")}`, "Copied — paste it in your Instagram bio"),
      "fb": () => open_(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(L("fb"))}`),
      "tt": () => copy(L("tt"), "Copied — paste it in your TikTok bio"),
      "google": () => copy(L("google"), "Copied — add it as the booking link on your Google Business Profile"),
      "li": () => open_(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(L("li"))}`),
      "qr": () => imageSheet(deskPoster(me, L("qr")), "Front-desk QR poster", `slot-${me.handle}-desk.png`, ""),
      "web": () => { const snip = `<script src="${HASH ? "https://slot-app-iscl.netlify.app" : origin}/embed.js" data-handle="${me.handle}"><\/script>`;
        const t = sheet(`<h3>Add booking to your website</h3><p class="small muted">Paste this where the booking page should appear. It stays in sync with WhatsApp, walk-ins and every other channel.</p><pre class="code"><code>${esc(snip)}</code></pre><button class="btn block" id="cps">Copy code</button>`);
        t.el.querySelector("#cps").onclick = () => copy(snip, "Code copied"); },
    };
    s.el.querySelectorAll("[data-ch]").forEach((x) => x.onclick = () => run[x.dataset.ch]());
    s.el.querySelector("#s3").onclick = () => copy(auto, "Auto-reply copied");
  }

  // ================= People CRM: profiles, segments, autopilot, campaigns, tap & scan =================
  const MS_D = 86400000;
  const hueOf = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
  const pav = (c, cls = "") => `<span class="pav ${cls}" style="--h:${hueOf(c.phone)}">${esc(initials(c.name || "?"))}</span>`;
  const crmCfg = () => { const c = me.crm || {}; return { journeys: Object.assign({ thanks: true, rebook: true, birthday: true, winback: true, package: true }, c.journeys || {}), review_url: c.review_url || "", bday_offer: c.bday_offer || "" }; };
  const daysAgo = (t) => Math.floor((Date.now() - t) / MS_D);
  const msgSince = (c, kind, days) => c.msgs.some((m) => m.kind === kind && +new Date(m.sent_at) > Date.now() - days * MS_D);
  const bdayIn = (bd) => { if (!bd) return null; const [, m, d] = String(bd).split("-").map(Number); if (!m || !d) return null; const now = new Date(todayIn(tz) + "T00:00:00Z");
    let n = new Date(Date.UTC(now.getUTCFullYear(), m - 1, d)); if (n < now) n = new Date(Date.UTC(now.getUTCFullYear() + 1, m - 1, d)); return Math.round((n - now) / MS_D); };
  const SRC = { booking: "booking form", nfc: "NFC tag", qr: "QR code", instagram: "Instagram", whatsapp: "WhatsApp", owner: "you", import: "import" };
  const KIND = { thanks: "Thank-you & review", rebook: "Rebook nudge", birthday: "Birthday treat", winback: "Win-back", package: "Pass top-up", campaign: "Campaign", manual: "Message" };
  const JOURNEYS = [ // key, icon, name, when, needs marketing opt-in
    ["thanks", "⭐", "Thank-you & review", "Right after every visit", false],
    ["rebook", "↻", "Rebook nudge", "When someone is due for their usual", false],
    ["package", "🎟", "Pass running low", "When 1 credit is left", false],
    ["birthday", "🎂", "Birthday treat", "A week before their birthday", true],
    ["winback", "💌", "Win back", "Quiet for 45+ days", true],
  ];
  const tagLink = () => HASH ? `${linkFor(me.handle)}?ref=nfc` : `${origin}/${me.handle}?ref=nfc`;

  async function buildPeople() {
    const [all, cl, msgs, passes] = await Promise.all([api.bookings(new Date(Date.now() - 365 * MS_D), new Date(Date.now() + 90 * MS_D)), api.clients(), api.crmMessages(), api.passes()]);
    const map = {}, now = Date.now();
    const P = (ph) => map[ph] = map[ph] || { phone: ph, name: "", visits: 0, noshow: 0, upcoming: 0, next: null, spent: 0, first: null, last: null, dates: [], svc: {}, wd: {}, mins: {}, ch: {}, bookings: [], tags: [], consent: false, msgs: [], passes: [] };
    all.forEach((b) => { if (b.is_block || digits(b.client_phone).length < 8 || ["cancelled", "released"].includes(b.status)) return;
      const c = P(b.client_phone), t0 = +new Date(b.starts_at); if (!c._n || b.starts_at > c._n) { c.name = b.client_name; c._n = b.starts_at; } c.bookings.push(b);
      const ch = b.channel || "web"; c.ch[ch] = (c.ch[ch] || 0) + 1;
      if (b.status === "completed") { c.visits++; c.dates.push(t0); c.svc[b.service_id] = (c.svc[b.service_id] || 0) + 1; const k = dayKey(partsInTz(new Date(t0), tz)); c.wd[weekdayOf(k)] = (c.wd[weekdayOf(k)] || 0) + 1;
        const mm = minsOfDay(b.starts_at, tz); c.mins[mm] = (c.mins[mm] || 0) + 1; c.last = Math.max(c.last || 0, t0); c.first = Math.min(c.first || Infinity, t0); }
      if (b.status === "no_show") c.noshow++;
      if (["confirmed", "held"].includes(b.status) && t0 > now) { c.upcoming++; c.next = Math.min(c.next || Infinity, t0); if (!c.first) c.joined = +new Date(b.created_at || now); }
      c.spent += b.paid ? Number(b.amount) || 0 : Number(b.prepaid) || 0; });
    cl.forEach((x) => { const c = P(x.phone); c.profile = x; if (x.name) c.name = x.name; c.tags = x.tags || []; c.consent = !!x.consent_marketing; c.source = x.consent_source; c.birthday = x.birthday || ""; c.note = x.note || ""; });
    msgs.forEach((m) => { if (map[m.client_phone]) map[m.client_phone].msgs.push(m); });
    passes.forEach((p) => { if (map[p.client_phone]) map[p.client_phone].passes.push(p); });
    const list = Object.values(map).filter((c) => c.name);
    const maxSpent = Math.max(1, ...list.map((c) => c.spent));
    const bySpend = [...list].sort((a, z) => z.spent - a.spent), cut = (bySpend[Math.max(0, Math.ceil(list.length * .2) - 1)] || {}).spent || Infinity;
    list.forEach((c) => {
      c.dates.sort((a, z) => a - z);
      const gaps = c.dates.slice(1).map((d, i) => d - c.dates[i]).filter((g) => g > 2 * MS_D);
      c.every = gaps.length ? Math.round(gaps.reduce((a, g) => a + g, 0) / gaps.length / MS_D) : null;
      c.since = c.last ? daysAgo(c.last) : null; c.bday = bdayIn(c.birthday);
      const r = c.since == null ? (c.upcoming ? .6 : 0) : Math.max(0, 1 - c.since / 120), f = Math.min(1, c.visits / 8), m = c.spent / maxSpent;
      c.score = Math.min(99, Math.round(100 * (.35 * r + .35 * f + .3 * m)) + (c.upcoming ? 6 : 0) - c.noshow * 5);
      c.score = Math.max(1, c.score);
      c.topCh = (Object.entries(c.ch).sort((a, z) => z[1] - a[1])[0] || ["web"])[0];
      const due = c.visits >= 2 && !c.upcoming && !!c.every && c.since >= Math.max(5, .9 * c.every) && c.since < Math.max(45, 2.5 * c.every);
      c.seg = { vip: c.score >= 70 || c.tags.includes("VIP"), big: c.spent > 0 && c.spent >= cut, regular: c.visits >= 3, due, lapsed: c.visits >= 1 && !c.upcoming && !due && c.since >= 45,
        newbie: (!!c.first && daysAgo(c.first) <= 30 && c.visits <= 1) || (!c.visits && c.upcoming > 0), risk: c.noshow > 0, bday: c.bday != null && c.bday <= 14, optin: c.consent };
      c.nba = nextBest(c);
    });
    return { list, all };
  }
  function nextBest(c) {
    const on = crmCfg().journeys;
    const lp = c.passes.find((p) => p.credits_used < p.credits_total && p.credits_total - p.credits_used <= 1);
    if (on.birthday && c.bday != null && c.bday <= 7 && !msgSince(c, "birthday", 300)) return { k: "birthday", i: "🎂", l: c.bday ? `Birthday in ${c.bday} day${c.bday > 1 ? "s" : ""}` : "Birthday today", a: "Send a birthday treat" };
    if (on.thanks && c.last && Date.now() - c.last < 2 * MS_D && !msgSince(c, "thanks", 3)) return { k: "thanks", i: "⭐", l: "Just visited", a: "Say thanks & ask for a review" };
    if (on.package && lp && !msgSince(c, "package", 30)) return { k: "package", i: "🎟", l: "1 credit left on their pass", a: "Offer a top-up" };
    if (on.rebook && c.seg.due && !msgSince(c, "rebook", 14)) return { k: "rebook", i: "↻", l: `Due — comes every ~${c.every} days`, a: "Nudge them to rebook" };
    if (on.winback && c.seg.lapsed && !msgSince(c, "winback", 30)) return { k: "winback", i: "💌", l: `Quiet for ${c.since} days`, a: "Win them back" };
    if (c.upcoming) return { k: null, i: "📅", l: `Booked ${fmtDate(c.next, tz, { weekday: "short", day: "numeric", month: "short" })}` };
    return null;
  }
  function crmText(kind, c) {
    const f = firstName(c.name), cfg = crmCfg(), u = usual(c);
    const when = `${WEEKDAYS[weekdayOf(u.key)]} ${fmtTime(keyToUtc(u.key, u.mins, tz), tz)}`;
    const usualTxt = `${u.svc ? `your usual ${u.svc.name}` : "your usual time"} on ${when} is open`;
    return {
      thanks: `Thanks for coming in, ${f}! 🙏 ${cfg.review_url ? `If you loved it, a quick review would mean the world: ${cfg.review_url}` : "How did we do? Reply with a ⭐ from 1 to 5."}`,
      rebook: `Hi ${f}! Time for your next visit? ${usualTxt[0].toUpperCase() + usualTxt.slice(1)} 😊 Lock it in one tap: ${link}`,
      birthday: `Happy birthday, ${f}! 🎂 A little gift from ${me.display_name}: ${cfg.bday_offer || "10% off"} your next visit this month. Book 👉 ${link}`,
      winback: `Hi ${f}, we miss you at ${me.display_name}! 💛 ${usualTxt[0].toUpperCase() + usualTxt.slice(1)}. Want it? ${link}`,
      package: `Hi ${f}! You're nearly through your pass 🎟 Top up and keep your rhythm going: ${link}`,
    }[kind] || `Hi ${f}! `;
  }
  const ready = (list, k) => { const J = JOURNEYS.find((j) => j[0] === k), all = list.filter((c) => c.nba && c.nba.k === k); return { go: all.filter((c) => !J[4] || c.consent), skipped: J[4] ? all.filter((c) => !c.consent).length : 0 }; };

  function sendList(title, sub, rows, kind, campaignId) {
    const s = sheet(`<h3>${esc(title)}</h3>${sub ? `<p class="small muted">${esc(sub)}</p>` : ""}
      <div class="qlist">${rows.map((r, i) => `<div class="qrow">${pav(r.c, "sm")}<span><b>${esc(r.c.name)}</b><small>${esc(r.text)}</small></span>
        <a class="btn sm wa" data-qi="${i}" target="_blank" rel="noopener" href="${waLink(r.c.phone, r.text)}">Send</a></div>`).join("")}</div>
      <p class="tiny faint">Each tap opens WhatsApp with the message ready. Once your WhatsApp Business number is connected, Autopilot sends these by itself.</p>`, { onClose: () => draw() });
    s.el.querySelectorAll("[data-qi]").forEach((a) => a.addEventListener("click", () => { const r = rows[+a.dataset.qi];
      api.logMessage({ client_phone: r.c.phone, kind, campaign_id: campaignId }).catch(() => {}); a.textContent = "✓ Sent"; a.classList.add("done"); }));
    return s;
  }
  function runJourney(k, list) {
    const J = JOURNEYS.find((j) => j[0] === k), { go, skipped } = ready(list, k);
    if (!go.length) return toast(skipped ? `${skipped} waiting, but they haven't opted in to offers yet` : "Nobody is waiting here right now");
    sendList(`${J[1]} ${J[2]}`, `${go.length} ready${skipped ? ` · ${skipped} skipped (no opt-in)` : ""}`, go.map((c) => ({ c, text: crmText(k, c) })), k);
  }

  async function peopleTab(panel) {
    const { list, all } = await buildPeople();
    st.crm = st.crm || "people";
    const nav = `<div class="crm-nav" role="tablist">${[["people", "People"], ["club", "✦ Club"], ["auto", "Autopilot"], ["camp", "Campaigns"], ["tap", "Tap & scan"]].map(([k, l]) => `<button role="tab" data-crm="${k}" class="${st.crm === k ? "on" : ""}">${l}</button>`).join("")}</div>`;
    const view = st.crm === "club" ? await clubView() : st.crm === "auto" ? autopilotView(list) : st.crm === "camp" ? await campaignsView(list) : st.crm === "tap" ? tapView(list) : peopleView(list, all);
    panel.innerHTML = `<div class="stack">${nav}${view.html}</div>`;
    panel.querySelectorAll("[data-crm]").forEach((b) => b.onclick = () => { st.crm = b.dataset.crm; draw(); });
    view.bind(panel);
  }

  function peopleView(list, all) {
    const SEGS = [["all", "All"], ["vip", "✦ VIP"], ["due", "↻ Due"], ["regular", "⭐ Regulars"], ["newbie", "🌱 New"], ["lapsed", "💤 Lapsed"], ["bday", "🎂 Birthdays"], ["risk", "⚠ No-shows"], ["optin", "💬 Opted in"]];
    const count = (k) => k === "all" ? list.length : list.filter((c) => c.seg[k]).length;
    st.seg = st.seg || "all";
    const shown = list.filter((c) => st.seg === "all" || c.seg[st.seg]).sort((a, z) => z.score - a.score);
    const ltv = list.reduce((a, c) => a + c.spent, 0);
    const perVisit = (c) => c.visits ? c.spent / c.visits : 0;
    const due = ready(list, "rebook").go, lapsed = list.filter((c) => c.seg.lapsed), bd = list.filter((c) => c.seg.bday);
    const n20 = Math.max(1, Math.ceil(list.length * .2)), share = ltv ? Math.round([...list].sort((a, z) => z.spent - a.spent).slice(0, n20).reduce((a, c) => a + c.spent, 0) / ltv * 100) : 0;
    const chv = {}; list.forEach((c) => { const x = chv[c.topCh] = chv[c.topCh] || { n: 0, v: 0 }; x.n++; x.v += c.spent; });
    const bestCh = Object.entries(chv).filter(([, x]) => x.n >= 2 && x.v > 0).sort((a, z) => z[1].v / z[1].n - a[1].v / a[1].n)[0];
    const ins = [];
    if (due.length) ins.push({ i: "↻", h: `${due.length} due for their usual`, s: `~${money(due.reduce((a, c) => a + perVisit(c), 0), me.currency)} ready to be rebooked`, go: () => runJourney("rebook", list) });
    if (bd.length) ins.push({ i: "🎂", h: `${bd.length} birthday${bd.length > 1 ? "s" : ""} in the next 2 weeks`, s: "A small treat brings them in", go: () => { st.seg = "bday"; draw(); } });
    if (lapsed.length) ins.push({ i: "💤", h: `${lapsed.length} slipping away`, s: `${money(lapsed.reduce((a, c) => a + c.spent, 0), me.currency)} of lifetime value at stake`, go: () => runJourney("winback", list) });
    if (list.length >= 5 && share) ins.push({ i: "✦", h: `Your top 20% bring ${share}% of revenue`, s: "Treat them like VIPs", go: () => { st.seg = "big"; draw(); } });
    if (bestCh) ins.push({ i: CH_ICON[bestCh[0]] || "•", h: `${CHANNELS[bestCh[0]] || bestCh[0]} brings your best ${esc(skin.clients.toLowerCase())}`, s: `${money(bestCh[1].v / bestCh[1].n, me.currency)} average lifetime value`, go: shareSheet });
    const recent = all.filter((b) => !b.is_block && b.status !== "cancelled" && +new Date(b.created_at || b.starts_at) > Date.now() - 30 * MS_D);
    const mix = {}; recent.forEach((b) => { const k = b.channel || "web"; const m = mix[k] = mix[k] || { n: 0, v: 0 }; m.n++; m.v += Number(b.amount) || 0; });
    const mixRows = Object.entries(mix).sort((a, z) => z[1].n - a[1].n), maxN = Math.max(1, ...mixRows.map(([, m]) => m.n));
    const row = (c) => `<button class="person" data-ph="${esc(c.phone)}" data-q="${esc((c.name + " " + c.phone + " " + c.tags.join(" ")).toLowerCase())}">${pav(c)}
      <span class="pmain"><b>${esc(c.name)}${c.seg.vip ? ` <span class="vip">✦</span>` : ""}</b><small>${c.visits} visit${c.visits === 1 ? "" : "s"}${c.since != null ? ` · ${c.since ? `${c.since}d ago` : "today"}` : ""} · ${CH_ICON[c.topCh] || "•"} ${esc(CHANNELS[c.topCh] || c.topCh)}${c.consent ? " · 💬" : ""}</small>
      ${c.nba ? `<em class="nba ${c.nba.k ? "act" : ""}">${c.nba.i} ${esc(c.nba.l)}</em>` : ""}</span>
      <span class="pscore" style="--p:${c.score}"><i>${c.score}</i></span></button>`;
    const html = `
      <div class="crm-hero"><div class="glow"></div>
        <span class="tiny kick">Your ${esc(skin.clients.toLowerCase())}</span>
        <b class="big">${list.length}</b>
        <div class="crm-hero-row"><span><b>${count("optin")}</b>opted in</span><span><b>${money(ltv, me.currency)}</b>lifetime value</span><span><b>${count("regular")}</b>regulars</span></div>
      </div>
      ${ins.length ? `<div class="insights">${ins.map((x, i) => `<button class="ins" data-ins="${i}"><i>${x.i}</i><b>${x.h}</b><small>${esc(x.s)}</small></button>`).join("")}</div>` : ""}
      ${list.length > 4 ? `<input class="input" id="csearch" type="search" placeholder="Search name, number or tag" autocomplete="off">` : ""}
      <div class="segs">${SEGS.filter(([k]) => k === "all" || count(k) || st.seg === k).map(([k, l]) => `<button class="${st.seg === k ? "on" : ""}" data-seg="${k}">${l} <small>${count(k)}</small></button>`).join("")}${st.seg === "big" ? `<button class="on" data-seg="big">💎 Top spenders <small>${count("big")}</small></button>` : ""}</div>
      <div class="plist">${shown.length ? shown.map(row).join("") : `<div class="card empty">${list.length ? "Nobody in this group yet." : `Your ${esc(skin.clients.toLowerCase())} appear here after their first booking.`}</div>`}</div>
      ${mixRows.length ? `<div class="card stack"><div class="row between"><h3>Where bookings come from</h3><span class="tiny faint">Last 30 days</span></div>
        ${mixRows.map(([k, m]) => `<div class="mix"><span class="mix-l">${CH_ICON[k] || "•"} ${esc(CHANNELS[k] || k)}</span><div class="mix-bar"><i style="width:${Math.round(m.n / maxN * 100)}%"></i></div><span class="mix-n">${m.n}</span><span class="mix-v">${money(m.v, me.currency)}</span></div>`).join("")}</div>` : ""}`;
    return { html, bind: (root) => {
      root.querySelectorAll("[data-ins]").forEach((b) => b.onclick = () => ins[+b.dataset.ins].go());
      root.querySelectorAll("[data-seg]").forEach((b) => b.onclick = () => { st.seg = b.dataset.seg; draw(); });
      root.querySelectorAll("[data-ph]").forEach((b) => b.onclick = () => profile(list.find((c) => c.phone === b.dataset.ph), list));
      const cs = root.querySelector("#csearch"); if (cs) cs.oninput = () => { const q = cs.value.trim().toLowerCase(), qd = digits(q);
        root.querySelectorAll(".person").forEach((c) => c.hidden = !!q && !(c.dataset.q.includes(q) || (qd && c.dataset.q.includes(qd)))); };
    } };
  }

  function profile(c, list) {
    const u = usual(c), top = (o) => Object.entries(o).sort((a, z) => z[1] - a[1])[0], wd = top(c.wd), mn = top(c.mins);
    const stLabel = { completed: "✓", no_show: "✕", confirmed: "📅", held: "⏳" };
    const tl = [...c.bookings.map((b) => ({ t: +new Date(b.starts_at), i: stLabel[b.status] || "•", h: `${(svcMap()[b.service_id] || {}).name || "Booking"}${b.status === "no_show" ? " · no-show" : +new Date(b.starts_at) > Date.now() ? " · upcoming" : ""}`, v: Number(b.amount) ? money(b.amount, me.currency) : "" })),
      ...c.msgs.map((m) => ({ t: +new Date(m.sent_at), i: "💬", h: `${KIND[m.kind] || m.kind} sent`, v: "" }))].sort((a, z) => z.t - a.t).slice(0, 14);
    const SUGG = ["VIP", "Regular", "Prefers mornings", "Sensitive skin", "Bridal", "Corporate", "Kids", "Walk-in"];
    const html = () => `<div class="pf-head">${pav(c, "lg")}<div style="min-width:0;flex:1"><h3>${esc(c.name)}</h3><div class="tiny faint">+${esc(c.phone)} · first came via ${CH_ICON[c.topCh] || ""} ${esc(CHANNELS[c.topCh] || c.topCh)}</div></div>
        <span class="pscore lg" style="--p:${c.score}"><i>${c.score}</i><small>value</small></span></div>
      <div class="pf-tags">${c.tags.map((t) => `<button class="tagx" data-rmtag="${esc(t)}">${esc(t)} <span aria-hidden="true">✕</span></button>`).join("")}<button class="tagx add" id="addtag">＋ Tag</button></div>
      <div class="pf-add" id="tagbox" hidden><input class="input" id="tagin" placeholder="Type a tag" maxlength="24"><div class="chips">${SUGG.filter((t) => !c.tags.includes(t)).map((t) => `<button class="chipb sm" data-sug="${esc(t)}">${esc(t)}</button>`).join("")}</div></div>
      <div class="pf-stats"><div><b>${c.visits}</b><small>visits</small></div><div><b>${money(c.spent, me.currency)}</b><small>lifetime</small></div><div><b>${c.every ? c.every + "d" : "—"}</b><small>comes every</small></div><div><b>${c.noshow}</b><small>no-shows</small></div></div>
      ${c.visits ? `<p class="small muted">Usually ${u.svc ? `<b>${esc(u.svc.name)}</b>` : "books"}${wd ? ` on ${WEEKDAYS[+wd[0]]}s` : ""}${mn ? ` around ${esc(fmtTime(keyToUtc(todayIn(tz), +mn[0], tz), tz))}` : ""}.</p>` : ""}
      ${c.nba && c.nba.k ? `<button class="brief-do hot" id="nba"><i>${c.nba.i}</i><span><b>${esc(c.nba.a)}</b><small>${esc(c.nba.l)}</small></span><em>→</em></button>` : ""}
      <div class="row" style="gap:8px"><a class="btn wa" style="flex:1" id="pwa" target="_blank" rel="noopener" href="${waLink(c.phone, `Hi ${firstName(c.name)}! `)}">WhatsApp</a><button class="btn ghost" style="flex:1" id="prb">↻ Book again</button></div>
      <label class="f"><span>Private note</span><textarea class="input" id="pn" rows="2" maxlength="2000" placeholder="Preferences, allergies, what they love…">${esc(c.note || "")}</textarea></label>
      <label class="f"><span>Birthday</span><input class="input" type="date" id="pbd" value="${esc(c.birthday || "")}"></label>
      <button class="chrow ${c.consent ? "on" : ""}" id="pcs"><i>💬</i><span><b>Offers on WhatsApp</b><small>${c.consent ? `Opted in${c.source ? ` via ${esc(SRC[c.source] || c.source)}` : ""}` : "Not opted in — service messages only"}</small></span><em class="tog"></em></button>
      <h3>Timeline</h3>
      <div class="tl">${tl.length ? tl.map((x) => `<div class="tl-i"><i>${x.i}</i><span><b>${esc(x.h)}</b><small>${esc(fmtDate(x.t, tz, { day: "numeric", month: "short", year: "numeric" }))}</small></span>${x.v ? `<em>${esc(x.v)}</em>` : ""}</div>`).join("") : `<p class="small faint">Nothing yet.</p>`}</div>
      <div class="row" style="gap:8px;justify-content:center"><button class="btn sm ghost" id="pexp">Export their data</button><button class="btn sm ghost" style="color:var(--rose)" id="pdel">Forget this person</button></div>`;
    const s = sheet(`<div id="pf">${html()}</div>`, { onClose: () => draw() });
    const save = async (patch) => { try { const row = await api.saveClient(c.phone, { name: c.name.slice(0, 80), ...patch }); Object.assign(c, { tags: row.tags || c.tags }); } catch (e) { toast(errMsg(e)); } };
    const bind = () => { const el = s.el;
      const re = () => { el.querySelector("#pf").innerHTML = html(); bind(); };
      el.querySelectorAll("[data-rmtag]").forEach((b) => b.onclick = async () => { c.tags = c.tags.filter((t) => t !== b.dataset.rmtag); await save({ tags: c.tags }); re(); });
      const addTag = async (t) => { t = t.trim().slice(0, 24); if (!t || c.tags.includes(t)) return; c.tags = [...c.tags, t]; await save({ tags: c.tags }); re(); };
      el.querySelector("#addtag").onclick = () => { const b = el.querySelector("#tagbox"); b.hidden = !b.hidden; if (!b.hidden) el.querySelector("#tagin").focus(); };
      el.querySelector("#tagin").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); addTag(e.target.value); } };
      el.querySelectorAll("[data-sug]").forEach((b) => b.onclick = () => addTag(b.dataset.sug));
      const nba = el.querySelector("#nba"); if (nba) nba.onclick = () => { const J = JOURNEYS.find((j) => j[0] === c.nba.k);
        if (J && J[4] && !c.consent) return toast(`${firstName(c.name)} hasn't opted in to offers yet`);
        const text = crmText(c.nba.k, c); window.open(waLink(c.phone, text), "_blank", "noopener"); api.logMessage({ client_phone: c.phone, kind: c.nba.k }).catch(() => {}); c.msgs.push({ kind: c.nba.k, sent_at: new Date().toISOString() }); c.nba = nextBest(c); re(); };
      el.querySelector("#pwa").addEventListener("click", () => api.logMessage({ client_phone: c.phone, kind: "manual" }).catch(() => {}));
      el.querySelector("#prb").onclick = () => { s.close(); rebook(c); };
      el.querySelector("#pn").onchange = (e) => { c.note = e.target.value; save({ note: c.note || null }).then(() => toast("Note saved")); };
      el.querySelector("#pbd").onchange = (e) => { c.birthday = e.target.value; c.bday = bdayIn(c.birthday); save({ birthday: c.birthday || null }).then(() => toast("Birthday saved")); };
      el.querySelector("#pcs").onclick = async () => { c.consent = !c.consent; c.source = c.consent ? "owner" : c.source;
        await save({ consent_marketing: c.consent, consent_at: c.consent ? new Date().toISOString() : null, consent_source: c.consent ? "owner" : null }); re(); };
      el.querySelector("#pexp").onclick = () => { const data = JSON.stringify({ name: c.name, phone: c.phone, tags: c.tags, note: c.note, birthday: c.birthday, consent: c.consent, bookings: c.bookings.map((b) => ({ service: (svcMap()[b.service_id] || {}).name, starts_at: b.starts_at, status: b.status, amount: b.amount, paid: b.paid })), messages: c.msgs }, null, 2);
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.download = `slot-${digits(c.phone)}.json`; document.body.appendChild(a); a.click(); a.remove(); toast("Data exported"); };
      el.querySelector("#pdel").onclick = () => { const k = sheet(`<h3>Forget ${esc(c.name)}?</h3><p class="muted">Their profile, notes, tags and message history are deleted, and their name and number are wiped from past bookings. Your revenue numbers stay. This can't be undone.</p>
          <button class="btn block" style="background:var(--rose);color:#fff" id="fy">Forget permanently</button><button class="btn block ghost" id="fn">Keep</button>`);
        k.el.querySelector("#fn").onclick = () => k.close();
        k.el.querySelector("#fy").onclick = async () => { try { await api.forgetClient(c.phone); k.close(); s.close(); toast("Forgotten"); } catch (e) { toast(errMsg(e)); } }; };
    };
    bind();
  }

  function autopilotView(list) {
    const cfg = crmCfg(), total = JOURNEYS.reduce((a, [k]) => a + (cfg.journeys[k] ? ready(list, k).go.length : 0), 0);
    const html = `<div class="crm-hero auto"><div class="glow"></div><span class="tiny kick">Autopilot</span>
        <b class="big">${total} ready</b><p class="small" style="opacity:.85">Slot watches every visit and lines up the right WhatsApp message at the right moment. One tap each, until your WhatsApp Business number is connected — then it sends by itself.</p></div>
      <div class="jlist">${JOURNEYS.map(([k, i, l, d, mk]) => { const on = cfg.journeys[k], r = ready(list, k);
        return `<div class="jrow ${on ? "on" : ""}"><i>${i}</i><span><b>${l}</b><small>${d}${mk ? " · opted-in only" : ""}</small></span>
          ${on && r.go.length ? `<button class="btn xs amber" data-jrun="${k}">${r.go.length} ready</button>` : on ? `<span class="tiny faint">All done</span>` : ""}
          <button class="jtog" data-jtog="${k}" aria-label="${on ? "Turn off" : "Turn on"} ${l}"><em class="tog ${on ? "on" : ""}"></em></button></div>`; }).join("")}
        <div class="jrow on"><i>⚡</i><span><b>Last-minute slots</b><small>Offer today's gaps to your regulars</small></span><button class="btn xs ghost" id="jgaps">Open</button></div></div>
      <div class="card stack"><h3>Personal touches</h3>
        <label class="f"><span>Google review link</span><input class="input" id="rvu" value="${esc(cfg.review_url)}" placeholder="https://g.page/r/…/review" inputmode="url" autocapitalize="off"></label>
        <label class="f"><span>Birthday gift</span><input class="input" id="bdo" value="${esc(cfg.bday_offer)}" placeholder="10% off" maxlength="60"></label>
        <p class="tiny faint">Win-back and birthday messages only go to people who said yes to offers — at booking, by tapping your Slot tag, or in person.</p></div>`;
    const saveCfg = async (patch) => { me.crm = { ...(me.crm || {}), ...patch }; try { await api.saveCrm(me.crm); } catch (e) { toast(errMsg(e)); } };
    return { html, bind: (root) => {
      root.querySelectorAll("[data-jrun]").forEach((b) => b.onclick = () => runJourney(b.dataset.jrun, list));
      root.querySelectorAll("[data-jtog]").forEach((b) => b.onclick = async () => { const j = { ...crmCfg().journeys }; j[b.dataset.jtog] = !j[b.dataset.jtog]; await saveCfg({ journeys: j }); draw(); });
      root.querySelector("#jgaps").onclick = boost;
      root.querySelector("#rvu").onchange = (e) => saveCfg({ review_url: e.target.value.trim() }).then(() => toast("Saved"));
      root.querySelector("#bdo").onchange = (e) => saveCfg({ bday_offer: e.target.value.trim() }).then(() => toast("Saved"));
    } };
  }

  // Smart writer: goal × language × tone. Placeholders {first} and {link} are filled per person.
  const WRITE = {
    en: {
      fill: ["Hi {first}! 🌿 A few spots just opened at {biz} this week{slots}. Would love to see you — grab one here: {link}", "{first}, open slots this week{slots} ⚡ Book: {link}", "Dear {first}, a handful of appointments have just opened at {biz} this week{slots}. Reserve yours: {link}"],
      new: ["Hi {first}! Something new at {biz}: {x} ✨ You're one of the first to hear. Book it here: {link}", "New at {biz}: {x} ✨ Book: {link}", "Dear {first}, we're delighted to introduce {x} at {biz}. Reserve an early spot: {link}"],
      offer: ["Hi {first}! A little treat for you: {x} at {biz} this week 💛 Book: {link}", "{x} this week only ⚡ {link}", "Dear {first}, as one of our valued clients, enjoy {x} this week. Reserve: {link}"],
      festive: ["Happy {x}, {first}! ✨ Wishing you and your family a joyful celebration from all of us at {biz}. Get festive-ready: {link}", "Happy {x}, {first}! ✨ Festive slots: {link}", "Warm {x} wishes, {first}. Our festive appointments are now open: {link}"],
      back: ["Hi {first}, it's been a while and we miss you at {biz} 💛 Come see us this week: {link}", "Miss you, {first}! 💛 Book: {link}", "Dear {first}, we'd love to welcome you back to {biz}. Your next visit is a tap away: {link}"],
    },
    ar: {
      fill: ["مرحباً {first}! 🌿 عندنا مواعيد متاحة هذا الأسبوع في {biz}{slots}. احجز موعدك من هنا: {link}"],
      new: ["مرحباً {first}! جديد في {biz}: {x} ✨ احجز الآن: {link}"],
      offer: ["مرحباً {first}! هدية صغيرة لك: {x} في {biz} هذا الأسبوع 💛 احجز: {link}"],
      festive: ["كل عام وأنتم بخير يا {first}! ✨ بمناسبة {x}، يتمنى لكم {biz} أياماً سعيدة. احجز موعدك: {link}"],
      back: ["مرحباً {first}، اشتقنا لك في {biz} 💛 تعال هذا الأسبوع: {link}"],
    },
    hi: {
      fill: ["नमस्ते {first}! 🌿 इस हफ़्ते {biz} में कुछ स्लॉट खाली हैं{slots}। अभी बुक करें: {link}"],
      new: ["नमस्ते {first}! {biz} में नया: {x} ✨ बुक करें: {link}"],
      offer: ["नमस्ते {first}! आपके लिए खास: इस हफ़्ते {x} 💛 बुक करें: {link}"],
      festive: ["{x} की हार्दिक शुभकामनाएँ, {first}! ✨ {biz} की ओर से। त्योहार के लिए बुक करें: {link}"],
      back: ["नमस्ते {first}, {biz} में आपकी याद आई 💛 इस हफ़्ते आइए: {link}"],
    },
  };
  const GOALS = [["fill", "⚡", "Fill this week", ""], ["new", "✨", "New service", "e.g. Keratin treatment"], ["offer", "🏷", "Special offer", "e.g. 20% off facials"], ["festive", "🌙", "Festive greeting", "e.g. Eid, Diwali, Christmas"], ["back", "💌", "Bring people back", ""]];
  const AUD = [["optin", "Everyone opted in"], ["vip", "VIPs"], ["regular", "Regulars"], ["lapsed", "Lapsed"], ["newbie", "New"]];
  const fillIn = (body, c) => body.replace(/\{first\}/g, firstName(c.name)).replace(/\{link\}/g, link);

  async function campaignsView(list) {
    const camps = await api.campaigns();
    const res = (cp) => { const sent = list.flatMap((c) => c.msgs.filter((m) => m.campaign_id === cp.id).map((m) => ({ c, t: +new Date(m.sent_at) })));
      const booked = sent.flatMap(({ c, t }) => c.bookings.filter((b) => { const bt = +new Date(b.created_at || b.starts_at); return bt > t && bt < t + 7 * MS_D; }));
      return { sent: sent.length, booked: booked.length, rev: booked.reduce((a, b) => a + (Number(b.amount) || 0), 0) }; };
    const html = `<div class="crm-hero camp"><div class="glow"></div><span class="tiny kick">Campaigns</span><b class="big">WhatsApp, written for you</b>
        <p class="small" style="opacity:.85">Pick a goal and who it's for. Slot writes it in English, Arabic or Hindi and tracks every booking it brings back.</p>
        <button class="liquid-btn block" id="newc"><span>✨ New campaign</span></button></div>
      ${camps.length ? camps.map((cp) => { const r = res(cp); return `<div class="card stack camp-card"><div class="row between"><b>${esc(cp.name)}</b><span class="tiny faint">${esc(fmtDate(cp.created_at, tz, { day: "numeric", month: "short" }))}</span></div>
        <div class="bub me" dir="auto">${esc(fillIn(cp.body, { name: "Aisha" }))}</div>
        <div class="camp-stats"><div><b>${r.sent}</b><small>sent</small></div><div><b>${r.booked}</b><small>booked</small></div><div><b>${money(r.rev, me.currency)}</b><small>revenue</small></div><div><b>${r.sent ? Math.round(r.booked / r.sent * 100) : 0}%</b><small>conversion</small></div></div></div>`; }).join("")
        : `<div class="card empty">No campaigns yet. Your first one takes about 20 seconds.</div>`}`;
    return { html, bind: (root) => { root.querySelector("#newc").onclick = () => composer(list); } };
  }

  async function composer(list) {
    const open = await nextOpen();
    const slotsTxt = open.slots.length ? ` (${open.when}: ${open.slots.slice(0, 4).map((x) => fmtTime(x.start, tz)).join(", ")})` : "";
    const cs = { goal: "fill", aud: "optin", lang: WRITE[LANG] ? LANG : "en", tone: 0, x: "", edited: false };
    const pool = () => list.filter((c) => c.consent && (cs.aud === "optin" || c.seg[cs.aud]));
    const write = () => { const set = WRITE[cs.lang][cs.goal], g = GOALS.find((x) => x[0] === cs.goal);
      const x = cs.x || (cs.goal === "festive" ? (cs.lang === "ar" ? "العيد" : cs.lang === "hi" ? "दिवाली" : "Eid") : cs.goal === "offer" ? "10% off" : cs.goal === "new" ? "a new treatment" : "");
      return set[cs.tone % set.length].replace(/\{biz\}/g, me.display_name).replace(/\{slots\}/g, cs.goal === "fill" ? slotsTxt : "").replace(/\{x\}/g, x) || g[2]; };
    cs.body = write();
    const s = sheet(`<h3>New campaign</h3><div id="cz"></div>`);
    const draw2 = () => { const g = GOALS.find((x) => x[0] === cs.goal), n = pool().length;
      s.el.querySelector("#cz").innerHTML = `
        <div class="onb-q">Goal</div><div class="goalgrid">${GOALS.map(([k, i, l]) => `<button class="${cs.goal === k ? "on" : ""}" data-g="${k}"><i>${i}</i>${l}</button>`).join("")}</div>
        ${g[3] ? `<label class="f"><span>${cs.goal === "festive" ? "Which festival?" : cs.goal === "offer" ? "What's the offer?" : "What's new?"}</span><input class="input" id="cx" value="${esc(cs.x)}" placeholder="${esc(g[3])}" maxlength="60"></label>` : ""}
        <div class="onb-q">Who gets it</div><div class="chips">${AUD.map(([k, l]) => { const m = list.filter((c) => c.consent && (k === "optin" || c.seg[k])).length; return `<button class="chipb sm ${cs.aud === k ? "on" : ""}" data-a="${k}">${l} · ${m}</button>`; }).join("")}</div>
        <div class="row between"><div class="chips">${[["en", "English"], ["ar", "عربي"], ["hi", "हिंदी"]].map(([k, l]) => `<button class="chipb sm ${cs.lang === k ? "on" : ""}" data-l="${k}">${l}</button>`).join("")}</div>
          <button class="btn xs ghost" id="cre">✨ Rewrite</button></div>
        <div class="phone-prev"><div class="bub me" dir="auto" id="cprev">${esc(fillIn(cs.body, list.find((c) => c.consent) || { name: "Aisha" }))}</div></div>
        <label class="f"><span>Edit the message · {first} becomes each name</span><textarea class="input" id="cb" rows="4" maxlength="900" dir="auto">${esc(cs.body)}</textarea></label>
        <button class="liquid-btn block" id="cgo" ${n ? "" : "disabled"}><span>${n ? `Send to ${n} ${n === 1 ? "person" : "people"}` : "Nobody in this group has opted in yet"}</span></button>
        <button class="btn block ghost" id="cst">Post it to my WhatsApp Status</button>
        <p class="tiny faint">Only people who opted in to offers get campaigns. Grow the list with the consent box on your booking page and a Slot tag at your door.</p>`;
      const el = s.el, regen = () => { if (!cs.edited) cs.body = write(); draw2(); };
      el.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => { cs.goal = b.dataset.g; cs.x = ""; cs.tone = 0; cs.edited = false; regen(); });
      el.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => { cs.aud = b.dataset.a; draw2(); });
      el.querySelectorAll("[data-l]").forEach((b) => b.onclick = () => { cs.lang = b.dataset.l; cs.tone = 0; cs.edited = false; regen(); });
      const cx = el.querySelector("#cx"); if (cx) cx.onchange = () => { cs.x = cx.value.trim(); cs.edited = false; regen(); };
      el.querySelector("#cre").onclick = () => { cs.tone++; cs.edited = false; regen(); };
      el.querySelector("#cb").oninput = (e) => { cs.body = e.target.value; cs.edited = true; el.querySelector("#cprev").textContent = fillIn(cs.body, list.find((c) => c.consent) || { name: "Aisha" }); };
      el.querySelector("#cst").onclick = () => window.open(waShare(cs.body.replace(/\{first\}[,!]?\s*/g, "").replace(/\{link\}/g, link)), "_blank", "noopener");
      el.querySelector("#cgo").onclick = async () => { const people = pool(); if (!people.length || cs.body.trim().length < 5) return;
        const name = `${g[2]}${cs.x ? `: ${cs.x}` : ""}`.slice(0, 80);
        try { const cp = await api.addCampaign({ name, segment: cs.aud, body: cs.body.trim() }); s.close();
          sendList(`📣 ${name}`, `${people.length} ${people.length === 1 ? "person" : "people"} · each message is personalised`, people.map((c) => ({ c, text: fillIn(cs.body, c) })), "campaign", cp.id);
        } catch (e) { toast(errMsg(e)); } };
    };
    draw2();
  }

  function deskTag(link_) {
    const c = deskPoster(me, link_), x = c.getContext("2d");
    x.fillStyle = "#0F3D33"; x.fillRect(0, 120, 1240, 70); x.fillStyle = "#FFB547"; x.font = `700 46px ${FONT_B}`; x.textAlign = "left"; x.fillText("TAP OR SCAN", 100, 170);
    x.fillStyle = "#F5F1E8"; x.fillRect(0, 1395, 1240, 140); x.textAlign = "center"; x.fillStyle = "#10201C"; x.font = `700 54px ${FONT_D}`; x.fillText("Check in · Join our VIP list · Book", 620, 1440);
    x.font = `500 38px ${FONT_B}`; x.fillStyle = "#4A5A55"; x.fillText("Tap your phone here or point your camera at the code", 620, 1510);
    return c;
  }
  async function writeNfc(url) {
    if (!("NDEFReader" in window)) {
      const s = sheet(`<h3>Write an NFC sticker</h3><ol class="steps small">
        <li>Get blank <b>NTAG215</b> NFC stickers — any online shop, about a dirham each.</li>
        <li><b>iPhone:</b> install the free <b>NFC Tools</b> app → Write → Add a record → URL → paste your tag link.</li>
        <li><b>Android:</b> open Slot in Chrome and tap “Write NFC sticker” again — Slot writes it for you.</li>
        <li>Hold the phone to the sticker. Stick it on your door, desk or mirror.</li></ol>
        <div class="liveurl" style="color:var(--ink)">${esc(url.replace(/^https?:\/\//, ""))}</div><button class="btn block" id="cpl">Copy tag link</button>`);
      s.el.querySelector("#cpl").onclick = () => copy(url, "Tag link copied"); return;
    }
    const s = sheet(`<div class="tap-orb big"><span></span><span></span><span></span><b>📶</b></div><h3 style="text-align:center">Hold a blank sticker to the back of your phone</h3>`);
    try { await new NDEFReader().write({ records: [{ recordType: "url", data: url }] }); s.close(); toast("Sticker ready ✓ Tap it to test"); } catch (e) { s.close(); toast("Couldn't write the sticker: " + (e.message || e)); }
  }
  function tapView(list) {
    const url = tagLink(), joined = list.filter((c) => ["nfc", "qr"].includes(c.source)).length, opted = list.filter((c) => c.consent).length;
    const html = `<div class="crm-hero tap"><div class="glow"></div>
        <div class="tap-orb"><span></span><span></span><span></span><b>📶</b></div>
        <b class="big" style="font-size:26px">Tap. Check in. Come back.</b>
        <p class="small" style="opacity:.85">A Slot tag at your door, desk or mirror. Customers tap with their phone — or scan the QR — to check in, join your VIP list, or book their next visit before they leave.</p></div>
      <div class="pf-stats three"><div><b>${joined}</b><small>joined by tap</small></div><div><b>${opted}</b><small>on your VIP list</small></div><div><b>${list.length ? Math.round(opted / list.length * 100) : 0}%</b><small>opted in</small></div></div>
      <div class="card stack"><h3>Get your tag</h3>
        <div class="liveurl" style="color:var(--ink)">${esc(url.replace(/^https?:\/\//, ""))}</div>
        <div class="chgrid two"><button id="tprint"><i>🧾</i><b>Print QR tag</b><small>A4 poster for the desk</small></button><button id="tnfc"><i>📶</i><b>Write NFC sticker</b><small>Tap-to-open, no app</small></button>
          <button id="tcopy"><i>🔗</i><b>Copy tag link</b><small>For any NFC or QR maker</small></button><a id="ttry" href="${esc(url)}" target="_blank" rel="noopener"><i>👆</i><b>Try it</b><small>See what customers see</small></a></div></div>
      <div class="card stack"><h3>What happens when they tap</h3><ol class="steps small">
        <li><b>Check in</b> — their pass opens and you get a WhatsApp "I'm here".</li>
        <li><b>Join the VIP list</b> — name, number and a clear yes to offers. Saved to People with the date and source.</li>
        <li><b>Book again</b> — the next visit, locked before they walk out.</li></ol></div>`;
    return { html, bind: (root) => {
      root.querySelector("#tprint").onclick = () => imageSheet(deskTag(url), "Your Slot tag", `slot-${me.handle}-tag.png`, "");
      root.querySelector("#tnfc").onclick = () => writeNfc(url);
      root.querySelector("#tcopy").onclick = () => copy(url, "Tag link copied");
    } };
  }

  // ================= Club builder (owner) =================
  const clubOf = () => me.club && me.club.on ? me.club : null;
  const saveClubCfg = async (club) => { me.club = club; try { await api.saveClub(club); } catch (e) { toast(errMsg(e)); } };
  async function clubData() {
    const [{ list }, L, reds] = await Promise.all([buildPeople(), api.clubLedger(), api.redemptions()]);
    const by = {}; L.forEach((l) => { const m = by[l.phone] = by[l.phone] || { pts: 0, tp: 0, cash: 0, stamps: 0, hist: [] }; const d = Number(l.delta);
      if (l.unit === "pts") { m.pts += d; if (d > 0 && +new Date(l.created_at) > Date.now() - 365 * MS_D) m.tp += d; } else if (l.unit === "cash") m.cash += d; else m.stamps += d; m.hist.push(l); });
    const names = Object.fromEntries(list.map((c) => [c.phone, c]));
    const members = [...new Set([...list.map((c) => c.phone), ...Object.keys(by)])].map((ph) => { const c = names[ph] || { phone: ph, name: "+" + ph }, m = by[ph] || { pts: 0, tp: 0, cash: 0, stamps: 0, hist: [] };
      return { ...m, phone: ph, name: c.name, c, plan: c.profile && c.profile.club_plan && (!c.profile.plan_until || c.profile.plan_until >= todayIn(tz)) ? c.profile.club_plan : null, plan_until: c.profile && c.profile.plan_until }; });
    members.sort((a, z) => z.tp - a.tp || z.pts - a.pts);
    return { members, reds, names };
  }
  const cardData = (club, m) => ({ club, biz: me.display_name, name: m.name, points: m.pts, tp: m.tp, cash: m.cash, stamps: m.stamps, plan: m.plan });

  async function clubView() {
    const club = clubOf();
    if (!club) {
      const rec = RECIPE_FOR[me.skin] || "rewards";
      const html = `<div class="crm-hero club"><div class="glow"></div><span class="tiny kick">Club</span><b class="big" style="font-size:30px">Every customer is a member</b>
          <p class="small" style="opacity:.85">Build your own membership economy from bricks — points, tiers, rewards, stamp cards, monthly plans, a prepaid wallet, referrals. Customers carry a beautiful card on their Slot Pass and earn every time they come.</p>
          <div class="card-fan">${[3, 2, 1, 0].map((i) => clubCardHtml({ club: { ...defaultClub(me, "everything"), name: `${firstName(me.display_name)} Club` }, biz: me.display_name, name: ["Aisha R.", "Omar K.", "Sara M.", "You"][i], points: [12450, 4820, 1640, 320][3 - i] || 0, tp: [0, 1200, 3400, 9000][i] }, "fan f" + i)).join("")}</div></div>
        <h3>Start from a recipe</h3>
        <div class="recipes">${CLUB_RECIPES.map(([k, n, l, br]) => `<button class="recipe ${k === rec ? "rec" : ""}" data-rec="${k}">${k === rec ? `<span class="pill amber">Best for you</span>` : ""}<b>${n}</b><small>${l}</small>
          <span class="rbricks">${br.map((b) => `<i title="${esc((CLUB_BRICKS.find((x) => x[0] === b) || [])[2])}">${(CLUB_BRICKS.find((x) => x[0] === b) || [])[1]}</i>`).join("")}</span></button>`).join("")}</div>
        <p class="tiny faint">You can switch any brick on or off later, rename tiers and change every number.</p>`;
      return { html, bind: (root) => root.querySelectorAll("[data-rec]").forEach((b) => b.onclick = async () => { await saveClubCfg(defaultClub(me, b.dataset.rec)); toast(`${me.club.name} is live ✦`); draw(); }) };
    }
    const { members, reds, names } = await clubData();
    const out = members.reduce((a, m) => a + Math.max(0, m.pts), 0), wallet = members.reduce((a, m) => a + Math.max(0, m.cash), 0), T = tierOf(club, 0);
    const tierCount = (T.list || []).map((t, i) => members.filter((m) => tierOf(club, m.tp).idx === i).length);
    const top = members.slice(0, 12);
    const html = `
      <div class="club-stage"><div class="card-fan live">${(T.list && T.list.length ? T.list.slice(0, 4) : [{ min: 0 }]).map((t, i, a) => clubCardHtml({ club, biz: me.display_name, name: t.name ? `${tierCount[i] || 0} member${tierCount[i] === 1 ? "" : "s"}` : club.name, points: t.min || 0, tp: t.min || 0 }, `fan f${a.length - 1 - i}`)).join("")}</div></div>
      <div class="pf-stats"><div><b>${members.length}</b><small>members</small></div><div><b>${Math.round(out).toLocaleString(LOCALE)}</b><small>points out</small></div><div><b>${reds.length}</b><small>to hand over</small></div><div><b>${money(wallet, me.currency)}</b><small>in wallets</small></div></div>
      ${reds.length ? `<div class="card stack"><div class="row between"><h3>Rewards to hand over</h3><span class="pill amber">${reds.length}</span></div>
        ${reds.map((r) => `<div class="qrow"><span class="code">${esc(r.code)}</span><span><b>${esc(r.title)}</b><small>${esc((names[r.phone] || {}).name || "+" + r.phone)} · ${esc(fmtDate(r.created_at, tz, { day: "numeric", month: "short" }))}</small></span><button class="btn sm" data-use="${esc(r.id)}">Given ✓</button></div>`).join("")}</div>` : ""}
      <div class="row between"><h3>Your bricks</h3><span class="tiny faint">Tap to tune · switch to snap on/off</span></div>
      <div class="bricks">${CLUB_BRICKS.map(([k, i, n, d]) => { const on = club[k] && club[k].on; return `<div class="brick ${on ? "on" : ""} b-${k}"><button class="brick-main" data-brick="${k}"><i>${i}</i><b>${n}</b><small>${esc(brickLine(club, k) || d)}</small></button>
        <button class="brick-tog" data-btog="${k}" aria-label="${on ? "Turn off" : "Turn on"} ${n}"><em class="tog ${on ? "on" : ""}"></em></button></div>`; }).join("")}</div>
      <div class="row between"><h3>Top members</h3><span class="tiny faint">Last 12 months</span></div>
      <div class="plist">${top.length ? top.map((m) => { const tt = tierOf(club, m.tp); return `<button class="person" data-mem="${esc(m.phone)}">${pav(m)}<span class="pmain"><b>${esc(m.name)}</b>
        <small>${club.points.on ? `${Math.floor(m.pts).toLocaleString(LOCALE)} pts` : ""}${club.stamps.on ? ` · ${m.stamps}/${club.stamps.every} stamps` : ""}${m.cash > 0 ? ` · ${money(m.cash, me.currency)} wallet` : ""}${m.plan ? ` · ♛ ${esc(m.plan)}` : ""}</small></span>
        ${tt.tier ? `<span class="tierchip t${Math.min(3, tt.idx)}">${esc(tt.tier.name)}</span>` : ""}</button>`; }).join("") : `<div class="card empty">Members appear after their first visit.</div>`}</div>
      <div class="card stack"><label class="f"><span>Club name</span><input class="input" id="cname" value="${esc(club.name)}" maxlength="40"></label>
        <p class="tiny faint">Points are added automatically when you mark a visit done. Every customer with a WhatsApp number is a member — no forms, no app.</p>
        <button class="btn sm ghost" id="coff" style="align-self:flex-start;color:var(--rose)">Pause the club</button></div>`;
    return { html, bind: (root) => {
      root.querySelectorAll("[data-use]").forEach((b) => b.onclick = async () => { await api.useRedemption(b.dataset.use); toast("Marked as given"); draw(); });
      root.querySelectorAll("[data-btog]").forEach((b) => b.onclick = async () => { const k = b.dataset.btog, c = structuredClone(club); c[k] = { ...(defaultClub(me, "everything")[k]), ...(c[k] || {}), on: !(c[k] && c[k].on) }; await saveClubCfg(c); draw(); });
      root.querySelectorAll("[data-brick]").forEach((b) => b.onclick = () => brickSheet(b.dataset.brick));
      root.querySelectorAll("[data-mem]").forEach((b) => b.onclick = () => memberSheet(members.find((m) => m.phone === b.dataset.mem)));
      root.querySelector("#cname").onchange = (e) => saveClubCfg({ ...club, name: e.target.value.trim().slice(0, 40) || club.name }).then(() => { toast("Saved"); draw(); });
      root.querySelector("#coff").onclick = async () => { await saveClubCfg({ ...club, on: false }); toast("Club paused. Points are kept."); draw(); };
      const fan = root.querySelector(".card-fan.live"); if (fan) fan.onclick = () => fan.appendChild(fan.firstElementChild);
    } };
  }
  function brickLine(c, k) { const b = c[k] || {}; if (!b.on) return "";
    const L = { points: () => `${b.rate} pt per ${me.currency}${b.welcome ? ` · ${b.welcome} welcome` : ""}`, tiers: () => (b.list || []).map((t) => t.name).join(" → "), rewards: () => `${(b.list || []).length} rewards`,
      offpeak: () => `${b.mult}× ${(b.days || []).map((d) => WEEKDAYS[d]).join(" ")} before ${fmtTime(keyToUtc(todayIn(tz), b.before, tz), tz)}`, stamps: () => `Every ${b.every}th: ${b.reward}`,
      plans: () => (b.list || []).map((p) => `${p.name} ${money(p.price, me.currency)}`).join(" · "), wallet: () => (b.packs || []).map((p) => `${money(p.pay, me.currency)}→${money(p.get, me.currency)}`).join(" · "),
      referral: () => `Friend gets ${b.give} · they get ${b.get}`, birthday: () => `${b.pts} pts`, circle: () => "Joined" }; return L[k] ? L[k]() : ""; }

  function brickSheet(k) {
    const club = structuredClone(me.club), b = club[k] = { ...(defaultClub(me, "everything")[k]), ...(club[k] || {}) }, B = CLUB_BRICKS.find((x) => x[0] === k);
    const num = (id, label, v, extra = "") => `<label class="f"><span>${label}</span><input class="input" id="${id}" type="number" inputmode="decimal" value="${esc(v)}" ${extra}></label>`;
    const forms = {
      points: () => `${num("b_rate", `Points per ${me.currency} spent`, b.rate, 'step="0.1" min="0" max="100"')}${num("b_wel", "Welcome bonus on first visit", b.welcome, 'min="0"')}
        <p class="tiny faint">A ${money(100, me.currency)} visit earns ${Math.floor(100 * b.rate)} points.</p>`,
      offpeak: () => `${num("b_mult", "Multiplier", b.mult, 'min="1" max="5" step="0.5"')}<div class="onb-q">On these days</div><div class="chips">${WEEKDAYS.map((d, i) => `<button class="chipb sm ${b.days.includes(i) ? "on" : ""}" data-day="${i}">${d}</button>`).join("")}</div>
        <label class="f"><span>Before</span><input class="input" id="b_before" type="time" value="${String(Math.floor(b.before / 60)).padStart(2, "0")}:${String(b.before % 60).padStart(2, "0")}"></label>
        <p class="tiny faint">Off-peak slots show a “${b.mult}× points” badge on your booking page — the nicest way to fill quiet hours without discounting.</p>`,
      stamps: () => `${num("b_every", "Visits to fill the card", b.every, 'min="2" max="20"')}<label class="f"><span>Reward</span><input class="input" id="b_rw" value="${esc(b.reward)}" maxlength="60"></label>`,
      referral: () => `${num("b_give", "Points for the new friend", b.give, 'min="0"')}${num("b_get", "Points for the member who invited", b.get, 'min="0"')}<p class="tiny faint">Members share their invite from their card. Add the points with one tap when the friend visits.</p>`,
      gifts: () => `<label class="f"><span>Amounts customers can choose</span><input class="input" id="b_amts" inputmode="decimal" value="${esc((b.amounts || []).join(", "))}"></label>
        <p class="tiny faint">A “Gift card” button appears on your booking page. Buyers pay you directly; tap “Paid” here and the card goes live. The receiver adds it to their wallet and spends it at the desk.</p>
        <div class="onb-q">Recent gift cards</div><div class="stack gifts-admin" id="gadm"><p class="tiny faint">Loading…</p></div>`,
      birthday: () => `${num("b_pts", "Birthday points", b.pts, 'min="0"')}<p class="tiny faint">Autopilot reminds you a week before; add the gift from their member card.</p>`,
      circle: () => `<p class="muted">Slot Circle links neighbourhood businesses into one economy: points earned at a salon can be spent at the café or the yoga studio next door. Each business keeps its own club; Slot settles between partners.</p>
        <p class="tiny faint">You're on the early list. Partners near you appear here as they join.</p>`,
      tiers: () => `<div class="stack" id="tl">${b.list.map((t, i) => `<div class="card stack ed" data-i="${i}"><div class="row" style="gap:8px"><span class="tierchip t${Math.min(3, i)}">${i + 1}</span><input class="input" data-f="name" value="${esc(t.name)}" maxlength="20" style="flex:1">
          <input class="input" data-f="min" type="number" value="${t.min}" style="width:96px" ${i ? "" : "readonly"} aria-label="Points needed"><button class="x" data-del="${i}" ${b.list.length < 2 ? "disabled" : ""} aria-label="Remove">✕</button></div>
          <textarea class="input" data-f="perks" rows="2" placeholder="One privilege per line">${esc(t.perks.join("\n"))}</textarea></div>`).join("")}</div>
        <button class="btn sm ghost" id="addi">＋ Add a tier</button><p class="tiny faint">Tiers use points earned in the last 12 months. Privileges show on the member card, and the tier shows on every ticket so you know who you're serving.</p>`,
      rewards: () => `<div class="stack" id="tl">${b.list.map((r, i) => `<div class="row ed" data-i="${i}" style="gap:6px"><input class="input" data-f="icon" value="${esc(r.icon || "🎁")}" style="width:52px;text-align:center"><input class="input" data-f="title" value="${esc(r.title)}" maxlength="60" style="flex:1">
          <input class="input" data-f="cost" type="number" value="${r.cost}" style="width:84px" aria-label="Points"><button class="x" data-del="${i}" aria-label="Remove">✕</button></div>`).join("")}</div><button class="btn sm ghost" id="addi">＋ Add a reward</button>`,
      plans: () => `<div class="stack" id="tl">${b.list.map((p, i) => `<div class="card stack ed" data-i="${i}"><div class="row" style="gap:6px"><input class="input" data-f="name" value="${esc(p.name)}" maxlength="24" style="flex:1"><input class="input" data-f="price" type="number" value="${p.price}" style="width:96px" aria-label="Price a month"><button class="x" data-del="${i}" aria-label="Remove">✕</button></div>
          <div class="row" style="gap:6px"><span class="small muted" style="flex:1">Sessions included a month (0 = unlimited)</span><input class="input" data-f="credits" type="number" value="${p.credits}" style="width:80px"></div>
          <textarea class="input" data-f="perks" rows="2" placeholder="One benefit per line">${esc(p.perks.join("\n"))}</textarea></div>`).join("")}</div><button class="btn sm ghost" id="addi">＋ Add a plan</button>
        <p class="tiny faint">Customers request a plan from their card. You activate it when they pay — automatic monthly billing arrives with Stripe.</p>`,
      wallet: () => `<div class="stack" id="tl">${b.packs.map((p, i) => `<div class="row ed" data-i="${i}" style="gap:6px"><span class="small">Pay</span><input class="input" data-f="pay" type="number" value="${p.pay}"><span class="small">get</span><input class="input" data-f="get" type="number" value="${p.get}"><button class="x" data-del="${i}" aria-label="Remove">✕</button></div>`).join("")}</div>
        <button class="btn sm ghost" id="addi">＋ Add a pack</button><p class="tiny faint">Prepaid money arrives today and brings clients back. Deduct it at the desk from their member card.</p>`,
    };
    const s = sheet(`<div class="row between"><h3>${B[1]} ${B[2]}</h3><button class="jtog" id="bon" aria-label="On or off"><em class="tog ${b.on ? "on" : ""}"></em></button></div><p class="small muted">${B[3]}</p><div id="bf" class="stack">${forms[k]()}</div><button class="liquid-btn block" id="bsave"><span>Save</span></button>`, { onClose: () => draw() });
    const el = s.el, rows = () => [...el.querySelectorAll(".ed")];
    if (k === "gifts") { const paint = async () => { const box = el.querySelector("#gadm"); if (!box) return; const list = (await api.gifts().catch(() => [])).slice(0, 12);
        box.innerHTML = list.length ? list.map((g) => `<div class="h-row"><span><b>${money(g.amount, g.currency || me.currency)} · ${esc(g.to_name)}</b><small>${esc(g.code)} · from ${esc(g.buyer_name)} · ${esc({ pending: "waiting for payment", active: "paid · not used yet", redeemed: "used", void: "cancelled" }[g.status] || g.status)}</small></span>
          ${g.status === "pending" ? `<button class="btn xs" data-gp="${g.id}">Paid</button><button class="btn xs ghost" data-gv="${g.id}">✕</button>` : ""}</div>`).join("") : `<p class="tiny faint">None yet. Share your booking page — the gift button is on it.</p>`;
        box.querySelectorAll("[data-gp]").forEach((x) => x.onclick = async () => { await api.setGift(x.dataset.gp, "active").catch((e) => toast(errMsg(e))); toast("Gift card is live ✓"); paint(); });
        box.querySelectorAll("[data-gv]").forEach((x) => x.onclick = async () => { await api.setGift(x.dataset.gv, "void").catch((e) => toast(errMsg(e))); paint(); }); };
      paint(); }
    const collect = () => {
      const v = (id) => el.querySelector("#" + id) && Number(el.querySelector("#" + id).value);
      if (k === "points") { b.rate = Math.max(0, Math.min(100, v("b_rate") || 0)); b.welcome = Math.max(0, v("b_wel") || 0); }
      if (k === "offpeak") { b.mult = Math.max(1, Math.min(5, v("b_mult") || 2)); const [h, m] = el.querySelector("#b_before").value.split(":").map(Number); b.before = h * 60 + (m || 0); }
      if (k === "stamps") { b.every = Math.max(2, Math.min(20, v("b_every") || 6)); b.reward = el.querySelector("#b_rw").value.trim() || "Free visit"; }
      if (k === "referral") { b.give = Math.max(0, v("b_give") || 0); b.get = Math.max(0, v("b_get") || 0); }
      if (k === "birthday") b.pts = Math.max(0, v("b_pts") || 0);
      if (k === "gifts") b.amounts = el.querySelector("#b_amts").value.split(/[,\s]+/).map(Number).filter((x) => x > 0 && x <= 100000).slice(0, 4);
      const f = (r, n) => r.querySelector(`[data-f=${n}]`).value;
      if (k === "tiers") b.list = rows().map((r, i) => ({ id: "t" + i, name: f(r, "name").trim() || `Tier ${i + 1}`, min: i ? Math.max(1, Number(f(r, "min")) || 0) : 0, perks: f(r, "perks").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 6) })).sort((a, z) => a.min - z.min);
      if (k === "rewards") b.list = rows().map((r, i) => ({ id: b.list[i] && b.list[i].id || "r" + Date.now() + i, icon: f(r, "icon").trim().slice(0, 4) || "🎁", title: f(r, "title").trim() || "Reward", cost: Math.max(1, Number(f(r, "cost")) || 100) }));
      if (k === "plans") b.list = rows().map((r, i) => ({ id: b.list[i] && b.list[i].id || "p" + Date.now() + i, name: f(r, "name").trim() || "Plan", price: Math.max(0, Number(f(r, "price")) || 0), credits: Math.max(0, Number(f(r, "credits")) || 0), perks: f(r, "perks").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 6) }));
      if (k === "wallet") b.packs = rows().map((r) => ({ pay: Math.max(1, Number(f(r, "pay")) || 0), get: Math.max(1, Number(f(r, "get")) || 0) }));
    };
    const redraw = () => { el.querySelector("#bf").innerHTML = forms[k](); wire(); };
    const wire = () => {
      el.querySelectorAll("[data-day]").forEach((x) => x.onclick = () => { collect(); const d = +x.dataset.day; b.days = b.days.includes(d) ? b.days.filter((y) => y !== d) : [...b.days, d].sort(); redraw(); });
      el.querySelectorAll("[data-del]").forEach((x) => x.onclick = () => { collect(); const arr = k === "wallet" ? b.packs : b.list; arr.splice(+x.dataset.del, 1); redraw(); });
      const ad = el.querySelector("#addi"); if (ad) ad.onclick = () => { collect();
        if (k === "tiers") b.list.push({ id: "t" + b.list.length, name: "New tier", min: (b.list[b.list.length - 1] || { min: 0 }).min * 2 || 1000, perks: [] });
        if (k === "rewards") b.list.push({ id: "r" + Date.now(), icon: "🎁", title: "", cost: 500 });
        if (k === "plans") b.list.push({ id: "p" + Date.now(), name: "", price: 0, credits: 4, perks: [] });
        if (k === "wallet") b.packs.push({ pay: 2000, get: 2400 });
        redraw(); };
    };
    wire();
    el.querySelector("#bon").onclick = () => { b.on = !b.on; el.querySelector("#bon .tog").classList.toggle("on", b.on); };
    el.querySelector("#bsave").onclick = async () => { collect(); await saveClubCfg(club); toast("Saved ✦"); s.close(); };
  }

  function memberSheet(m) {
    const club = clubOf(), T = tierOf(club, m.tp), share = `${link}`;
    const quick = [club.referral.on && ["🤝 Referral", club.referral.get, "referral"], club.birthday.on && ["🎂 Birthday", club.birthday.pts, "birthday"], ["⭐ Review", 25, "review"], ["💛 Goodwill", 50, "goodwill"]].filter(Boolean);
    const s = sheet(`${clubCardHtml(cardData(club, m))}
      ${T.next ? `<p class="small muted" style="text-align:center">${Math.ceil(T.next.min - m.tp).toLocaleString(LOCALE)} points to ${esc(T.next.name)}</p>` : ""}
      ${T.tier && T.tier.perks.length ? `<div class="perks">${T.tier.perks.map((p) => `<span>✓ ${esc(p)}</span>`).join("")}</div>` : ""}
      ${club.points.on ? `<div class="onb-q">Add points</div><div class="chips">${quick.map(([l, n, k]) => `<button class="chipb sm" data-q="${k}" data-n="${n}">${l} +${n}</button>`).join("")}</div>
      <div class="row" style="gap:6px"><input class="input" id="madj" type="number" inputmode="numeric" placeholder="± points" style="flex:1"><button class="btn sm" id="madjgo">Apply</button></div>` : ""}
      ${club.wallet.on ? `<div class="onb-q">Wallet · ${money(m.cash, me.currency)}</div><div class="chips">${club.wallet.packs.map((p, i) => `<button class="chipb sm" data-pack="${i}">Paid ${money(p.pay, me.currency)} → +${money(p.get, me.currency)}</button>`).join("")}</div>
        <div class="row" style="gap:6px"><input class="input" id="mspend" type="number" inputmode="decimal" placeholder="Amount to use" style="flex:1"><button class="btn sm ghost" id="mspendgo">Use wallet</button></div>` : ""}
      ${club.plans.on ? `<div class="onb-q">Membership plan${m.plan ? ` · ♛ ${esc(m.plan)} until ${esc(fmtDate(keyToUtc(m.plan_until, 720, tz), tz, { day: "numeric", month: "short" }))}` : ""}</div>
        <div class="chips">${club.plans.list.map((p) => `<button class="chipb sm ${m.plan === p.name ? "on" : ""}" data-plan="${esc(p.name)}">${esc(p.name)} · ${money(p.price, me.currency)}/mo</button>`).join("")}${m.plan ? `<button class="chipb sm" data-plan="">End plan</button>` : ""}</div>` : ""}
      <h3>History</h3><div class="tl">${m.hist.slice(0, 10).map((h) => `<div class="tl-i"><i>${h.delta > 0 ? "＋" : "−"}</i><span><b>${esc(h.note || { earn: "Visit", welcome: "Welcome", burn: "Redeemed", stamp: "Stamp", topup: "Wallet top-up", spend: "Wallet used" }[h.kind] || h.kind)}</b><small>${esc(fmtDate(h.created_at, tz, { day: "numeric", month: "short", year: "numeric" }))}</small></span>
        <em>${h.delta > 0 ? "+" : ""}${h.unit === "cash" ? money(h.delta, me.currency) : Math.round(h.delta) + (h.unit === "stamp" ? " ●" : "")}</em></div>`).join("") || `<p class="small faint">Nothing yet.</p>`}</div>
      <a class="btn block wa" target="_blank" rel="noopener" href="${waLink(m.phone, `Hi ${firstName(m.name)}! You have ${Math.floor(m.pts)} points with ${club.name}${T.tier ? ` and you're ${T.tier.name}` : ""} ✦ Your card is on your Slot Pass. Book 👉 ${share}`)}">Send their balance on WhatsApp</a>`, { onClose: () => draw() });
    const el = s.el, add = async (delta, kind, note, unit = "pts") => { try { await api.addLedger({ phone: m.phone, delta, kind, note, unit }); toast(`${delta > 0 ? "+" : ""}${unit === "cash" ? money(delta, me.currency) : delta} ✦`); s.close(); } catch (e) { toast(errMsg(e)); } };
    el.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => add(+b.dataset.n, b.dataset.q, b.textContent.replace(/\s\+\d+$/, "").replace(/^\S+\s/, "")));
    const ag = el.querySelector("#madjgo"); if (ag) ag.onclick = () => { const n = Math.round(Number(el.querySelector("#madj").value)); if (!n) return; if (m.pts + n < 0) return toast("That would go below zero"); add(n, "adjust", "Adjusted by you"); };
    el.querySelectorAll("[data-pack]").forEach((b) => b.onclick = () => { const p = club.wallet.packs[+b.dataset.pack]; add(p.get, "topup", `Paid ${money(p.pay, me.currency)}`, "cash"); });
    const sp = el.querySelector("#mspendgo"); if (sp) sp.onclick = () => { const n = Number(el.querySelector("#mspend").value); if (!(n > 0)) return; if (n > m.cash) return toast("Not enough in their wallet"); add(-n, "spend", "Used at the desk", "cash"); };
    el.querySelectorAll("[data-plan]").forEach((b) => b.onclick = async () => { const pl = b.dataset.plan || null;
      try { await api.saveClient(m.phone, { name: String(m.name).slice(0, 80), club_plan: pl, plan_until: pl ? addDays(todayIn(tz), 30) : null }); toast(pl ? `♛ ${pl} active for 30 days` : "Plan ended"); s.close(); } catch (e) { toast(errMsg(e)); } });
  }

  async function draw() {
    $app.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === st.tab));
    document.querySelector(".dock").hidden = st.tab === "setup";
    $app.querySelectorAll("[data-dock]").forEach((b) => b.classList.toggle("on", b.dataset.dock === st.tab));
    const panel = document.getElementById("panel");
    if (st.tab === "setup") return renderSetup(me, false, null, async () => { renderDashboard(await api.myProvider()); });
    panel.innerHTML = `<div class="empty">Loading…</div>`;

    if (st.tab === "today") {
      const [from, to] = dayBoundsUtc(st.day, tz);
      const list = await api.bookings(from, to);
      const blocks = list.filter((b) => b.is_block && b.status !== "cancelled");
      const live = list.filter((b) => !b.is_block && !["cancelled"].includes(b.status));
      const cleared = live.reduce((a, b) => a + (b.paid ? Number(b.amount) : Number(b.prepaid) || 0), 0);
      const due = live.filter((b) => !b.paid && !b.pass_id && ["confirmed", "completed"].includes(b.status)).reduce((a, b) => a + leftToPay(b), 0);
      const avail = Math.max(0, unionMinutes(hours.filter((h) => h.weekday === weekdayOf(st.day))) - blocks.reduce((a, b) => a + (new Date(b.ends_at) - new Date(b.starts_at)) / 60000, 0));
      // Booked time = merged intervals, so a class with 5 people counts its hour once.
      const booked = live.filter((b) => b.status !== "no_show").map((b) => [+new Date(b.starts_at), +new Date(b.ends_at)]).sort((a, z) => a[0] - z[0])
        .reduce((acc, [a, z]) => { const l = acc[acc.length - 1]; if (l && a <= l[1]) l[1] = Math.max(l[1], z); else acc.push([a, z]); return acc; }, [])
        .reduce((a, [x, y]) => a + (y - x) / 60000, 0);
      const fill = avail ? Math.min(100, Math.round(booked / avail * 100)) : 0;
      const runs = openRuns(st.day, [...live, ...blocks]);
      const openCount = runs.reduce((a, r) => a + r.slots.length, 0);
      const isToday = st.day === todayIn(tz);
      const sessions = {};
      const singles = list.filter((b) => { const sv = svcMap()[b.service_id]; if (sv && sv.capacity > 1) { const k = b.service_id + "|" + b.starts_at; (sessions[k] = sessions[k] || []).push(b); return false; } return true; });
      const items = [...singles.map((b) => ({ t: +new Date(b.starts_at), html: ticket(b) })),
        ...Object.entries(sessions).map(([k, bs]) => ({ t: +new Date(bs[0].starts_at), html: sessionCard(k, bs) })),
        ...runs.map((r, i) => ({ t: +r.start, html: `<button class="tk open" data-run="${i}"><div class="tk-time"><b>${esc(fmtTime(r.start, tz))}</b><span>open</span></div>
          <div class="tk-body"><div class="row between"><div><b>${r.slots.length} open slot${r.slots.length > 1 ? "s" : ""}</b><div class="small tk-svc">until ${esc(fmtTime(r.end, tz))} · tap to add someone</div></div><span class="tk-chip">＋</span></div></div></button>` }))]
        .sort((a, b) => a.t - b.t);
      const br = isToday ? await brief(list, runs) : null;
      panel.innerHTML = `<div class="stack">
        ${br ? br.html : ""}
        <div class="pulse">
          <div><span class="small" style="opacity:.75">${isToday ? t("Cleared today") : "Cleared"}</span><b class="big">${money(cleared, me.currency)}</b>${due ? `<span class="small" style="opacity:.75">+ ${money(due, me.currency)} still due</span>` : ""}</div>
          <div class="fill"><div class="ring" style="--p:${fill}"><span>${fill}%</span></div><span class="tiny" style="opacity:.75">${avail ? `${openCount} open` : "Day off"}</span></div>
        </div>
        <div class="daynav"><button id="prev" aria-label="Previous day">‹</button>
          <div style="text-align:center"><b style="font-family:var(--display);font-size:20px">${isToday ? "Today" : esc(fmtDate(from, tz, { weekday:"long" }))}</b><div class="small muted">${esc(fmtDate(+from + 6 * 3600000, tz, { day:"numeric", month:"long" }))}</div></div>
          <button id="next" aria-label="Next day">›</button></div>
        ${list.some((b) => b.status === "confirmed") ? `<p class="tiny faint" style="text-align:center">${esc(t("Swipe right → done & paid · swipe left → no-show · tap for more"))}</p>` : ""}
        <div class="timeline">${items.length ? items.map((x) => x.html).join("") : `<div class="card empty">${avail ? "Nothing booked yet." : "You're not working this day."} Share your link to fill it.</div>`}</div>
      </div>`;
      document.getElementById("prev").onclick = () => { st.day = addDays(st.day, -1); draw(); };
      document.getElementById("next").onclick = () => { st.day = addDays(st.day, 1); draw(); };
      panel.querySelectorAll("[data-run]").forEach((b) => b.onclick = () => { const r = runs[+b.dataset.run];
        const s = sheet(`<h3>Open from ${esc(fmtTime(r.start, tz))}</h3><div class="slots">${r.slots.map((x, i) => `<button class="slot" data-k="${i}">${esc(fmtTime(x.start, tz))}</button>`).join("")}</div>
          <a class="btn block ghost" target="_blank" rel="noopener" href="${waShare(`⚡ Open ${isToday ? "today" : fmtDate(r.start, tz, { weekday:"long" })} from ${fmtTime(r.start, tz)} with ${me.display_name}. Book 👉 ${link}`)}">Share these on WhatsApp</a>`);
        s.el.querySelectorAll("[data-k]").forEach((x) => x.onclick = () => { const sl = r.slots[+x.dataset.k]; s.close(); walkIn({ key: st.day, mins: sl.mins, svc: sl.svc }); }); });
      if (br) br.bind(panel);
      bindSwipes(panel);
    }

    if (st.tab === "upcoming") {
      const list = (await api.bookings(new Date(), new Date(Date.now() + 60 * 86400000))).filter((b) => b.status === "confirmed" || (b.status === "held" && +new Date(b.hold_expires_at) > Date.now()));
      const wl = await api.waitlist(todayIn(tz), addDays(todayIn(tz), 60));
      const groups = {}; list.forEach((b) => { const k = dayKey(partsInTz(new Date(b.starts_at), tz)); (groups[k] = groups[k] || []).push(b); });
      panel.innerHTML = `<div class="stack">
        ${wl.length ? `<div class="card stack"><div class="row between"><h3>Waitlist</h3><span class="pill amber">${wl.length}</span></div>
          ${wl.map((w) => `<div class="row between small"><span><b>${esc(w.client_name)}</b><span class="faint"> · ${esc(fmtDate(keyToUtc(w.day, 720, tz), tz, { weekday:"short", day:"numeric", month:"short" }))}</span></span>
            <span class="row" style="gap:6px"><a class="btn sm wa" target="_blank" rel="noopener" href="${waLink(w.client_phone, `Hi ${firstName(w.client_name)}! A slot is open with ${me.display_name}. Book it here 👉 ${link}`)}">Offer</a><button class="x" data-wrm="${w.id}" aria-label="Remove">✕</button></span></div>`).join("")}</div>` : ""}
        ${Object.keys(groups).length ? Object.entries(groups).map(([k, bs]) => `<h3 style="margin-top:8px">${esc(fmtDate(bs[0].starts_at, tz, { weekday:"long", day:"numeric", month:"short" }))}</h3><div class="timeline">${bs.map((b) => ticket(b)).join("")}</div>`).join("")
          : `<div class="card empty">No upcoming bookings yet.</div>`}</div>`;
      panel.querySelectorAll("[data-wrm]").forEach((b) => b.onclick = async () => { await api.removeWaitlist(b.dataset.wrm); draw(); });
      bindSwipes(panel);
    }

    if (st.tab === "clients") return peopleTab(panel).catch((e) => { console.error(e); panel.innerHTML = `<div class="card">${esc(errMsg(e))}</div>`; });
  }
  draw();
}

// ================= boot =================
if (!HASH && "serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
route();
})();
