// Slot WhatsApp receptionist — the brain. Plain JavaScript so the same code runs on the server
// (real WhatsApp messages) and in the app (the owner's test chat).
// slotBrain(ctx, text, state) -> { text, ui, state }     slotFlow(ctx, req) -> next screen of the in-WhatsApp booking form
//   ctx: { biz, link, loc, map, name, services:[{id,name,price,duration_min}], today, addDays(k,n), weekdayOf(k),
//          dayName(k, lang), hour(iso), time(iso), money(n), slotsFor(k) -> [{starts_at, service_id, service_name, price}], book(slot) -> {id, pass, held, deposit} }
const SLOT_T = {
  en: {
    where: "📍 {loc}{map}", nowhere: "{biz} will send you the address here shortly.",
    taken: "That time was just taken 😕 Here's what's still free:\n{list}",
    stale: "Those times may have changed — here's what's free now:\n{list}",
    parts: { morning: " morning", afternoon: " afternoon", evening: " evening" }, today: "today", tomorrow: "tomorrow",
  },
  ar: {
    where: "📍 {loc}{map}", nowhere: "سيرسل لك {biz} العنوان هنا قريباً.",
    taken: "تم حجز هذا الوقت للتو 😕 هذا ما زال متاحاً:\n{list}",
    stale: "ربما تغيرت الأوقات — هذا المتاح الآن:\n{list}",
    parts: { morning: " صباحاً", afternoon: " بعد الظهر", evening: " مساءً" }, today: "اليوم", tomorrow: "غداً",
  },
  hi: {
    where: "📍 {loc}{map}", nowhere: "{biz} जल्द ही यहाँ पता भेजेंगे।",
    taken: "यह समय अभी-अभी बुक हो गया 😕 अभी भी खाली:\n{list}",
    stale: "समय बदल गए होंगे — अभी खाली:\n{list}",
    parts: { morning: " सुबह", afternoon: " दोपहर", evening: " शाम" }, today: "आज", tomorrow: "कल",
  },
  ml: {
    where: "📍 {loc}{map}", nowhere: "{biz} ഉടൻ വിലാസം ഇവിടെ അയയ്ക്കും.",
    taken: "ആ സമയം ഇപ്പോൾ ബുക്കായി 😕 ഇനിയും ഒഴിവുള്ളവ:\n{list}",
    stale: "സമയങ്ങൾ മാറിയിരിക്കാം — ഇപ്പോൾ ഒഴിവുള്ളവ:\n{list}",
    parts: { morning: " രാവിലെ", afternoon: " ഉച്ചയ്ക്ക്", evening: " വൈകുന്നേരം" }, today: "ഇന്ന്", tomorrow: "നാളെ",
  },
};
const SLOT_RX = {
  person: /\b(person|human|someone|staff|agent|real person|talk to (you|someone)|call me)\b|موظف|شخص|إنسان|इंसान|स्टाफ|व्यक्ति|ആളെ|സ്റ്റാഫ്/i,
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
// ---------- In-WhatsApp experience: tappable buttons, lists and a native booking form (WhatsApp Flow) ----------
// Every reply is { text, ui, state }. `ui` is what the customer taps in WhatsApp:
//   { type:"buttons", body, buttons:[{id,title}] }            up to 3 reply buttons
//   { type:"list", body, button, sections:[{title, rows:[{id,title,description}]}] }   up to 10 rows
//   { type:"cta", body, button, url }                          one link button (booking pass, payment, maps)
//   { type:"flow", body, button }                              opens the booking form inside WhatsApp
// `text` is the same message as plain text, for channels without buttons.
// A tap comes back as its id, e.g. "@book", "@svc:<id>", "@pick:2".
// Optional ctx extras (server and test chat): flow, upcoming(), cancel(id), move(id, slot), bookingInfo(id), openDays(serviceId), optIn(name)
const SLOT_U = {
  en: {
    pickTime: "📅 Pick a time", manage: "Change or cancel", myPage: "🗓 My page", bookIt: "✅ Book it", footer: "Instant replies · say “person” for the team",
    usualQ: "Hi{n} 👋 Your usual *{svc}* is free {day} at {time}. Shall I book it?", freeT: "Free {day}{part} at *{biz}*:\n{times}", more: " +{n} more",
    pricesT: "*{biz}* 👇\n{list}", hiNew: "Hi{n} 👋 Welcome to *{biz}*. Pick a time that suits you — it takes a few seconds.", hiBack: "Welcome back{n} 👋 You're booked for *{svc}* — {day} at {time}.",
    mineT: "You're booked for *{svc}*\n🗓 {Day} · {time}\n\nChange or cancel in one tap 👇", fallT: "I can find you a time, share prices or the location — or just ask, like “free tomorrow evening?”",
    book: "📅 Book a time", prices: "💰 Prices", where: "📍 Location", mine: "🗓 My booking", human: "🙋 Talk to us",
    welcome: "Hi{n}! 👋 Welcome to *{biz}*.\nBook in seconds, right here in WhatsApp. What would you like to do?",
    welcomeBack: "Welcome back{n}! 👋\nYou're booked for *{svc}* — {day} at {time}.\nWhat would you like to do?",
    flowBody: "Pick a service, a day and a time — it takes about 10 seconds ⚡", flowCta: "Book now",
    pickSvc: "What would you like to book? 👇", seeSvc: "See services",
    timesFor: "Next free times for *{svc}* 👇", chooseTime: "Choose a time",
    confirmQ: "*{svc}*\n🗓 {Day} · {time}{price}\n\nShall I book it?", yes: "✅ Confirm", other: "🕒 Other times",
    bookedB: "✅ *You're booked!*\n{svc}\n🗓 {Day} · {time}{addr}\n\nWe'll remind you before. Message here any time to change it.", viewPass: "View booking",
    heldB: "⏳ *Held for you for 15 minutes*\n{svc}\n🗓 {Day} · {time}\n\nPay the {dep} deposit to confirm it.", payBtn: "Pay {dep}",
    mineB: "You're booked for *{svc}*\n🗓 {Day} · {time}", move: "🔁 Change time", cancel: "❌ Cancel", keep: "👍 Keep it",
    noMine: "You don't have an upcoming booking with {biz}. Want to book one?",
    moveQ: "Pick a new time for *{svc}* 👇", moveConfirm: "Move *{svc}* to {day} at {time}?", moveYes: "✅ Move it",
    moveOk: "🔁 *Done!* {svc} is now {day} at {time}.", moveFail: "Sorry, that time can't be booked any more. Pick another 👇",
    cancelQ: "Cancel *{svc}* — {day} at {time}?", cancelYes: "Yes, cancel", cancelNo: "No, keep it",
    cancelled: "Cancelled. Thank you for letting us know 🙏 We hope to see you soon.", cancelFail: "This booking can't be cancelled here any more. {biz} will reply to you shortly.",
    keepOk: "Great — see you then! 👋",
    pricesB: "Here's what *{biz}* offers 👇\nTap one to see the next free times.", openMaps: "Open in Maps",
    humanB: "Sure — I've told the team. Someone from {biz} will reply right here 🙂",
    fallbackB: "I can book you in, share prices or the location.\nYou can also just ask, like \"free tomorrow evening?\"",
    freeB: "Free {day}{part} at {biz} 👇", noneB: "Nothing free {day}{part}. The next free day is {next} 👇", nothing: "Sorry — nothing is free in the next 2 weeks. {biz} will message you when a time opens up.",
    fIntro: "Choose what you'd like and when.", fSvc: "Service", fDate: "Day", fNext: "See free times", fNone: "Nothing is free that day — please pick another day.",
    fTime: "Time", fName: "Your name", fUpd: "Send me reminders and offers on WhatsApp", fBook: "Book", fTaken: "That time was just taken — please pick another.",
    fDoneT: "You're booked ✅", fHeldT: "Almost done ⏳", fDoneB: "{svc}\n{day} · {time}\n\nYour booking details are in the chat.",
    fHeldB: "{svc}\n{day} · {time}\n\nThis time is held for 15 minutes. Tap Done and pay the {dep} deposit from the chat to confirm it.", fDone: "Done",
  },
  ar: {
    pickTime: "📅 اختر الوقت", manage: "تغيير أو إلغاء", myPage: "🗓 صفحتي", bookIt: "✅ احجزه", footer: "ردود فورية · اكتب «موظف» للتحدث مع الفريق",
    usualQ: "أهلاً{n} 👋 موعدك المعتاد *{svc}* متاح {day} الساعة {time}. هل أحجزه؟", freeT: "المتاح {day}{part} لدى *{biz}*:\n{times}", more: " +{n} أخرى",
    pricesT: "*{biz}* 👇\n{list}", hiNew: "أهلاً{n} 👋 مرحباً بك في *{biz}*. اختر الوقت المناسب — يستغرق ثوانٍ.", hiBack: "أهلاً بعودتك{n} 👋 لديك حجز *{svc}* — {day} الساعة {time}.",
    mineT: "لديك حجز *{svc}*\n🗓 {Day} · {time}\n\nغيّر أو ألغِ بلمسة واحدة 👇", fallT: "أستطيع إيجاد موعد لك أو إرسال الأسعار أو الموقع — أو اسأل مثلاً: «متاح بكرة مساءً؟»",
    book: "📅 احجز موعد", prices: "💰 الأسعار", where: "📍 الموقع", mine: "🗓 حجزي", human: "🙋 تحدث معنا",
    welcome: "أهلاً{n}! 👋 مرحباً بك في *{biz}*.\nاحجز خلال ثوانٍ هنا في واتساب. ماذا تريد أن تفعل؟",
    welcomeBack: "أهلاً بعودتك{n}! 👋\nلديك حجز *{svc}* — {day} الساعة {time}.\nماذا تريد أن تفعل؟",
    flowBody: "اختر الخدمة واليوم والوقت — يستغرق ذلك 10 ثوانٍ تقريباً ⚡", flowCta: "احجز الآن",
    pickSvc: "ماذا تريد أن تحجز؟ 👇", seeSvc: "الخدمات",
    timesFor: "أقرب الأوقات المتاحة لـ *{svc}* 👇", chooseTime: "اختر الوقت",
    confirmQ: "*{svc}*\n🗓 {Day} · {time}{price}\n\nهل أؤكد الحجز؟", yes: "✅ تأكيد", other: "🕒 أوقات أخرى",
    bookedB: "✅ *تم الحجز!*\n{svc}\n🗓 {Day} · {time}{addr}\n\nسنذكّرك قبل الموعد. راسلنا هنا في أي وقت للتغيير.", viewPass: "عرض الحجز",
    heldB: "⏳ *محجوز لك لمدة 15 دقيقة*\n{svc}\n🗓 {Day} · {time}\n\nادفع العربون {dep} لتأكيده.", payBtn: "ادفع {dep}",
    mineB: "لديك حجز *{svc}*\n🗓 {Day} · {time}", move: "🔁 تغيير الوقت", cancel: "❌ إلغاء", keep: "👍 إبقاء",
    noMine: "ليس لديك حجز قادم لدى {biz}. هل تريد الحجز؟",
    moveQ: "اختر وقتاً جديداً لـ *{svc}* 👇", moveConfirm: "نقل *{svc}* إلى {day} الساعة {time}؟", moveYes: "✅ انقله",
    moveOk: "🔁 *تم!* موعد {svc} أصبح {day} الساعة {time}.", moveFail: "عذراً، هذا الوقت لم يعد متاحاً. اختر وقتاً آخر 👇",
    cancelQ: "إلغاء *{svc}* يوم {day} الساعة {time}؟", cancelYes: "نعم، ألغِ", cancelNo: "لا، أبقِه",
    cancelled: "تم الإلغاء. شكراً لإبلاغنا 🙏 نتمنى رؤيتك قريباً.", cancelFail: "لا يمكن إلغاء هذا الحجز من هنا الآن. سيرد عليك {biz} قريباً.",
    keepOk: "رائع — نراك قريباً! 👋",
    pricesB: "هذه خدمات *{biz}* 👇\nاضغط على خدمة لرؤية أقرب الأوقات.", openMaps: "افتح الخريطة",
    humanB: "بالتأكيد — أبلغت الفريق. سيرد عليك أحد من {biz} هنا 🙂",
    fallbackB: "أستطيع حجز موعدك أو إرسال الأسعار أو الموقع.\nويمكنك السؤال مثلاً: \"متاح بكرة مساءً؟\"",
    freeB: "المتاح {day}{part} لدى {biz} 👇", noneB: "لا يوجد وقت متاح {day}{part}. أقرب يوم متاح {next} 👇", nothing: "عذراً — لا توجد أوقات متاحة خلال أسبوعين. سيراسلك {biz} عند توفر موعد.",
    fIntro: "اختر الخدمة والموعد.", fSvc: "الخدمة", fDate: "اليوم", fNext: "عرض الأوقات", fNone: "لا يوجد وقت متاح في هذا اليوم — اختر يوماً آخر.",
    fTime: "الوقت", fName: "اسمك", fUpd: "أرسلوا لي التذكيرات والعروض على واتساب", fBook: "احجز", fTaken: "تم حجز هذا الوقت للتو — اختر وقتاً آخر.",
    fDoneT: "تم الحجز ✅", fHeldT: "خطوة أخيرة ⏳", fDoneB: "{svc}\n{day} · {time}\n\nتفاصيل الحجز في المحادثة.",
    fHeldB: "{svc}\n{day} · {time}\n\nالموعد محجوز لك 15 دقيقة. اضغط تم وادفع العربون {dep} من المحادثة لتأكيده.", fDone: "تم",
  },
  hi: {
    pickTime: "📅 समय चुनें", manage: "बदलें या रद्द करें", myPage: "🗓 मेरा पेज", bookIt: "✅ बुक करें", footer: "तुरंत जवाब · टीम के लिए “person” लिखें",
    usualQ: "नमस्ते{n} 👋 आपकी रोज़ की *{svc}* {day} {time} बजे खाली है। बुक कर दूँ?", freeT: "*{biz}* में {day}{part} खाली:\n{times}", more: " +{n} और",
    pricesT: "*{biz}* 👇\n{list}", hiNew: "नमस्ते{n} 👋 *{biz}* में स्वागत है। अपना समय चुनें — बस कुछ सेकंड।", hiBack: "फिर से स्वागत है{n} 👋 आपकी बुकिंग: *{svc}* — {day} {time} बजे।",
    mineT: "आपकी बुकिंग: *{svc}*\n🗓 {Day} · {time}\n\nएक टैप में बदलें या रद्द करें 👇", fallT: "मैं समय ढूँढ सकता हूँ, कीमतें या लोकेशन भेज सकता हूँ — या पूछें: “कल शाम खाली है?”",
    book: "📅 टाइम बुक करें", prices: "💰 कीमतें", where: "📍 लोकेशन", mine: "🗓 मेरी बुकिंग", human: "🙋 हमसे बात करें",
    welcome: "नमस्ते{n}! 👋 *{biz}* में आपका स्वागत है।\nयहीं WhatsApp में सेकंडों में बुक करें। आप क्या करना चाहेंगे?",
    welcomeBack: "फिर से स्वागत है{n}! 👋\nआपकी बुकिंग: *{svc}* — {day} {time} बजे।\nआप क्या करना चाहेंगे?",
    flowBody: "सर्विस, दिन और समय चुनें — बस 10 सेकंड लगेंगे ⚡", flowCta: "अभी बुक करें",
    pickSvc: "आप क्या बुक करना चाहेंगे? 👇", seeSvc: "सर्विसेज़",
    timesFor: "*{svc}* के अगले खाली समय 👇", chooseTime: "समय चुनें",
    confirmQ: "*{svc}*\n🗓 {Day} · {time}{price}\n\nबुक कर दूँ?", yes: "✅ पक्का करें", other: "🕒 दूसरे समय",
    bookedB: "✅ *बुकिंग हो गई!*\n{svc}\n🗓 {Day} · {time}{addr}\n\nहम पहले याद दिला देंगे। बदलने के लिए कभी भी यहाँ मैसेज करें।", viewPass: "बुकिंग देखें",
    heldB: "⏳ *15 मिनट के लिए आपके लिए रोका गया*\n{svc}\n🗓 {Day} · {time}\n\nपक्का करने के लिए {dep} एडवांस दें।", payBtn: "{dep} भरें",
    mineB: "आपकी बुकिंग: *{svc}*\n🗓 {Day} · {time}", move: "🔁 समय बदलें", cancel: "❌ रद्द करें", keep: "👍 रहने दें",
    noMine: "{biz} के साथ आपकी कोई आने वाली बुकिंग नहीं है। बुक करना चाहेंगे?",
    moveQ: "*{svc}* के लिए नया समय चुनें 👇", moveConfirm: "*{svc}* को {day} {time} बजे पर ले जाएँ?", moveYes: "✅ बदल दें",
    moveOk: "🔁 *हो गया!* {svc} अब {day} {time} बजे है।", moveFail: "माफ़ कीजिए, यह समय अब खाली नहीं है। दूसरा चुनें 👇",
    cancelQ: "{day} {time} बजे की *{svc}* रद्द करें?", cancelYes: "हाँ, रद्द करें", cancelNo: "नहीं, रहने दें",
    cancelled: "रद्द हो गया। बताने के लिए धन्यवाद 🙏 जल्द मिलते हैं।", cancelFail: "यह बुकिंग अब यहाँ से रद्द नहीं हो सकती। {biz} जल्द जवाब देंगे।",
    keepOk: "बढ़िया — तब मिलते हैं! 👋",
    pricesB: "*{biz}* की सर्विसेज़ 👇\nखाली समय देखने के लिए किसी पर टैप करें।", openMaps: "मैप में खोलें",
    humanB: "ज़रूर — मैंने टीम को बता दिया है। {biz} से कोई यहीं जवाब देगा 🙂",
    fallbackB: "मैं बुकिंग कर सकता हूँ, कीमतें या लोकेशन भेज सकता हूँ।\nआप ऐसे भी पूछ सकते हैं: \"कल शाम खाली है?\"",
    freeB: "{biz} में {day}{part} खाली 👇", noneB: "{day}{part} कुछ खाली नहीं। अगला खाली दिन {next} 👇", nothing: "माफ़ कीजिए — अगले 2 हफ़्ते कुछ खाली नहीं है। समय खुलते ही {biz} आपको मैसेज करेंगे।",
    fIntro: "क्या और कब चाहिए, चुनें।", fSvc: "सर्विस", fDate: "दिन", fNext: "खाली समय देखें", fNone: "उस दिन कुछ खाली नहीं है — दूसरा दिन चुनें।",
    fTime: "समय", fName: "आपका नाम", fUpd: "WhatsApp पर रिमाइंडर और ऑफ़र भेजें", fBook: "बुक करें", fTaken: "यह समय अभी-अभी बुक हो गया — दूसरा चुनें।",
    fDoneT: "बुकिंग हो गई ✅", fHeldT: "बस एक कदम ⏳", fDoneB: "{svc}\n{day} · {time}\n\nबुकिंग की जानकारी चैट में है।",
    fHeldB: "{svc}\n{day} · {time}\n\nयह समय 15 मिनट के लिए रोका गया है। Done दबाएँ और चैट से {dep} एडवांस भरें।", fDone: "हो गया",
  },
  ml: {
    pickTime: "📅 സമയം തിരഞ്ഞെടുക്കൂ", manage: "മാറ്റുക / റദ്ദാക്കുക", myPage: "🗓 എന്റെ പേജ്", bookIt: "✅ ബുക്ക് ചെയ്യൂ", footer: "ഉടൻ മറുപടി · ടീമിനായി “person” എന്ന് എഴുതൂ",
    usualQ: "നമസ്കാരം{n} 👋 നിങ്ങളുടെ പതിവ് *{svc}* {day} {time}-ന് ഒഴിവുണ്ട്. ബുക്ക് ചെയ്യട്ടേ?", freeT: "*{biz}*-ൽ {day}{part} ഒഴിവുള്ളവ:\n{times}", more: " +{n} കൂടി",
    pricesT: "*{biz}* 👇\n{list}", hiNew: "നമസ്കാരം{n} 👋 *{biz}*-ലേക്ക് സ്വാഗതം. സൗകര്യമുള്ള സമയം തിരഞ്ഞെടുക്കൂ — കുറച്ച് സെക്കൻഡ് മതി.", hiBack: "വീണ്ടും സ്വാഗതം{n} 👋 നിങ്ങളുടെ ബുക്കിംഗ്: *{svc}* — {day} {time}.",
    mineT: "നിങ്ങളുടെ ബുക്കിംഗ്: *{svc}*\n🗓 {Day} · {time}\n\nഒരു ടാപ്പിൽ മാറ്റുക അല്ലെങ്കിൽ റദ്ദാക്കുക 👇", fallT: "സമയം കണ്ടെത്താനും വിലകളോ ലൊക്കേഷനോ അയയ്ക്കാനും എനിക്ക് കഴിയും — “നാളെ വൈകുന്നേരം ഒഴിവുണ്ടോ?” എന്ന് ചോദിക്കാം.",
    book: "📅 സമയം ബുക്ക് ചെയ്യൂ", prices: "💰 വിലകൾ", where: "📍 ലൊക്കേഷൻ", mine: "🗓 എന്റെ ബുക്കിംഗ്", human: "🙋 സംസാരിക്കാം",
    welcome: "നമസ്കാരം{n}! 👋 *{biz}*-ലേക്ക് സ്വാഗതം.\nഇവിടെ WhatsApp-ൽ തന്നെ നിമിഷങ്ങൾക്കകം ബുക്ക് ചെയ്യാം. എന്താണ് വേണ്ടത്?",
    welcomeBack: "വീണ്ടും സ്വാഗതം{n}! 👋\nനിങ്ങളുടെ ബുക്കിംഗ്: *{svc}* — {day} {time}.\nഎന്താണ് വേണ്ടത്?",
    flowBody: "സർവീസ്, ദിവസം, സമയം തിരഞ്ഞെടുക്കൂ — ഏകദേശം 10 സെക്കൻഡ് മതി ⚡", flowCta: "ഇപ്പോൾ ബുക്ക് ചെയ്യൂ",
    pickSvc: "എന്താണ് ബുക്ക് ചെയ്യേണ്ടത്? 👇", seeSvc: "സർവീസുകൾ",
    timesFor: "*{svc}*-ന് അടുത്ത ഒഴിവുള്ള സമയങ്ങൾ 👇", chooseTime: "സമയം തിരഞ്ഞെടുക്കൂ",
    confirmQ: "*{svc}*\n🗓 {Day} · {time}{price}\n\nബുക്ക് ചെയ്യട്ടേ?", yes: "✅ ഉറപ്പിക്കൂ", other: "🕒 മറ്റു സമയങ്ങൾ",
    bookedB: "✅ *ബുക്കായി!*\n{svc}\n🗓 {Day} · {time}{addr}\n\nമുമ്പേ ഓർമിപ്പിക്കാം. മാറ്റാൻ എപ്പോൾ വേണമെങ്കിലും ഇവിടെ മെസ്സേജ് ചെയ്യൂ.", viewPass: "ബുക്കിംഗ് കാണൂ",
    heldB: "⏳ *15 മിനിറ്റ് നിങ്ങൾക്കായി മാറ്റിവച്ചു*\n{svc}\n🗓 {Day} · {time}\n\nഉറപ്പിക്കാൻ {dep} അഡ്വാൻസ് നൽകൂ.", payBtn: "{dep} അടയ്ക്കൂ",
    mineB: "നിങ്ങളുടെ ബുക്കിംഗ്: *{svc}*\n🗓 {Day} · {time}", move: "🔁 സമയം മാറ്റൂ", cancel: "❌ റദ്ദാക്കൂ", keep: "👍 അതുപോലെ",
    noMine: "{biz}-ൽ വരാനിരിക്കുന്ന ബുക്കിംഗ് ഇല്ല. ബുക്ക് ചെയ്യണോ?",
    moveQ: "*{svc}*-ന് പുതിയ സമയം തിരഞ്ഞെടുക്കൂ 👇", moveConfirm: "*{svc}* {day} {time}-ലേക്ക് മാറ്റട്ടേ?", moveYes: "✅ മാറ്റൂ",
    moveOk: "🔁 *ശരി!* {svc} ഇനി {day} {time}.", moveFail: "ക്ഷമിക്കണം, ആ സമയം ഇനി ലഭ്യമല്ല. മറ്റൊന്ന് തിരഞ്ഞെടുക്കൂ 👇",
    cancelQ: "{day} {time}-ലെ *{svc}* റദ്ദാക്കട്ടേ?", cancelYes: "അതെ, റദ്ദാക്കൂ", cancelNo: "വേണ്ട",
    cancelled: "റദ്ദാക്കി. അറിയിച്ചതിന് നന്ദി 🙏 ഉടൻ കാണാം.", cancelFail: "ഈ ബുക്കിംഗ് ഇനി ഇവിടെ നിന്ന് റദ്ദാക്കാനാവില്ല. {biz} ഉടൻ മറുപടി നൽകും.",
    keepOk: "ശരി — അപ്പോൾ കാണാം! 👋",
    pricesB: "*{biz}*-ന്റെ സർവീസുകൾ 👇\nഒഴിവുള്ള സമയം കാണാൻ ഒന്നിൽ ടാപ്പ് ചെയ്യൂ.", openMaps: "മാപ്പിൽ തുറക്കൂ",
    humanB: "തീർച്ചയായും — ടീമിനെ അറിയിച്ചു. {biz}-ൽ നിന്ന് ആരെങ്കിലും ഇവിടെ മറുപടി നൽകും 🙂",
    fallbackB: "ബുക്കിംഗ്, വിലകൾ, ലൊക്കേഷൻ — എല്ലാം ഇവിടെ.\n\"നാളെ വൈകുന്നേരം ഒഴിവുണ്ടോ?\" എന്നും ചോദിക്കാം.",
    freeB: "{biz}-ൽ {day}{part} ഒഴിവുള്ളവ 👇", noneB: "{day}{part} ഒഴിവില്ല. അടുത്ത ഒഴിവുള്ള ദിവസം {next} 👇", nothing: "ക്ഷമിക്കണം — അടുത്ത 2 ആഴ്ച ഒഴിവില്ല. സമയം ലഭ്യമാകുമ്പോൾ {biz} അറിയിക്കും.",
    fIntro: "എന്ത്, എപ്പോൾ എന്ന് തിരഞ്ഞെടുക്കൂ.", fSvc: "സർവീസ്", fDate: "ദിവസം", fNext: "ഒഴിവുള്ള സമയം", fNone: "ആ ദിവസം ഒഴിവില്ല — മറ്റൊരു ദിവസം തിരഞ്ഞെടുക്കൂ.",
    fTime: "സമയം", fName: "നിങ്ങളുടെ പേര്", fUpd: "WhatsApp-ൽ ഓർമപ്പെടുത്തലുകളും ഓഫറുകളും അയയ്ക്കൂ", fBook: "ബുക്ക് ചെയ്യൂ", fTaken: "ആ സമയം ഇപ്പോൾ ബുക്കായി — മറ്റൊന്ന് തിരഞ്ഞെടുക്കൂ.",
    fDoneT: "ബുക്കായി ✅", fHeldT: "ഒരു പടി കൂടി ⏳", fDoneB: "{svc}\n{day} · {time}\n\nബുക്കിംഗ് വിവരങ്ങൾ ചാറ്റിലുണ്ട്.",
    fHeldB: "{svc}\n{day} · {time}\n\n15 മിനിറ്റ് മാറ്റിവച്ചിരിക്കുന്നു. Done അമർത്തി ചാറ്റിൽ നിന്ന് {dep} അഡ്വാൻസ് അടയ്ക്കൂ.", fDone: "ശരി",
  },
};
const slotCap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
// Up to n items spread evenly across the list, so customers see morning-to-evening choices, not ten back-to-back quarter-hours.
const slotSpread = (list, n) => list.length <= n ? list : n < 2 ? list.slice(0, Math.max(0, n)) : Array.from({ length: n }, (_, i) => list[Math.round(i * (list.length - 1) / (n - 1))]);
const slotCut = (s, n) => { s = String(s ?? ""); return [...s].length > n ? [...s].slice(0, n - 1).join("") + "…" : s; };
// A WhatsApp message as plain text, for channels without buttons (the numbers still work as replies).
function slotAsText(ui) {
  if (!ui) return "";
  if (ui.type === "list") { let i = 0; return ui.body + "\n\n" + ui.sections.map((s) => (s.title ? s.title + "\n" : "") + s.rows.map((r) => `${++i}) ${r.title}${r.description ? " · " + r.description : ""}`).join("\n")).join("\n\n"); }
  if (ui.type === "cta") return ui.body + "\n" + ui.url;
  return ui.body;
}

async function slotBrain(ctx, text, state) {
  state = state || {};
  const raw = String(text || "").trim().slice(0, 500);
  const cmd = /^@[a-z]+/.test(raw) ? raw.slice(1) : null;
  const lang = cmd ? (state.lang || "en") : /[a-z؀-ۿऀ-ॿഀ-ൿ]/i.test(raw) ? slotLang(raw) : (state.lang || "en");
  const L = SLOT_T[lang], U = { ...SLOT_U.en, ...SLOT_U[lang] };
  const v = { biz: ctx.biz, link: ctx.link, n: ctx.name ? " " + String(ctx.name).split(" ")[0] : "" };
  const norm = raw.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[०-९]/g, (d) => "०१२३४५६७८९".indexOf(d));
  const F = (t) => slotFill(t, { ...v, Day: slotCap(v.day || "") });
  // Every reply goes out through here: the tappable message plus its plain-text twin.
  const say = (ui, extra) => { if (typeof ui === "string") ui = { type: "text", body: ui }; ui.body = slotCut(F(ui.body), 1024);
    if (ui.buttons) ui.buttons = ui.buttons.slice(0, 3).map((b) => ({ id: b.id, title: slotCut(F(b.title), 20) }));
    if (ui.button) ui.button = slotCut(F(ui.button), 20);
    if (ui.footer) ui.footer = slotCut(F(ui.footer), 60);
    if (ui.sections) ui.sections = ui.sections.map((s) => ({ title: slotCut(s.title, 24), rows: s.rows.map((r) => ({ id: r.id, title: slotCut(r.title, 24), description: slotCut(r.description || "", 72) })) }));
    return { text: slotAsText(ui), ui: ui.type === "text" ? null : ui, state: { ...state, lang, ...(extra || {}) } }; };
  const dl = (k) => k === ctx.today ? L.today : k === ctx.addDays(ctx.today, 1) ? L.tomorrow : ctx.dayName(k, lang);
  const partOf = (iso) => { const h = ctx.hour(iso); return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"; };
  const svcById = (id) => ctx.services.find((s) => String(s.id) === String(id));
  const svcDesc = (s) => [s.price ? ctx.money(s.price) : "", s.duration_min ? `${s.duration_min} min` : ""].filter(Boolean).join(" · ");
  const svcFilter = (list) => { const words = norm.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3);
    const hit = ctx.services.find((s) => words.some((w) => s.name.toLowerCase().includes(w)));
    return hit ? list.filter((x) => x.service_id === hit.id) : list; };
  // One line per time (the first service that fits), so customers see a spread of times.
  const uniq = (slots) => slots.filter((x, i, all) => all.findIndex((y) => y.starts_at === x.starts_at) === i)
    .map((s) => ({ starts_at: s.starts_at, service_id: s.service_id, service_name: s.service_name, price: s.price, day: s.day }));
  const listOf = (slots) => { const many = new Set(slots.map((s) => s.service_id)).size > 1;
    return slots.map((s, i) => `${i + 1}) ${ctx.time(s.starts_at)}${many ? ` · ${s.service_name}` : ""}${s.price ? ` · ${ctx.money(s.price)}` : ""}`).join("\n"); };
  // The next free times for one service, a few per day, across the coming days.
  const ahead = async (svcId, skip) => { const out = [];
    for (let i = 0; i < 14 && out.length < 10; i++) { const k = ctx.addDays(ctx.today, i);
      const day = uniq((await ctx.slotsFor(k)).filter((s) => (!svcId || String(s.service_id) === String(svcId)) && s.starts_at !== skip).map((s) => ({ ...s, day: k })));
      out.push(...slotSpread(day, Math.min(4, 10 - out.length))); }
    return out; };
  // A WhatsApp list of times, grouped by day. Tapping a row sends "@<prefix>:<n>".
  const timesUi = (body, offered, prefix) => { const many = new Set(offered.map((s) => s.service_id)).size > 1, sections = [];
    offered.forEach((s, i) => { const t = slotCap(dl(s.day)); let sec = sections.find((x) => x.title === t); if (!sec) sections.push(sec = { title: t, rows: [] });
      sec.rows.push({ id: `@${prefix}:${i + 1}`, title: ctx.time(s.starts_at), description: [many ? s.service_name : "", s.price ? ctx.money(s.price) : ""].filter(Boolean).join(" · ") }); });
    return { type: "list", body, button: U.chooseTime, sections }; };
  const up = async () => (ctx.upcoming ? await ctx.upcoming().catch(() => null) : null);
  // WhatsApp is the inbox; choosing happens on the business's page. Every link carries the customer's personal key.
  const bookLink = (o) => (ctx.bookUrl ? ctx.bookUrl(o || {}) : ctx.link);
  const toPage = (body, o, extra) => say({ type: "cta", body, button: U.pickTime, url: bookLink(o) }, extra);
  // Their usual: same service, same weekday, within an hour of their last visit — if it's free this week.
  const usualSlot = async () => { const u = ctx.usual ? await ctx.usual().catch(() => null) : null; if (!u) return null;
    const wd = ctx.weekdayOf(u.day), h = ctx.hour(u.starts_at);
    for (let i = 0; i < 8; i++) { const k = ctx.addDays(ctx.today, i); if (ctx.weekdayOf(k) !== wd) continue;
      const hit = uniq((await ctx.slotsFor(k)).filter((x) => String(x.service_id) === String(u.service_id)).map((x) => ({ ...x, day: k }))).sort((a, z) => Math.abs(ctx.hour(a.starts_at) - h) - Math.abs(ctx.hour(z.starts_at) - h))[0];
      if (hit && Math.abs(ctx.hour(hit.starts_at) - h) <= 1) return hit; }
    return null; };
  const menu = (mine) => ({ type: "buttons", buttons: [{ id: "@book", title: U.book }, mine ? { id: "@mine", title: U.mine } : { id: "@prices", title: U.prices }, { id: "@where", title: U.where }] });
  const bookFlow = async () => {
    if (ctx.flow) return say({ type: "flow", body: U.flowBody, button: U.flowCta }, { offered: [] });
    if (ctx.bookUrl) return toPage(U.hiNew, {}, { offered: [] });
    if (ctx.services.length === 1) return times(ctx.services[0].id);
    return say({ type: "list", body: U.pickSvc, button: U.seeSvc, sections: [{ title: ctx.biz, rows: ctx.services.slice(0, 10).map((s) => ({ id: `@svc:${s.id}`, title: s.name, description: svcDesc(s) })) }] });
  };
  const times = async (svcId) => { const s = svcById(svcId), offered = await ahead(svcId);
    if (!offered.length) return say(U.nothing); v.svc = s ? s.name : "";
    return say(timesUi(U.timesFor, offered, "pick"), { offered, at: Date.now(), mode: "book", svc: svcId }); };
  const confirmBox = (s, ids, q) => { Object.assign(v, { svc: s.service_name, day: dl(s.day), time: ctx.time(s.starts_at), price: s.price ? ` · ${ctx.money(s.price)}` : "" });
    return say({ type: "buttons", body: q, buttons: ids }, { pending: s }); };
  const doBook = async (s) => {
    try {
      const r = await ctx.book(s);
      Object.assign(v, { svc: s.service_name, day: dl(s.day), time: ctx.time(s.starts_at), dep: ctx.money(r.deposit || 0), addr: ctx.loc ? `\n📍 ${ctx.loc}` : "" });
      return r.held ? say({ type: "cta", body: U.heldB, button: U.payBtn, url: r.pass }, { offered: [], pending: null, last: r.pass })
        : say({ type: "cta", body: U.bookedB, button: U.viewPass, url: r.pass }, { offered: [], pending: null, last: r.pass });
    } catch (e) {
      const again = await ahead(s.service_id, s.starts_at); v.svc = s.service_name;
      return again.length ? say(timesUi(L.taken.split("\n")[0], again, "pick"), { offered: again, at: Date.now(), mode: "book", pending: null }) : say(U.nothing);
    }
  };
  const pickAt = (n) => { const s = (state.offered || [])[n - 1]; return s && Date.now() - (state.at || 0) < 3 * 3600e3 ? s : null; };

  if (cmd) {
    const [c, arg] = [cmd.split(":")[0], cmd.slice(cmd.indexOf(":") + 1)];
    if (c === "hi" || c === "menu") { const b = await up();
      if (ctx.bookUrl) {
        if (b) { Object.assign(v, { svc: b.service_name, day: dl(b.day), time: ctx.time(b.starts_at) }); return say({ type: "cta", body: U.hiBack, button: U.myPage, url: ctx.home || bookLink(), footer: U.footer }); }
        const us = await usualSlot();
        if (us) { Object.assign(v, { svc: us.service_name, day: dl(us.day), time: ctx.time(us.starts_at) }); return say({ type: "buttons", body: U.usualQ, footer: U.footer, buttons: [{ id: "@yes", title: U.bookIt }, { id: "@book", title: U.other }] }, { pending: us }); }
        return say({ type: "cta", body: U.hiNew, button: U.pickTime, url: bookLink(), footer: U.footer }); }
      if (b) { Object.assign(v, { svc: b.service_name, day: dl(b.day), time: ctx.time(b.starts_at) }); return say({ ...menu(true), body: U.welcomeBack }); } return say({ ...menu(false), body: U.welcome }); }
    if (c === "book") return bookFlow();
    if (c === "svc") return times(arg);
    if (c === "pick") { const s = pickAt(+arg); if (!s) return state.svc ? times(state.svc) : bookFlow(); return confirmBox(s, [{ id: "@yes", title: U.yes }, { id: `@svc:${s.service_id}`, title: U.other }], U.confirmQ); }
    if (c === "yes") { if (!state.pending) return bookFlow(); return doBook(state.pending); }
    if (c === "prices" && ctx.bookUrl) { v.list = ctx.services.slice(0, 8).map((s) => `• ${s.name}${svcDesc(s) ? " — " + svcDesc(s) : ""}`).join("\n"); return toPage(U.pricesT); }
    if (c === "prices") return say({ type: "list", body: U.pricesB, button: U.seeSvc, sections: [{ title: ctx.biz, rows: ctx.services.slice(0, 10).map((s) => ({ id: `@svc:${s.id}`, title: s.name, description: svcDesc(s) || "—" })) }] });
    if (c === "where") { v.loc = ctx.loc || ""; v.map = ""; if (ctx.map) return say({ type: "cta", body: ctx.loc ? `📍 *${ctx.biz}*\n${ctx.loc}` : `📍 *${ctx.biz}*`, button: U.openMaps, url: ctx.map }); return say(ctx.loc ? F(L.where) : L.nowhere); }
    if (c === "human") return say(U.humanB, { human: Date.now() + 12 * 3600e3 });
    if (c === "mine") { const b = await up();
      if (ctx.bookUrl) { if (!b) return toPage(U.noMine); Object.assign(v, { svc: b.service_name, day: dl(b.day), time: ctx.time(b.starts_at) });
        return say({ type: "cta", body: U.mineT, button: U.manage, url: ctx.passUrl ? ctx.passUrl(b.id) : ctx.home }, { booking: b }); }
      if (!b) return say({ ...menu(false), body: U.noMine });
      Object.assign(v, { svc: b.service_name, day: dl(b.day), time: ctx.time(b.starts_at) });
      return say({ type: "buttons", body: U.mineB, buttons: [{ id: "@move", title: U.move }, { id: "@cancel", title: U.cancel }, { id: "@keep", title: U.keep }] }, { booking: b }); }
    if (c === "keep") return say(U.keepOk);
    if (c === "move") { const b = await up(); if (!b) return say({ ...menu(false), body: U.noMine }); v.svc = b.service_name;
      const offered = await ahead(b.service_id, b.starts_at); if (!offered.length) return say(U.nothing);
      return say(timesUi(U.moveQ, offered, "mv"), { offered, at: Date.now(), mode: "move", booking: b }); }
    if (c === "mv") { const s = pickAt(+arg); if (!s) return say({ ...menu(true), body: U.fallbackB });
      return confirmBox(s, [{ id: "@mvyes", title: U.moveYes }, { id: "@move", title: U.other }], U.moveConfirm); }
    if (c === "mvyes") { const s = state.pending, b = state.booking; if (!s || !b || !ctx.move) return say({ ...menu(true), body: U.fallbackB });
      try { const r = await ctx.move(b.id, s); Object.assign(v, { svc: b.service_name, day: dl(s.day), time: ctx.time(s.starts_at) });
        return r && r.pass ? say({ type: "cta", body: U.moveOk, button: U.viewPass, url: r.pass }, { pending: null, offered: [] }) : say(U.moveOk, { pending: null, offered: [] });
      } catch (e) { const offered = await ahead(b.service_id, b.starts_at); v.svc = b.service_name; return say(timesUi(U.moveFail, offered, "mv"), { offered, at: Date.now(), mode: "move" }); } }
    if (c === "cancel") { const b = await up(); if (!b) return say({ ...menu(false), body: U.noMine });
      Object.assign(v, { svc: b.service_name, day: dl(b.day), time: ctx.time(b.starts_at) });
      return say({ type: "buttons", body: U.cancelQ, buttons: [{ id: "@cancelyes", title: U.cancelYes }, { id: "@keep", title: U.cancelNo }] }, { booking: b }); }
    if (c === "cancelyes") { const b = state.booking; if (!b || !ctx.cancel) return say({ ...menu(false), body: U.fallbackB });
      try { await ctx.cancel(b.id); return say({ type: "buttons", body: U.cancelled, buttons: [{ id: "@book", title: U.book }] }, { booking: null }); }
      catch (e) { return say(U.cancelFail, { booking: null }); } }
    if (c === "done") { // the customer finished the booking form inside WhatsApp
      const b = ctx.bookingInfo ? await ctx.bookingInfo(arg).catch(() => null) : null; if (!b) return say({ ...menu(false), body: U.fallbackB });
      Object.assign(v, { svc: b.service_name, day: dl(b.day), time: ctx.time(b.starts_at), dep: ctx.money(b.deposit || 0), addr: ctx.loc ? `\n📍 ${ctx.loc}` : "" });
      return b.held ? say({ type: "cta", body: U.heldB, button: U.payBtn, url: b.pass }) : say({ type: "cta", body: U.bookedB, button: U.viewPass, url: b.pass });
    }
    if (ctx.bookUrl) return toPage(U.fallT);
    return say({ ...menu(false), body: U.fallbackB });
  }

  // Typed messages. A bare number picks one of the times we just offered and books it straight away.
  const pick = norm.match(/^\s*(?:book\s*|#)?([1-9]|10)\s*$/i);
  if (pick && state.offered && state.offered.length) {
    const s = state.offered[+pick[1] - 1];
    if (!s) return say({ ...menu(false), body: U.fallbackB });
    if (state.mode === "move") return confirmBox(s, [{ id: "@mvyes", title: U.moveYes }, { id: "@move", title: U.other }], U.moveConfirm);
    if (Date.now() - (state.at || 0) > 3 * 3600e3) { const again = await ahead(s.service_id); v.svc = s.service_name; return again.length ? say(timesUi(L.stale.split("\n")[0], again, "pick"), { offered: again, at: Date.now(), mode: "book" }) : say(U.nothing); }
    return doBook(s);
  }
  if (SLOT_RX.person.test(norm)) return slotBrain(ctx, "@human", { ...state, lang });
  if (SLOT_RX.change.test(norm)) return slotBrain(ctx, "@mine", { ...state, lang });
  if (SLOT_RX.where.test(norm)) return slotBrain(ctx, "@where", { ...state, lang });
  if (SLOT_RX.price.test(norm)) return slotBrain(ctx, "@prices", { ...state, lang });

  // Availability: which day, which part of the day.
  let day = null;
  if (SLOT_RX.tomorrow.test(norm)) day = ctx.addDays(ctx.today, 1);
  else if (SLOT_RX.today.test(norm)) day = ctx.today;
  else { const wd = SLOT_WD.findIndex((rx) => rx.test(norm)); if (wd >= 0) for (let i = 0; i < 7; i++) { const k = ctx.addDays(ctx.today, i); if (ctx.weekdayOf(k) === wd) { day = k; break; } } }
  const part = SLOT_RX.morning.test(norm) ? "morning" : SLOT_RX.evening.test(norm) ? "evening" : SLOT_RX.afternoon.test(norm) ? "afternoon" : null;
  if (day || part || SLOT_RX.avail.test(norm)) {
    if (!day && !part && /\b(book|appoint)/i.test(norm) && !/free|availab|when|today|tomorrow/i.test(norm)) return bookFlow();
    const want = day || ctx.today;
    const pickFrom = async (k) => uniq(svcFilter((await ctx.slotsFor(k)).filter((s) => !part || partOf(s.starts_at) === part)).map((s) => ({ ...s, day: k })));
    v.day = dl(want); v.part = part ? L.parts[part] : "";
    let offered = slotSpread(await pickFrom(want), 10);
    if (ctx.bookUrl) { // one message: a few times, and one tap to the page with that day open
      let k = want, all = await pickFrom(want);
      for (let i = 1; !all.length && i <= 14; i++) { k = ctx.addDays(want, i); all = await pickFrom(k); }
      if (!all.length) return say(U.nothing);
      if (k !== want) { v.next = dl(k); }
      const few = slotSpread(all, 4); v.times = few.map((x) => ctx.time(x.starts_at)).join(" · ") + (all.length > few.length ? slotFill(U.more, { n: all.length - few.length }) : "");
      if (k !== want) v.day = dl(k);
      return toPage(U.freeT, { day: k, svc: ctx.services.length > 1 && all.every((x) => x.service_id === all[0].service_id) ? all[0].service_id : "" }); }
    if (offered.length) return say(timesUi(U.freeB, offered, "pick"), { offered, at: Date.now(), mode: "book" });
    for (let i = 1; i <= 14; i++) { const k = ctx.addDays(want, i); offered = slotSpread(await pickFrom(k), 10); if (offered.length) { v.next = dl(k); return say(timesUi(U.noneB, offered, "pick"), { offered, at: Date.now(), mode: "book" }); } }
    return say(U.nothing);
  }
  if (SLOT_RX.greet.test(norm) || !state.lang) return slotBrain(ctx, "@hi", { ...state, lang });
  if (ctx.bookUrl) return toPage(U.fallT);
  return say({ type: "buttons", body: U.fallbackB, buttons: [{ id: "@book", title: U.book }, { id: "@prices", title: U.prices }, { id: "@human", title: U.human }] });
}

// ---------- The booking form that opens inside WhatsApp (a WhatsApp Flow) ----------
// Three screens: pick service + day → pick time + name → done. Labels come from the server, so one form serves every language.
const SLOT_FLOW_EX = {
  BOOK: { intro: "Choose what you'd like and when.", l_service: "Service", l_date: "Day", l_next: "See free times",
    services: [{ id: "s1", title: "Haircut", description: "AED 80 · 45 min" }], min_date: "2026-12-01", max_date: "2026-12-31", unavailable_dates: ["2026-12-25"] },
  TIMES: { heading: "Haircut", sub: "Tomorrow · AED 80", l_time: "Time", l_name: "Your name", l_updates: "Send me reminders and offers on WhatsApp", l_book: "Book",
    slots: [{ id: "2026-12-02T14:00:00.000Z", title: "6:00 PM" }], name: "Sara", service: "s1", date: "2026-12-02" },
  DONE: { title: "You're booked ✅", body: "Haircut · Tomorrow 6:00 PM", l_done: "Done", booking_id: "b1" },
};
function slotSchema(ex) {
  const t = (x) => Array.isArray(x) ? { type: "array", items: x.length && typeof x[0] === "object" ? { type: "object", properties: Object.fromEntries(Object.keys(x[0]).map((k) => [k, { type: "string" }])) } : { type: "string" } }
    : { type: typeof x === "boolean" ? "boolean" : typeof x === "number" ? "number" : "string" };
  return Object.fromEntries(Object.entries(ex).map(([k, x]) => [k, { ...t(x), __example__: x }]));
}
const SLOT_FLOW = {
  version: "6.0", data_api_version: "3.0", routing_model: { BOOK: ["TIMES"], TIMES: ["DONE"], DONE: [] },
  screens: [
    { id: "BOOK", title: "Book", data: slotSchema(SLOT_FLOW_EX.BOOK), layout: { type: "SingleColumnLayout", children: [
      { type: "TextSubheading", text: "${data.intro}" },
      { type: "Dropdown", name: "service", label: "${data.l_service}", required: true, "data-source": "${data.services}" },
      { type: "DatePicker", name: "date", label: "${data.l_date}", required: true, "min-date": "${data.min_date}", "max-date": "${data.max_date}", "unavailable-dates": "${data.unavailable_dates}" },
      { type: "Footer", label: "${data.l_next}", "on-click-action": { name: "data_exchange", payload: { service: "${form.service}", date: "${form.date}" } } },
    ] } },
    { id: "TIMES", title: "Choose a time", data: slotSchema(SLOT_FLOW_EX.TIMES), layout: { type: "SingleColumnLayout", children: [
      { type: "TextHeading", text: "${data.heading}" },
      { type: "TextBody", text: "${data.sub}" },
      { type: "RadioButtonsGroup", name: "slot", label: "${data.l_time}", required: true, "data-source": "${data.slots}" },
      { type: "TextInput", name: "name", label: "${data.l_name}", "input-type": "text", required: true, "init-value": "${data.name}" },
      { type: "OptIn", name: "updates", label: "${data.l_updates}" },
      { type: "Footer", label: "${data.l_book}", "on-click-action": { name: "data_exchange", payload: { slot: "${form.slot}", name: "${form.name}", updates: "${form.updates}", service: "${data.service}", date: "${data.date}" } } },
    ] } },
    { id: "DONE", title: "Booked", terminal: true, success: true, data: slotSchema(SLOT_FLOW_EX.DONE), layout: { type: "SingleColumnLayout", children: [
      { type: "TextHeading", text: "${data.title}" },
      { type: "TextBody", text: "${data.body}" },
      { type: "Footer", label: "${data.l_done}", "on-click-action": { name: "complete", payload: { booking_id: "${data.booking_id}" } } },
    ] } },
  ],
};

// What the form shows next. req: { action: "INIT" | "BACK" | "data_exchange", screen, data, lang }
async function slotFlow(ctx, req) {
  const lang = SLOT_U[req.lang] ? req.lang : "en", U = { ...SLOT_U.en, ...SLOT_U[lang] }, L = SLOT_T[lang], d = req.data || {};
  const dl = (k) => k === ctx.today ? L.today : k === ctx.addDays(ctx.today, 1) ? L.tomorrow : ctx.dayName(k, lang);
  const svcById = (id) => ctx.services.find((s) => String(s.id) === String(id));
  const book = async (error) => {
    const max = ctx.addDays(ctx.today, 30), open = ctx.openDays ? new Set(await ctx.openDays(null)) : null, closed = [];
    if (open) for (let i = 0; i <= 30; i++) { const k = ctx.addDays(ctx.today, i); if (!open.has(k)) closed.push(k); }
    return { screen: "BOOK", data: { intro: U.fIntro, l_service: U.fSvc, l_date: U.fDate, l_next: U.fNext, min_date: ctx.today, max_date: max, unavailable_dates: closed,
      services: ctx.services.slice(0, 50).map((s) => ({ id: String(s.id), title: slotCut(s.name, 30), description: slotCut([s.price ? ctx.money(s.price) : "", s.duration_min ? `${s.duration_min} min` : ""].filter(Boolean).join(" · "), 300) })),
      ...(error ? { error_message: error } : {}) } };
  };
  const freeOn = async (svc, date) => (await ctx.slotsFor(date)).filter((s) => String(s.service_id) === String(svc))
    .filter((x, i, all) => all.findIndex((y) => y.starts_at === x.starts_at) === i);
  const times = async (svc, date, error) => {
    const s = svcById(svc), slots = await freeOn(svc, date);
    if (!s) return book();
    if (!slots.length) return error ? book(error) : book(U.fNone);
    return { screen: "TIMES", data: { heading: s.name, sub: [slotCap(dl(date)), s.price ? ctx.money(s.price) : "", s.duration_min ? `${s.duration_min} min` : ""].filter(Boolean).join(" · "),
      l_time: U.fTime, l_name: U.fName, l_updates: U.fUpd, l_book: U.fBook, name: ctx.name || "", service: String(svc), date,
      slots: slots.slice(0, 20).map((x) => ({ id: x.starts_at, title: ctx.time(x.starts_at) })), ...(error ? { error_message: error } : {}) } };
  };
  if (req.action === "INIT" || req.action === "BACK") return book();
  if (req.screen === "BOOK") return times(d.service, d.date);
  if (req.screen === "TIMES") {
    const slot = (await freeOn(d.service, d.date)).find((x) => new Date(x.starts_at).getTime() === new Date(d.slot).getTime());
    if (!slot) return times(d.service, d.date, U.fTaken);
    let r; try { r = await ctx.book({ ...slot, day: d.date, name: String(d.name || "").trim().slice(0, 80) }); } catch (e) { return times(d.service, d.date, U.fTaken); }
    if (d.updates === true || d.updates === "true") { try { await (ctx.optIn && ctx.optIn(d.name)); } catch (e) { /* consent is optional */ } }
    const v = { svc: slot.service_name, day: dl(d.date), time: ctx.time(slot.starts_at), dep: ctx.money(r.deposit || 0) };
    return { screen: "DONE", data: { title: r.held ? U.fHeldT : U.fDoneT, body: slotFill(r.held ? U.fHeldB : U.fDoneB, v), l_done: U.fDone, booking_id: String(r.id || "") } };
  }
  return book();
}
export { slotBrain, slotLang, slotFlow, slotAsText, SLOT_FLOW };
