/* Slot schedule parser: turns "how I work" in plain language into services + weekly hours.
   Runs in the browser, no AI service needed. Designed to be swapped for an LLM call later. */
(function (root) {
  "use strict";
  const DAY = "(sun(?:day)?s?|mon(?:day)?s?|tue(?:s|sday)?s?|wed(?:nesday)?s?|thu(?:rs|rsday|r)?s?|fri(?:day)?s?|sat(?:urday)?s?)";
  const DAY_IDX = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  const dayIdx = (w) => DAY_IDX[w.toLowerCase().slice(0, 3)];
  const MER = "(a\\.?m\\.?|p\\.?m\\.?)";
  const CUR = [
    [/₹|\brs\.?|\binr\b|rupees?/i, "INR"], [/\baed\b|\bdhs?\b|dirhams?/i, "AED"], [/\bsar\b|riyals?/i, "SAR"],
    [/\bqar\b/i, "QAR"], [/£|\bgbp\b|pounds?/i, "GBP"], [/€|\beur\b|euros?/i, "EUR"], [/\bkes\b|\bksh\b/i, "KES"],
    [/\bngn\b|naira|₦/i, "NGN"], [/\$|\busd\b|dollars?/i, "USD"],
  ];
  const CUR_RX = "(?:₹|rs\\.?|inr|aed|dhs?|sar|qar|usd|\\$|£|gbp|€|eur|kes|ksh|ngn|₦)";

  function range(a, b) { const out = []; let d = a; for (let i = 0; i < 7; i++) { out.push(d); if (d === b) break; d = (d + 1) % 7; } return out; }

  function parseDays(t) {
    const set = new Set();
    let s = t;
    if (/\b(daily|every ?day|all week|7 days)\b/i.test(s)) [0, 1, 2, 3, 4, 5, 6].forEach((d) => set.add(d));
    if (/\bweekdays?\b/i.test(s)) [1, 2, 3, 4, 5].forEach((d) => set.add(d));
    if (/\bweekends?\b/i.test(s)) [6, 0].forEach((d) => set.add(d));
    const rx = new RegExp("\\b" + DAY + "\\s*(?:to|-|–|through|thru|till|until)\\s*" + DAY + "\\b", "gi");
    s = s.replace(rx, (m, a, b) => { range(dayIdx(a), dayIdx(b)).forEach((d) => set.add(d)); return " "; });
    const one = new RegExp("\\b" + DAY + "\\b", "gi");
    let m; while ((m = one.exec(s))) set.add(dayIdx(m[1]));
    return [...set].sort((a, b) => a - b);
  }

  function to24(h, m, mer) {
    h = +h; m = +(m || 0);
    if (mer) { const pm = /p/i.test(mer); if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; }
    return h * 60 + m;
  }
  function parseTimes(t) {
    const rx = new RegExp("(\\d{1,2})(?::(\\d{2}))?\\s*" + MER + "?\\s*(?:to|-|–|till|until)\\s*(\\d{1,2})(?::(\\d{2}))?\\s*" + MER + "?", "gi");
    const out = []; let m;
    while ((m = rx.exec(t))) {
      const [, h1, m1, a1, h2, m2, a2] = m;
      if (+h1 > 23 || +h2 > 23) continue;
      let s, e;
      if (a1 || a2) {
        const mer1 = a1 || ((+h1 <= +h2 || +h2 === 12) ? a2 : (/p/i.test(a2) ? "am" : "pm"));
        s = to24(h1, m1, mer1); e = to24(h2, m2, a2 || a1);
        if (e <= s && !a2) e += 12 * 60;
      } else {
        s = to24(h1, m1); e = to24(h2, m2);
        if (+h1 < 8) { s += 720; e += 720; }
        if (e <= s) e += 720;
      }
      if (e > s && e <= 24 * 60) out.push([s, e]);
    }
    return out;
  }
  function partOfDay(t) {
    const w = [];
    if (/\bmornings?\b/i.test(t)) w.push([9 * 60, 12 * 60]);
    if (/\bafternoons?\b/i.test(t)) w.push([12 * 60, 17 * 60]);
    if (/\bevenings?\b/i.test(t)) w.push([17 * 60, 20 * 60]);
    if (/\bnights?\b/i.test(t)) w.push([19 * 60, 22 * 60]);
    return w;
  }
  function parseDuration(t) {
    let m;
    if ((m = t.match(/(\d{1,3})\s*-?\s*(?:min|mins|minutes?)\b/i))) return +m[1];
    if ((m = t.match(/(\d+(?:\.\d+)?)\s*-?\s*(?:hours?|hrs?)\b(?!\s*(?:pack|package))/i)) && !/per\s+hour/i.test(t.slice(m.index - 4, m.index + m[0].length + 2))) return Math.round(+m[1] * 60);
    if (/\bhalf an hour\b/i.test(t)) return 30;
    if (/\ban hour\b/i.test(t)) return 60;
    return null;
  }
  function parsePrice(t) {
    let m;
    const a = new RegExp(CUR_RX + "\\s*([\\d,]+(?:\\.\\d+)?)", "i");
    const b = new RegExp("([\\d,]+(?:\\.\\d+)?)\\s*(?:rupees?|rs\\b|inr\\b|aed\\b|dirhams?|dhs?\\b|sar\\b|riyals?|usd\\b|dollars?|gbp\\b|pounds?|eur\\b|euros?|kes\\b|ngn\\b)", "i");
    if ((m = t.match(a)) || (m = t.match(b))) {
      const cur = (CUR.find(([rx]) => rx.test(m[0])) || [])[1] || null;
      return { price: +m[1].replace(/,/g, ""), currency: cur };
    }
    if (/\bfree\b/i.test(t)) return { price: 0, currency: null };
    if ((m = t.match(/\b(?:at|for|costs?|fee(?: of)?|price(?: of)?)\s+([\d,]{2,})(?!\s*(?::|am|pm|min|hour))/i))) return { price: +m[1].replace(/,/g, ""), currency: null };
    return null;
  }
  function parseSessions(t, days) {
    let m;
    if ((m = t.match(/(\d{1,3})\s*-?\s*(?:class|session|lesson|visit|consult(?:ation)?)(?:e?s)?\s*(?:pack|package|bundle|pass|plan)/i))) return +m[1];
    if ((m = t.match(/(?:pack|package|bundle|pass) of (\d{1,3})/i))) return +m[1];
    if ((m = t.match(/(\d{1,3})\s*-?\s*(?:class|session|lesson)(?:e?s)?\b/i)) && /(month|pack|package|bundle)/i.test(t)) return +m[1];
    if (/per month|a month|monthly|\/\s*month/i.test(t) && days.length) return days.length * 4;
    return 1;
  }
  function parseMode(t) {
    if (/\b(online|video|zoom|virtual|google meet|teams call|remote)\b/i.test(t)) return "online";
    if (/\bhome[- ]visits?\b|\bat (?:your|the client'?s?) home\b|\bhouse calls?\b/i.test(t)) return "home";
    return "venue";
  }
  const FILL = /^(?:and|plus|also|then|i|we|my|our|on|every|so|but|,|-)+\s+/i;
  function tidyName(n) {
    n = n.replace(/\s+/g, " ").trim().replace(/[,.;:]+$/, "");
    while (FILL.test(n)) n = n.replace(FILL, "");
    n = n.replace(/\bslots?\b/i, "session").replace(/\bconsults\b/i, "consult").replace(/\bconsultations\b/i, "consultation")
         .replace(/\bclasses\b/i, "class").replace(/\blessons\b/i, "lesson").replace(/\bsessions\b/i, "session").replace(/\bappointments\b/i, "appointment");
    if (!n || /^\d/.test(n) && n.length < 3) return "";
    return n.charAt(0).toUpperCase() + n.slice(1);
  }
  function parseName(clause) {
    const stop = "(?=\\s+(?:on|every|from|at|for|in|between|each|daily|weekdays?|weekends?|mornings?|evenings?|afternoons?)\\b|\\s+" + DAY + "\\b|\\s+\\d|\\s*[,.;(₹$£€]|$)";
    let m = clause.match(new RegExp("\\b(?:i|we)\\s+(?:also\\s+)?(?:take|do|teach|offer|run|give|provide|have|see patients for|host)\\s+(.+?)" + stop, "i"));
    if (m) return tidyName(m[1]);
    const first = clause.search(new RegExp("\\b" + DAY + "\\b|\\d|\\b(?:daily|weekdays?|weekends?|mornings?|evenings?|afternoons?|every)\\b", "i"));
    const head = first > 0 ? clause.slice(0, first) : "";
    return tidyName(head.replace(/\b(?:on|from|at)\s*$/i, ""));
  }

  function parseSchedule(text, defaults) {
    defaults = defaults || {};
    const res = { display_name: null, currency: null, services: [] };
    if (!text || !text.trim()) return res;
    let src = text.replace(/\b(?:1|one)[- ]on[- ](?:1|one)\b/gi, "one-on-one").replace(/\b(Dr|Mr|Mrs|Ms|Prof|St)\./g, "$1§");
    const nm = src.match(/\b(?:[Ii]['’]?m|[Ii] am|[Tt]his is|[Mm]y name is|[Ww]e are|[Ww]e['’]re)\s+((?:Dr§?|Mr§?|Mrs§?|Ms§?|Prof§?)?\s*[A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*){0,3})/);
    if (nm) res.display_name = nm[1].replace(/§/g, ".").trim();
    const clauses = src.split(/(?<=[.!;\n])\s+|\s*,?\s+\b(?:plus|and also|also)\b\s+/i).map((c) => c.trim()).filter(Boolean);
    let last = null, lastDays = null;
    for (let raw of clauses) {
      const c = raw.replace(/§/g, ".");
      if (nm && c.replace(/[.!]\s*$/, "").trim() === ("I'm " + res.display_name)) continue;
      let days = parseDays(c), times = parseTimes(c);
      const pod = partOfDay(c);
      const price = parsePrice(c), dur = parseDuration(c), mode = parseMode(c);
      if (price && price.currency && !res.currency) res.currency = price.currency;
      const isNew = days.length || times.length;
      const sess = parseSessions(c, days);
      if (!isNew && last && sess > 1 && price) {
        const pk = { ...last, name: (parseName(c) && !/^\d/.test(parseName(c)) ? parseName(c) : `${sess}-session package`), price: price.price, sessions: sess, windows: last.windows.map((w) => ({ ...w })) };
        if (dur) pk.duration_min = dur;
        res.services.push(pk); continue;
      }
      if (!isNew) {
        if (last) { if (dur && !last._durSet) { last.duration_min = dur; last._durSet = true; } if (price && last.price == null) last.price = price.price; }
        continue;
      }
      if (!days.length) days = lastDays || [1, 2, 3, 4, 5];
      if (!times.length) times = pod.length ? pod : [[9 * 60, 17 * 60]];
      const svc = {
        name: parseName(c) || (mode === "online" ? "Online session" : "Session"),
        duration_min: dur || (/\b(batch|batches|group|class)\b/i.test(c) ? Math.min(240, times[0][1] - times[0][0]) : 60),
        _durSet: !!dur,
        price: price ? price.price : null,
        sessions: parseSessions(c, days),
        capacity: (() => { const m = c.match(/\b(?:batch(?:es)?|groups?|class(?:es)?) of (\d{1,3})\b|\bup to (\d{1,3}) (?:people|students|participants|guests|clients)\b|\bmax(?:imum)? (\d{1,3})\b|\b(\d{1,3}) (?:seats|spots|places)\b/i); return m ? Math.max(2, +(m[1] || m[2] || m[3] || m[4])) : 1; })(),
        mode,
        windows: days.flatMap((d) => times.map(([s, e]) => ({ weekday: d, start: s, end: e }))),
      };
      res.services.push(svc); last = svc; lastDays = days;
    }
    res.services.forEach((s) => { if (s.price == null) s.price = 0; delete s._durSet; });
    if (!res.currency) res.currency = defaults.currency || null;
    return res;
  }

  root.SlotParser = { parseSchedule };
  if (typeof module !== "undefined") module.exports = { parseSchedule };
})(typeof window !== "undefined" ? window : globalThis);
