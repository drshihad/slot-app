/* Slot — owner side (dashboard, onboarding, setup, WhatsApp connect). Loaded on demand by app.js; shares its scope. */
"use strict";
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
  let me = await api.myProvider();
  if (!me && !DEMO) { // invited team member? Link their email to the business and open its day.
    const teams = await api.teamClaim().catch(() => []);
    if (teams.length) { let pick = 0; try { pick = Math.max(0, teams.findIndex((x) => x.provider_id === localStorage.getItem("slot_team_pid"))); } catch {}
      const m = teams[pick]; TEAM_CTX = { pid: m.provider_id, role: m.role, staffId: m.staff_id, name: m.name, all: teams };
      me = await api.providerById(m.provider_id); }
  }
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
  // How clients can pay: from the template (and its deposit/prepay bricks) until the owner changes it.
  const onbRule = () => { if (!prov.pay_rules || !prov._payTouched && !prov._payInit) { prov.pay_rules = pb ? ruleFromTemplate(pb.o, bricks) : { options: ["visit"], deposit: { type: "pct", value: 20 }, full_discount_pct: 0 }; prov._payInit = true; } return prov.pay_rules; };
  // Who takes bookings: just the owner, or a team (each person gets their own calendar).
  const TEAMY = /salon|barber|spa|dent|gp|clinic|physio|derma|nail|lash|brow|massage|gym|football|academy|swim|martial|tuition|school|vet|groom|car|studio/;
  let crew = { on: false, names: ["", ""] };
  const crewBlock = () => `<div class="onb-q">${t("Who takes bookings?")}</div>
    <div class="seg"><button data-crew="0" class="${crew.on ? "" : "on"}">${t("Just me")}</button><button data-crew="1" class="${crew.on ? "on" : ""}">${t("Me + my team")}</button></div>
    ${crew.on ? `<div class="stack" style="gap:8px;margin-top:8px">${crew.names.map((n, i) => `<div class="row"><input class="input" data-crewn="${i}" value="${esc(n)}" placeholder="${esc(t("Name, e.g. Sara"))}" maxlength="60">${crew.names.length > 1 ? `<button class="x" data-crewx="${i}" aria-label="Remove">✕</button>` : ""}</div>`).join("")}
      <button class="link small" id="crewadd">＋ ${t("Add another person")}</button>
      <p class="tiny faint">${t("Each person gets their own calendar, so two can be booked at the same time. Add services, hours and sign-ins later in Setup → Team.")}</p></div>` : ""}`;
  const bindCrew = () => {
    $app.querySelectorAll("[data-crew]").forEach((b) => b.onclick = () => { readInv(); crew.on = b.dataset.crew === "1"; draw(); });
    $app.querySelectorAll("[data-crewn]").forEach((i) => i.oninput = () => { crew.names[+i.dataset.crewn] = i.value; });
    $app.querySelectorAll("[data-crewx]").forEach((b) => b.onclick = () => { readInv(); crew.names.splice(+b.dataset.crewx, 1); draw(); });
    const ca = document.getElementById("crewadd"); if (ca) ca.onclick = () => { readInv(); crew.names.push(""); draw(); };
  };
  const choosePlaybook = (id) => { pb = PBK.byId(id); if (!pb) return; const o = pb.o; crew.on = TEAMY.test(pb.id); prov._payInit = false; prov._payTouched = false;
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
      ${draft ? crewBlock() : ""}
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
    bindInv(); bindBricks(); bindCrew();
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
      <div class="onb-q">How can clients pay?</div>
      ${payRulesHtml(onbRule(), prov.currency)}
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
      { cta: anyActive || !onbRule().options.some((o) => o === "full" || o === "deposit") ? "Continue" : "Continue — connect later", secondary: "" });
    bindPayRules($app.querySelector(".prules"), onbRule(), () => { prov._payTouched = true; draw(); });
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
        if (!prov._payTouched) prov.pay_rules = ruleFromTemplate(o, bricks);
        const t = o.terms || [];
        prov.crm = { journeys: { thanks: !!bricks.thanks, rebook: !!bricks.rebook, birthday: !!bricks.birthday, winback: !!bricks.winback, package: !!bricks.pack },
          playbook: { id: pb.id, name: pb.name, icon: pb.icon, rebook_days: o.rebook || 0, todo: Object.keys(todos).filter((k) => todos[k] || (o.must || []).includes(k)), done: [], must: o.must || [],
            terms: t.length ? { client: t[0], clients: t[1], session: t[2] } : null } };
        const club = defaultClub({ ...prov }, o.club || "stamps");
        if (!bricks.club) Object.keys(club).forEach((k) => { if (club[k] && typeof club[k] === "object" && "on" in club[k] && k !== "gifts") club[k].on = false; });
        club.gifts = { ...(club.gifts || {}), on: !!bricks.gifts }; club.on = !!(bricks.club || bricks.gifts); prov.club = club; }
      { const r = cleanRule(payRule({ ...prov, pay_rules: onbRule() })); prov.pay_rules = r; Object.assign(prov, policyOf(r)); }
      const { wa_mode, _payTouched, _payInit, ...provCols } = prov;
      const p = { ...provCols, pay_policy: online ? prov.pay_policy : "venue", payment_mode: online && (prov.pay_rules.options || []).some((o) => o === "full" || o === "deposit") ? "link" : "venue",
        upi_id: prov.upi_id || null, handle: DEMO ? "demo" : prov.handle };
      try {
        await api.saveSetup({ provider: p, services: draft.services, hours: draft.hours });
        if (crew.on) for (const n of crew.names.map((x) => x.trim()).filter(Boolean)) await api.saveStaff({ name: n.slice(0, 60), role: "staff", bookable: true, service_ids: null, hours: [] }).catch(() => {});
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
  const prules = cleanRule(payRule(prov));
  const hasUpfront = () => prules.options.some((o) => o === "full" || o === "deposit") || services.some((x) => x.pay_rules && x.pay_rules.options.some((o) => o === "full" || o === "deposit"));
  prov.gateway = prov.gateway || (prov.currency === "INR" ? "upi" : "stripe");
  const target = isNew ? $app : document.getElementById("panel");
  const draw = () => {
    const svcOpts = (sel) => `<option value="">All services</option>${services.filter((s) => s.name.trim()).map((s) => `<option value="${esc(s.key)}" ${sel === s.key ? "selected" : ""}>${esc(s.name)}</option>`).join("")}`;
    target.innerHTML = `<div class="${isNew ? "wrap " : ""}stack-lg" ${isNew ? 'id="onb"' : ""}>
      ${isNew ? topbar() + `<div class="stack"><h1 style="font-size:32px">Set up your booking link</h1><p class="muted">You can change everything later.</p></div>` + demoBanner() : ""}
      ${!isNew ? `<button class="team-card" id="openteam"><span class="tc-ic">👥</span><span class="grow"><b>${t("Team & rooms")}</b><small>${t("Add stylists, therapists, doctors or coaches · managers and admins · rooms and chairs")}</small></span><span class="tc-go">›</span></button>` : ""}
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
          <div><span class="small" style="font-weight:600">Days</span>${dayChips(s.days, i)}</div>
          <button type="button" class="inv-where" data-spr="${i}">💳 ${s.pay_rules ? esc(ruleSummary(payRule(prov, s), prov.currency)) : "Payment: business default"} <span>›</span></button></div>`).join("")}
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
        ${payRulesHtml(prules, prov.currency)}
        ${hasUpfront() ? `<div><span class="small" style="font-weight:600">How clients pay online</span>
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
    const ot = document.getElementById("openteam"); if (ot) ot.onclick = () => { const m = sheet(`<div id="tpw"><div class="empty">Loading…</div></div>`); teamPanel(m.el.querySelector("#tpw"), prov).catch((e) => toast(errMsg(e))); };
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
    const pr = target.querySelector(".prules"); if (pr) bindPayRules(pr, prules, () => { read(); draw(); });
    target.querySelectorAll("[data-spr]").forEach((b) => b.onclick = () => { read(); servicePaySheet(services[+b.dataset.spr], { ...prov, pay_rules: cleanRule(prules) }, () => draw()); });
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
      if (prules.options.includes("deposit") && !(prules.deposit.value > 0)) return toast("Set the deposit amount.");
      prov.pay_rules = cleanRule(prules); Object.assign(prov, policyOf(prules));
      if (hasUpfront()) {
        if (prov.gateway === "upi" && !/^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,64}$/.test(prov.upi_id || "")) return toast("Add your UPI ID, like name@okhdfcbank.");
        if (prov.gateway === "link" && !/^https:\/\//.test(prov.payment_link || "")) return toast("Add your payment link (starting with https://).");
        if (["upi", "razorpay"].includes(prov.gateway) && prov.currency !== "INR") return toast("UPI and Razorpay work with rupee (INR) prices only.");
      }
      prov.payment_mode = hasUpfront() ? "link" : "venue";
      if (!prov.upi_id) prov.upi_id = null;
      const btn = e.currentTarget; btn.disabled = true; btn.textContent = "Saving…";
      try {
        const { id, created_at, ...pv } = prov;
        await api.saveSetup({ provider: pv, services: svcs.map((s) => ({ id: s.id, key: s.key, name: s.name.trim(), duration_min: Math.round(s.duration_min), price: s.price, sessions: Math.round(s.sessions), mode: s.mode || "venue", meet_url: s.meet_url || "",
          kind: s.kind === "class" ? "class" : "appointment", capacity: s.kind === "class" ? Math.round(s.capacity || 2) : 1, lastminute_pct: Math.round(s.lastminute_pct || 0), lastminute_hours: Math.round(s.lastminute_hours || 3), days: svcDays(s.days), pay_rules: s.pay_rules || null })),
          hours: hours.map(({ weekday, start_time, end_time, svc }) => ({ weekday, start_time, end_time, svc: svc && svcs.some((s) => s.key === svc) ? svc : null })) });
        toast(isNew ? "Your link is live 🎉" : "Saved");
        if (isNew) renderLive(await api.myProvider()); else onDone && onDone();
      } catch (err) { toast(errMsg(err)); btn.disabled = false; btn.textContent = isNew ? "Go live" : "Save changes"; }
    };
  };
  draw();
}

// ================= Payment rules editor (business default, onboarding, and per-service overrides) =================
const RULE_SOON = [["💳", "Card on file", "Charged only if they don't show — no-show protection without asking for money upfront"], ["📆", "Instalments", "e.g. 30% to book, 40% at the trial, 30% on the day"], ["👥", "Split between players", "Each player pays their share of a court or pitch"]];
const cleanRule = (r) => ({ options: r.options.slice(), deposit: { type: r.deposit.type, value: Number(r.deposit.value) || 0 }, full_discount_pct: Number(r.full_discount_pct) || 0 });
const ruleSummary = (r, cur) => r.options.map((o) => o === "deposit" ? (r.deposit.type === "fixed" ? `${money(r.deposit.value, cur)} deposit` : `${r.deposit.value}% deposit`) : o === "full" && r.full_discount_pct ? `Pay now −${r.full_discount_pct}%` : PAY_OPTS[o].t).join(" · ");
const ruleFromTemplate = (o, bricks) => (bricks ? bricks.prepay : o.dep === "full") ? { options: ["full", "deposit"], deposit: { type: "pct", value: 30 }, full_discount_pct: 0 }
  : (bricks ? bricks.deposit : typeof o.dep === "number" && o.dep > 0) ? { options: ["deposit", "full"], deposit: { type: "pct", value: typeof o.dep === "number" && o.dep ? o.dep : 20 }, full_discount_pct: 5 }
  : { options: ["visit", "full"], deposit: { type: "pct", value: 20 }, full_discount_pct: 5 };
function payRulesHtml(r, cur) {
  return `<div class="prules">
    <p class="tiny faint">${t("Tick every way clients may pay. They choose when booking; the first one is pre-selected.")}</p>
    <div class="pr-opts">${Object.entries(PAY_OPTS).map(([k, o]) => { const i = r.options.indexOf(k);
      return `<button type="button" class="pr-opt ${i >= 0 ? "on" : ""}" data-po="${k}"><i>${o.i}</i><span><b>${t(o.t)}</b><small>${t({ visit: "Cash, card or UPI when they arrive", deposit: "Part now holds the slot; deposits are kept on a no-show", full: "Strongest protection against no-shows", after: "Tutors, home services: a polite receipt after the session" }[k])}</small></span><em>${i === 0 ? t("Default") : i > 0 ? "✓" : "+"}</em></button>`; }).join("")}</div>
    ${r.options.length > 1 ? `<div class="chips" style="gap:6px"><span class="tiny faint" style="align-self:center">${t("Pre-select:")}</span>${r.options.map((o, i) => `<button type="button" class="chipb ${i === 0 ? "on" : ""}" data-pfirst="${o}">${esc(t(PAY_OPTS[o].t))}</button>`).join("")}</div>` : ""}
    ${r.options.includes("deposit") ? `<div class="pr-sub"><span class="small" style="font-weight:600">${t("Deposit")}</span>
      <div class="seg" style="margin-top:6px"><button type="button" data-pdt="pct" class="${r.deposit.type === "pct" ? "on" : ""}">${t("% of the price")}</button><button type="button" data-pdt="fixed" class="${r.deposit.type === "fixed" ? "on" : ""}">${t("Fixed amount")}</button></div>
      ${r.deposit.type === "pct" ? `<div class="chips" style="margin-top:8px">${[10, 20, 25, 30, 50].map((x) => `<button type="button" class="chipb ${r.deposit.value === x ? "on" : ""}" data-pdv="${x}">${x}%</button>`).join("")}</div>`
        : `<label class="f" style="margin-top:8px"><span>${t("Amount")} (${esc(cur)})</span><input class="input" id="pdfix" type="number" min="1" inputmode="decimal" value="${r.deposit.value || ""}" placeholder="100"></label>`}</div>` : ""}
    ${r.options.includes("full") ? `<div class="pr-sub"><span class="small" style="font-weight:600">${t("Saving for paying now")}</span>
      <div class="chips" style="margin-top:6px">${[0, 5, 10, 15].map((x) => `<button type="button" class="chipb ${r.full_discount_pct === x ? "on" : ""}" data-pfd="${x}">${x ? x + "%" : t("None")}</button>`).join("")}</div>
      <p class="tiny faint" style="margin-top:6px">${t("A small saving turns most clients into prepaid clients — and prepaid clients almost never miss.")}</p></div>` : ""}
    <div class="pr-soon"><span class="tiny faint" style="font-weight:700;letter-spacing:.04em">${t("COMING WITH CARD PAYMENTS")}</span>${RULE_SOON.map(([i, a, b]) => `<div class="pr-opt soon"><i>${i}</i><span><b>${t(a)}</b><small>${t(b)}</small></span><em>${t("Soon")}</em></div>`).join("")}</div>
  </div>`;
}
function bindPayRules(root, r, redraw) {
  root.querySelectorAll("[data-po]").forEach((b) => b.onclick = () => { const k = b.dataset.po, i = r.options.indexOf(k);
    if (i >= 0) { if (r.options.length === 1) return toast(t("Keep at least one way to pay.")); r.options.splice(i, 1); } else r.options.push(k); redraw(); });
  root.querySelectorAll("[data-pfirst]").forEach((b) => b.onclick = () => { r.options = [b.dataset.pfirst, ...r.options.filter((o) => o !== b.dataset.pfirst)]; redraw(); });
  root.querySelectorAll("[data-pdt]").forEach((b) => b.onclick = () => { r.deposit = { type: b.dataset.pdt, value: b.dataset.pdt === "pct" ? 20 : 100 }; redraw(); });
  root.querySelectorAll("[data-pdv]").forEach((b) => b.onclick = () => { r.deposit.value = +b.dataset.pdv; redraw(); });
  const fx = root.querySelector("#pdfix"); if (fx) fx.oninput = () => { r.deposit.value = Math.max(0, Number(fx.value) || 0); };
  root.querySelectorAll("[data-pfd]").forEach((b) => b.onclick = () => { r.full_discount_pct = +b.dataset.pfd; redraw(); });
}
// One service with its own rules (bridal: 50% deposit; classes: pay in full).
function servicePaySheet(svc, prov, onDone) {
  const base = payRule(prov), r = cleanRule(payRule(prov, svc)); let own = !!svc.pay_rules;
  const m = sheet("", { onClose: () => onDone && onDone() });
  const paint = () => { m.el.querySelector(".stack").innerHTML = `<h3>💳 ${esc(svc.name || t("This service"))}</h3>
    <div class="seg"><button type="button" data-own="0" class="${own ? "" : "on"}">${t("Business default")}</button><button type="button" data-own="1" class="${own ? "on" : ""}">${t("Its own rules")}</button></div>
    ${own ? payRulesHtml(r, prov.currency) : `<p class="small muted">${esc(ruleSummary(base, prov.currency))}</p>`}
    <button class="btn block" id="spok">${t("Done")}</button>`;
    m.el.querySelectorAll("[data-own]").forEach((b) => b.onclick = () => { own = b.dataset.own === "1"; paint(); });
    if (own) bindPayRules(m.el, r, paint);
    m.el.querySelector("#spok").onclick = () => { if (own && r.options.includes("deposit") && !(r.deposit.value > 0)) return toast(t("Set the deposit amount."));
      svc.pay_rules = own ? cleanRule(r) : null; m.close(); }; };
  paint();
}

// ================= Team & rooms: people who take bookings, their roles, services, hours; rooms and chairs =================
const ROLE_LABEL = { owner: "Owner", manager: "Manager", staff: "Team" };
const hoursText = (hrs) => { if (!hrs || !hrs.length) return "Business hours";
  const byTime = {}; hrs.forEach((h) => { const k = `${h.start_time.slice(0, 5)}–${h.end_time.slice(0, 5)}`; (byTime[k] = byTime[k] || []).push(h.weekday); });
  return Object.entries(byTime).map(([k, d]) => `${[1, 2, 3, 4, 5, 6, 0].filter((x) => d.includes(x)).map((x) => WEEKDAYS[x]).join(" ")} ${k}`).join(" · "); };
async function teamPanel(container, me, onChange) {
  const skin = skinFor(me), role = myRole();
  const svcs = (await api.allServices()).filter((x) => x.active !== false).sort((a, z) => (a.sort || 0) - (z.sort || 0));
  let team = await api.staffAll(), rooms = await api.rooms().catch(() => []);
  const svcText = (ids) => !ids || !ids.length ? "All services" : ids.length === 1 ? ((svcs.find((x) => x.id === ids[0]) || {}).name || "1 service") : `${ids.length} services`;
  const reload = async () => { team = await api.staffAll(); rooms = await api.rooms().catch(() => []); onChange && await onChange(); window.dispatchEvent(new Event("slot:team")); draw(); };
  const draw = () => {
    container.innerHTML = `<div class="stack">
      <section class="card stack">
        <div class="row between"><h3>👥 ${t("Your team")}</h3><span class="pill">${Math.max(1, team.length)}</span></div>
        <p class="small muted">${t("Each person gets their own calendar. Clients pick someone or take \"Any available\" — nobody is ever double-booked.")}</p>
        ${team.length ? team.map((m, i) => `<button class="team-row" data-m="${m.id}">${staffDot(m, i)}<div class="grow"><b>${esc(m.name)}${m.title ? ` <span class="faint" style="font-weight:500">· ${esc(m.title)}</span>` : ""}</b>
            <small>${m.bookable === false ? "Doesn't take bookings" : esc(svcText(m.service_ids)) + " · " + esc(hoursText(m.hours))}</small>
            ${m.role !== "owner" ? `<small>${m.user_id ? "✓ Signed in" : m.email ? "✉ Invited · " + esc(m.email) : "No sign-in yet"}</small>` : ""}</div>
            <span class="rolepill ${m.role}">${t(ROLE_LABEL[m.role])}</span></button>`).join("")
          : `<div class="team-row"><i class="sdot any">✦</i><div class="grow"><b>${t("Just you for now")}</b><small>${t("Add the people who see clients — stylists, therapists, doctors, coaches.")}</small></div></div>`}
        <button class="btn block" id="tadd">＋ ${t("Add a person")}</button>
      </section>
      <section class="card stack">
        <div class="row between"><h3>🚪 ${t("Rooms & equipment")}</h3><span class="pill grey">${t("Optional")}</span></div>
        <p class="small muted">${t("Treatment rooms, dental chairs, pitches. A service that needs one only books when one is free.")}</p>
        ${rooms.map((r) => `<button class="team-row" data-r="${r.id}"><i class="sdot any" style="background:var(--ink-3)">▣</i><div class="grow"><b>${esc(r.name)}</b><small>${r.service_ids && r.service_ids.length ? esc(r.service_ids.map((id) => (svcs.find((x) => x.id === id) || {}).name).filter(Boolean).join(", ")) : "Not used by any service yet"}</small></div><span>›</span></button>`).join("")}
        <button class="btn block ghost" id="radd">＋ ${t("Add a room or chair")}</button>
      </section>
    </div>`;
    container.querySelector("#tadd").onclick = () => person({ name: "", role: "staff", bookable: true, service_ids: null, hours: [] });
    container.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => person({ ...team.find((m) => m.id === b.dataset.m) }));
    container.querySelector("#radd").onclick = () => room({ name: "", service_ids: [] });
    container.querySelectorAll("[data-r]").forEach((b) => b.onclick = () => room({ ...rooms.find((r) => r.id === b.dataset.r) }));
  };
  const svcPicker = (ids, attr) => `<div class="svc-chips"><button type="button" class="chipb ${!ids || !ids.length ? "on" : ""}" data-${attr}="all">${attr === "rs" ? "None" : "All services"}</button>${svcs.map((x) => `<button type="button" class="chipb ${ids && ids.includes(x.id) ? "on" : ""}" data-${attr}="${x.id}">${esc(x.name)}</button>`).join("")}</div>`;
  const toggleId = (ids, v) => v === "all" ? null : (() => { const set = new Set(ids || []); set.has(v) ? set.delete(v) : set.add(v); return set.size ? [...set] : null; })();
  function person(m) {
    const isOwnerRow = m.role === "owner", canRole = role === "owner" && !isOwnerRow;
    const own = { on: !!(m.hours && m.hours.length), days: [...new Set((m.hours || []).map((h) => h.weekday))], from: (m.hours && m.hours[0] || {}).start_time || "09:00", until: (m.hours && m.hours[0] || {}).end_time || "17:00" };
    if (!own.days.length) own.days = [1, 2, 3, 4, 5];
    const sh = sheet("");
    const paint = () => { sh.el.querySelector(".stack").innerHTML = `<h3>${m.id ? esc(m.name) : t("Add a person")}</h3>
      <label class="f"><span>${t("Name")}</span><input class="input" id="pn" value="${esc(m.name)}" placeholder="e.g. Sara Ahmed" maxlength="60"></label>
      <label class="f"><span>${t("Title (optional)")}</span><input class="input" id="pt" value="${esc(m.title || "")}" placeholder="e.g. Senior stylist · Dentist · U12 coach" maxlength="60"></label>
      ${canRole ? `<div><span class="small" style="font-weight:600">${t("Role")}</span><div class="seg" style="margin-top:6px"><button data-role="staff" class="${m.role === "staff" ? "on" : ""}">${t("Team member")}</button><button data-role="manager" class="${m.role === "manager" ? "on" : ""}">${t("Manager")}</button></div>
        <p class="tiny faint" style="margin-top:6px">${m.role === "manager" ? t("Managers run the day: everyone's bookings, clients, campaigns and the team's hours. Prices, payments and WhatsApp stay with you.") : t("Team members see and work their own day: their bookings, check-ins, done & paid.")}</p></div>` : ""}
      <label class="row small" style="gap:8px"><input type="checkbox" id="pb" ${m.bookable !== false ? "checked" : ""}> ${t("Takes bookings")}</label>
      ${m.bookable !== false ? `<div><span class="small" style="font-weight:600">${t("Services they do")}</span><div style="margin-top:6px">${svcPicker(m.service_ids, "ps")}</div></div>
      <div><span class="small" style="font-weight:600">${t("Working hours")}</span><div class="seg" style="margin-top:6px"><button data-own="0" class="${own.on ? "" : "on"}">${t("Business hours")}</button><button data-own="1" class="${own.on ? "on" : ""}">${t("Their own")}</button></div>
        ${own.on ? `<div class="chips daychips" style="margin-top:8px">${[1, 2, 3, 4, 5, 6, 0].map((wd) => `<button type="button" class="chipb ${own.days.includes(wd) ? "on" : ""}" data-pd="${wd}">${WEEKDAYS[wd]}</button>`).join("")}</div>
        <div class="grid2" style="margin-top:8px"><label class="f"><span>${t("From")}</span><input class="input" id="pf" type="time" value="${own.from.slice(0, 5)}"></label><label class="f"><span>${t("Until")}</span><input class="input" id="pu" type="time" value="${own.until.slice(0, 5)}"></label></div>` : ""}</div>` : ""}
      ${!isOwnerRow && !DEMO ? `<label class="f"><span>${t("Email to sign in (optional)")}</span><input class="input" id="pe" type="email" autocomplete="off" value="${esc(m.email || "")}" placeholder="sara@example.com" ${m.user_id ? "disabled" : ""}></label>
        <p class="tiny faint" style="margin-top:-4px">${m.user_id ? t("✓ They've signed in.") : t("They sign in at Slot with this email — no password — and see their day.")}</p>` : ""}
      <button class="btn block amber" id="psave">${m.id ? t("Save") : t("Add to team")}</button>
      ${m.id && !isOwnerRow ? `<button class="btn block ghost danger" id="pdel">${t("Remove from team")}</button>` : ""}`;
      const keep = () => { m.name = sh.el.querySelector("#pn").value; m.title = sh.el.querySelector("#pt").value; const e = sh.el.querySelector("#pe"); if (e && !e.disabled) m.email = e.value;
        const f = sh.el.querySelector("#pf"), u = sh.el.querySelector("#pu"); if (f) own.from = f.value; if (u) own.until = u.value; };
      sh.el.querySelectorAll("[data-role]").forEach((b) => b.onclick = () => { keep(); m.role = b.dataset.role; paint(); });
      sh.el.querySelector("#pb").onchange = (e) => { keep(); m.bookable = e.target.checked; paint(); };
      sh.el.querySelectorAll("[data-ps]").forEach((b) => b.onclick = () => { keep(); m.service_ids = toggleId(m.service_ids, b.dataset.ps); paint(); });
      sh.el.querySelectorAll("[data-own]").forEach((b) => b.onclick = () => { keep(); own.on = b.dataset.own === "1"; paint(); });
      sh.el.querySelectorAll("[data-pd]").forEach((b) => b.onclick = () => { keep(); const d = +b.dataset.pd; own.days = own.days.includes(d) ? own.days.filter((x) => x !== d) : [...own.days, d]; paint(); });
      sh.el.querySelector("#psave").onclick = async (e) => { keep();
        if (m.name.trim().length < 1) return toast(t("Add their name."));
        if (own.on && (!own.days.length || hhmmToMin(own.until) <= hhmmToMin(own.from))) return toast(t("Pick their days and an end time after the start."));
        const email = (m.email || "").trim(); if (email && !/^\S+@\S+\.\S+$/.test(email)) return toast(t("That email doesn't look right."));
        e.currentTarget.disabled = true;
        try {
          const saved = await api.saveStaff({ id: m.id, name: m.name.trim(), title: (m.title || "").trim() || null, role: m.role, bookable: m.bookable !== false, service_ids: m.service_ids && m.service_ids.length ? m.service_ids : null,
            email: isOwnerRow ? m.email : email || null, hours: m.bookable !== false && own.on ? own.days.map((wd) => ({ weekday: wd, start_time: own.from, end_time: own.until })) : [] });
          sh.close(); await reload(); toast(m.id ? t("Saved ✓") : t("{name} added ✓", { name: firstName(m.name) }));
          if (!m.id && email && !DEMO) invite(saved || m, email);
        } catch (err) { e.currentTarget.disabled = false; toast(errMsg(err)); } };
      const del = sh.el.querySelector("#pdel"); if (del) del.onclick = async () => { if (!del.dataset.armed) { del.dataset.armed = "1"; del.textContent = t("Tap again — their past bookings stay"); return; }
        try { await api.removeStaff(m.id); sh.close(); await reload(); toast(t("Removed from team")); } catch (err) { toast(errMsg(err)); } };
    };
    paint();
  }
  function invite(m, email) {
    const msg = `Hi ${firstName(m.name)}! You're on the ${me.display_name} team on Slot. Open ${origin}/app and sign in with ${email} — no password — to see your bookings.`;
    sheet(`<h3>${esc(t("Let {name} know", { name: firstName(m.name) }))}</h3><p class="small muted">${t("Send them this — they sign in with their email, no password.")}</p>
      <div class="card small" style="white-space:pre-wrap">${esc(msg)}</div>
      <a class="btn block wa" target="_blank" rel="noopener" href="${waShare(msg)}">${t("Send on WhatsApp")}</a>`);
  }
  function room(r) {
    const sh = sheet("");
    const paint = () => { sh.el.querySelector(".stack").innerHTML = `<h3>${r.id ? esc(r.name) : t("Add a room or chair")}</h3>
      <label class="f"><span>${t("Name")}</span><input class="input" id="rn" value="${esc(r.name)}" placeholder="e.g. Room 1 · Chair 2 · Pitch A" maxlength="60"></label>
      <div><span class="small" style="font-weight:600">${t("Services that need it")}</span><div style="margin-top:6px">${svcPicker(r.service_ids, "rs")}</div>
        <p class="tiny faint" style="margin-top:6px">${t("E.g. tick \"Massage\" on every treatment room: two massages can never land in one room.")}</p></div>
      <button class="btn block amber" id="rsave">${t("Save")}</button>
      ${r.id ? `<button class="btn block ghost danger" id="rdel">${t("Remove")}</button>` : ""}`;
      sh.el.querySelectorAll("[data-rs]").forEach((b) => b.onclick = () => { r.name = sh.el.querySelector("#rn").value; r.service_ids = toggleId(r.service_ids, b.dataset.rs) || []; paint(); });
      sh.el.querySelector("#rsave").onclick = async () => { r.name = sh.el.querySelector("#rn").value.trim(); if (!r.name) return toast(t("Give it a name."));
        try { await api.saveRoom({ id: r.id, name: r.name, service_ids: r.service_ids || [] }); sh.close(); await reload(); toast(t("Saved ✓")); } catch (err) { toast(errMsg(err)); } };
      const del = sh.el.querySelector("#rdel"); if (del) del.onclick = async () => { try { await api.removeRoom(r.id); sh.close(); await reload(); } catch (err) { toast(errMsg(err)); } };
    };
    paint();
  }
  draw();
}

// ================= provider command center =================
async function renderDashboard(me) {
  const tz = me.timezone, skin = skinFor(me), link = refLink(me.handle, "wa"), plainLink = linkFor(me.handle);
  const ROLE = myRole();
  const st = { tab: "today", day: todayIn(tz), open: null, who: ROLE === "staff" ? TEAM_CTX.staffId : null };
  const curSym = (money(0, me.currency).replace(/[\d.,\s\u00a0]/g, "") || "$").slice(0, 3);
  const TRANSFER = me.currency === "INR" ? "UPI" : "Transfer";
  const PAY = [["cash", "💵", "Cash"], ["card", "💳", "Card"], ["transfer", "📲", TRANSFER], ["online", "🔗", "Online"]];
  const payLabel = (m) => (PAY.find((x) => x[0] === m) || [0, "✓", "Paid"]);
  let allSvcs = await api.allServices(), hours = await api.hours(me.id), team = await api.staffAll().catch(() => []);
  const crew = () => team.filter((m) => m.bookable !== false);
  const hasTeam = () => crew().length > 1;
  const whoOf = (b) => team.find((m) => m.id === b.staff_id);
  const mine = (b) => !st.who || b.staff_id === st.who || (!b.staff_id && b.is_block);
  const onTeam = async () => { team = await api.staffAll().catch(() => team); };
  window.addEventListener("slot:team", onTeam); cleanups.push(() => window.removeEventListener("slot:team", onTeam));
  const svcMap = () => Object.fromEntries(allSvcs.map((s) => [s.id, s]));
  const activeSvcs = () => allSvcs.filter((s) => s.active !== false).sort((a, b) => (a.sort || 0) - (b.sort || 0));
  if (!HASH && location.pathname !== "/app") history.replaceState({}, "", "/app");

  $app.innerHTML = `<div class="wrap wide" id="dash">
    ${topbar(`<span class="row" style="gap:8px"><button class="themebtn" id="theme" aria-label="Light or dark">${{ auto: "◐", dark: "☾", light: "☀" }[themeMode()]}</button><button class="btn sm ghost" id="out">${DEMO ? "Reset demo" : "Sign out"}</button></span>`)}
    ${langPicker()}
    ${DEMO ? `<div style="margin-bottom:14px">${demoBanner()}</div>` : ""}
    <div class="tabs"><button data-tab="today">${t("Today")}</button><button data-tab="upcoming">${t("Upcoming")}</button>${ROLE !== "staff" ? `<button data-tab="clients">${esc(t(skin.clients))}</button>` : ""}${ROLE === "owner" ? `<button data-tab="setup">${t("Setup")}</button>` : ROLE === "manager" ? `<button data-tab="team">${t("Team")}</button>` : ""}</div>
    ${TEAM_CTX ? `<p class="tiny faint" style="text-align:center;margin:-6px 0 10px">${esc(t("Signed in as {name} · {role}", { name: TEAM_CTX.name, role: TEAM_CTX.role === "manager" ? t("Manager") : t("Team member") }))}${TEAM_CTX.all && TEAM_CTX.all.length > 1 ? ` · <button class="link tiny" id="swbiz">${t("Switch business")}</button>` : ""}</p>` : ""}
    <div id="panel"></div>
  </div>
  <nav class="dock" aria-label="Quick actions">
    <button data-dock="today"><i>◷</i>${t("Today")}</button>
    <button data-dock="share"><i>↗</i>${t("Share")}</button>
    <button data-dock="plus" class="plus" aria-label="Add or act"><i>＋</i></button>
    <button data-dock="cash"><i>${esc(curSym.length === 1 ? curSym : "¤")}</i>${t("Money in")}</button>
    ${ROLE !== "staff" ? `<button data-dock="clients"><i>☺</i>${esc(t(skin.clients))}</button>` : `<button data-dock="upcoming"><i>☰</i>${t("Upcoming")}</button>`}
  </nav>`;
  document.getElementById("theme").onclick = (e) => { const m = cycleTheme(); e.currentTarget.textContent = { auto: "◐", dark: "☾", light: "☀" }[m]; toast({ auto: "Theme follows your phone", dark: "Dark mode", light: "Light mode" }[m]); };
  document.getElementById("out").onclick = async () => { await api.signOut(); DEMO ? (toast("Demo reset"), renderApp()) : go("/"); };
  $app.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { st.tab = b.dataset.tab; draw(); });
  const swb = document.getElementById("swbiz"); if (swb) swb.onclick = () => { const m = sheet(`<h3>Switch business</h3>${TEAM_CTX.all.map((x) => `<button class="team-row" data-pid="${x.provider_id}"><div class="grow"><b>${esc(x.business)}</b><small>${esc(x.role === "manager" ? "Manager" : "Team member")}</small></div>${x.provider_id === TEAM_CTX.pid ? "✓" : "›"}</button>`).join("")}`);
    m.el.querySelectorAll("[data-pid]").forEach((b) => b.onclick = () => { try { localStorage.setItem("slot_team_pid", b.dataset.pid); } catch {} TEAM_CTX = null; m.close(); renderApp(); }); };
  $app.querySelectorAll("[data-dock]").forEach((b) => b.onclick = () => {
    const k = b.dataset.dock;
    if (k === "today") { st.tab = "today"; st.day = todayIn(tz); draw(); scrollTo({ top: 0, behavior: "smooth" }); }
    if (k === "clients") { st.tab = "clients"; draw(); scrollTo({ top: 0, behavior: "smooth" }); }
    if (k === "upcoming") { st.tab = "upcoming"; draw(); scrollTo({ top: 0, behavior: "smooth" }); }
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
  // Everyone / one person: the agenda, gaps and blocks follow the person picked.
  function whoFilter() {
    if (!hasTeam() || ROLE === "staff") return "";
    return `<div class="who-filter"><button class="${st.who ? "" : "on"}" data-wf=""><i class="sdot sm any">✦</i>Everyone</button>${crew().map((m) => `<button class="${st.who === m.id ? "on" : ""}" data-wf="${m.id}">${staffDot(m, team.indexOf(m)).replace('class="sdot"', 'class="sdot sm"')}${esc(firstName(m.name))}</button>`).join("")}</div>`;
  }
  function bindWho(root) { root.querySelectorAll("[data-wf]").forEach((b) => b.onclick = () => { st.who = b.dataset.wf || null; draw(); }); }
  function openRuns(key, bookings) {
    const svcs = activeSvcs(); if (!svcs.length) return [];
    const slots = [];
    const wd = weekdayOf(key);
    const seen = new Set();
    for (const h of hours.filter((x) => x.weekday === wd)) {
      const cands = svcs.filter((s) => !h.service_id || s.id === h.service_id); if (!cands.length) continue;
      const svc = cands.reduce((a, b) => (a.duration_min <= b.duration_min ? a : b));
      computeSlots({ key, hours: [h].map((x) => ({ ...x, service_id: null })), service: svc, busy: bookings, tz, buffer: me.buffer_min, travel: me.travel_min || 0, team: crew(), staffId: st.who })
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
          <div class="row between" style="align-items:flex-start;gap:8px"><div style="min-width:0"><b class="nm">${esc(b.client_name)}</b><div class="small tk-svc"><span class="ch" title="Booked via ${esc(CHANNELS[b.channel] || "Web")}">${CH_ICON[b.channel] || "🌐"}</span> ${esc(s.name)}${(b.seats || 1) > 1 ? ` · ${b.seats} seats` : ""}${isVisit(s) ? " · 🚗" : ""}</div>${hasTeam() && !st.who && whoOf(b) ? `<span class="tk-who">${staffDot(whoOf(b), team.indexOf(whoOf(b))).replace('class="sdot"', 'class="sdot sm"')}${esc(whoOf(b).name)}</span>` : ""}${b.topic ? `<div class="tiny tk-topic">📘 ${esc(b.topic)}</div>` : ""}${b.wa_unreachable ? `<a class="tiny tk-nowa" href="tel:+${esc(digits(b.client_phone))}">⚠️ Not on WhatsApp — tap to call</a>` : ""}</div><span class="tk-chip">${esc(chip(b))}</span></div>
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
      ${!b.paid && leftToPay(b) ? `<button class="btn sm ghost" data-act="paid" data-id="${b.id}">💵 Take payment</button>` : ""}
      <a class="btn sm wa" target="_blank" rel="noopener" href="${waLink(b.client_phone, remind)}">Send pass</a>
      <button class="btn sm ghost" data-act="move" data-id="${b.id}">Reschedule</button>
      <button class="btn sm ghost" data-act="invoice" data-id="${b.id}">🧾 Invoice</button>
      <button class="btn sm ghost" data-act="topic" data-id="${b.id}">📘 ${b.topic ? "Edit topic" : "Add topic"}</button>
      <button class="btn sm ghost" data-act="noshow" data-id="${b.id}">No-show</button>
      <button class="btn sm ghost danger" data-act="cancel" data-id="${b.id}">Cancel</button>`;
    if (b.status === "completed") return `<a class="btn sm wa" target="_blank" rel="noopener" href="${waLink(b.client_phone, thanks)}">Thank & ask for review</a>
      ${!b.paid && leftToPay(b) ? `<button class="btn sm" data-act="paid" data-id="${b.id}">💵 Take payment</button>` : ""}<button class="btn sm ghost" data-act="invoice" data-id="${b.id}">🧾 Invoice</button>`;
    return `<a class="btn sm ghost" target="_blank" rel="noopener" href="${waLink(b.client_phone, `Hi ${firstName(b.client_name)}! `)}">WhatsApp</a>`;
  }

  const recentTopics = (list) => [...new Set(list.filter((x) => x.topic).sort((a, z) => z.starts_at.localeCompare(a.starts_at)).map((x) => x.topic))].slice(0, 6);
  async function act(id, kind, el) {
    const list = await api.bookings(new Date(Date.now() - 400 * 86400000), new Date(Date.now() + 120 * 86400000));
    const b = list.find((x) => x.id === id); if (!b) return;
    try {
      if (kind === "done") return completeFlow(b);
      if (kind === "paid") return payHow(b, false);
      if (kind === "invoice") return invoiceSheet(b);
      if (kind === "noshow") return noShowFlow(b);
      if (kind === "pv_ok") { const pend = (await api.payments(id)).filter((r) => r.status === "pending");
        if (pend.length) { for (const r of pend) await api.setPayment(r.id, { status: "verified", verified_at: new Date().toISOString() }); toast(`${money(pend.reduce((a, r) => a + Number(r.amount), 0), me.currency)} confirmed ✓`); }
        else { const dep = Number(b.deposit) || Number(b.amount); await api.updateBooking(id, { payment_status: "paid", prepaid: dep, paid: dep >= Number(b.amount) }); toast(`${money(dep, me.currency)} confirmed ✓`); } }
      if (kind === "pv_no") { const pend = (await api.payments(id)).filter((r) => r.status === "pending"); for (const r of pend) await api.setPayment(r.id, { status: "rejected" });
        await api.updateBooking(id, { payment_status: "pending" });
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
        const t = await pickSlot({ p: me, service: svc, hours, busy, excludeRange: [b.starts_at, b.ends_at], title: `Move ${firstName(b.client_name)}'s ${skin.session.toLowerCase()}`, team: hasTeam() ? crew() : null, staffId: hasTeam() ? b.staff_id : null });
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
      ${hasTeam() && ROLE !== "staff" ? `<label class="f"><span>With</span><select class="input" id="wwho"><option value="">Whoever is free</option>${crew().map((m) => `<option value="${m.id}" ${(prefill && prefill.staff ? prefill.staff === m.id : st.who === m.id) ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>` : ""}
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
        let staff_id = ROLE === "staff" ? TEAM_CTX.staffId : (s.el.querySelector("#wwho") || {}).value || null;
        if (!staff_id && hasTeam()) { const busy = (await api.bookings(...dayBoundsUtc(key, tz))).filter((x) => !["cancelled", "released"].includes(x.status));
          const hit = computeSlots({ key, hours: [{ weekday: weekdayOf(key), start_time: "00:00", end_time: "23:59", service_id: null }], service: svc, busy, tz, buffer: me.buffer_min, team: crew() }).find((x) => x.mins === mins);
          staff_id = hit && hit.staff && hit.staff[0] || (teamFor(crew(), svc)[0] || {}).id || null;
          if (!hit) toast("Everyone is busy then — added to " + ((team.find((m) => m.id === staff_id) || {}).name || "the team") + "'s day. Check for overlaps."); }
        else if (crew().length === 1) staff_id = crew()[0].id;
        const paidNow = s.el.querySelector("#wpaid").checked;
        const b = await api.addBooking({ staff_id, service_id: svc.id, channel: "walkin", client_name: name, client_phone: phone, starts_at: start.toISOString(), ends_at: end.toISOString(), amount, paid: paidNow && !amount });
        if (paidNow && amount > 0) await api.addPayments(b.id, [{ method: "cash", amount }]);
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
  // Take payment: one or several lines (cash + card, cash + UPI…). Each line goes into the money ledger.
  function payHow(b, complete) {
    const due = Math.round(leftToPay(b) * 100) / 100, methods = deskMethods(me.currency);
    const lines = [{ method: methods[0], amount: due, ref: "" }];
    const s = sheet("");
    const sum = () => Math.round(lines.reduce((a, l) => a + (Number(l.amount) || 0), 0) * 100) / 100;
    const paint = () => { const left = Math.round((due - sum()) * 100) / 100;
      s.el.querySelector(".stack").innerHTML = `<h3>${complete ? `${esc(firstName(b.client_name))} is done ✓` : `Take payment · ${esc(firstName(b.client_name))}`}</h3>
      <div class="tp-due"><span>${money(due, me.currency)} <small>to collect</small></span>${Number(b.prepaid) ? `<small>${money(b.prepaid, me.currency)} already paid</small>` : ""}</div>
      ${lines.map((l, i) => `<div class="tp-line"><div class="tp-methods">${methods.map((k) => `<button type="button" class="tp-m ${l.method === k ? "on" : ""}" data-li="${i}" data-m="${k}"><i>${PAY_METHODS[k][0]}</i>${esc(PAY_METHODS[k][1])}</button>`).join("")}</div>
        <div class="row" style="gap:8px"><label class="tp-amt"><input class="input" type="number" min="0" step="0.01" inputmode="decimal" data-la="${i}" value="${l.amount}"><span>${esc(me.currency)}</span></label>
          ${["card", "upi", "transfer"].includes(l.method) ? `<input class="input tp-ref" data-lr="${i}" maxlength="60" placeholder="Ref (optional)" value="${esc(l.ref)}">` : ""}
          ${lines.length > 1 ? `<button class="x" data-lx="${i}" aria-label="Remove">✕</button>` : ""}</div></div>`).join("")}
      ${lines.length < 4 ? `<button class="btn block ghost" id="tpsplit">＋ Split — pay the rest another way</button>` : ""}
      <div class="tp-left ${left > 0.004 ? "open" : left < -0.004 ? "over" : "ok"}">${left > 0.004 ? `${money(left, me.currency)} still open${complete ? " — stays as due" : ""}` : left < -0.004 ? `${money(-left, me.currency)} more than due` : "✓ Fully covered"}</div>
      <button class="btn block amber" id="tpgo" ${sum() <= 0 || left < -0.004 ? "disabled" : ""}>Record ${money(sum(), me.currency)}</button>
      ${complete && digits(b.client_phone).length >= 8 ? `<a class="btn block wa" id="rcpt" target="_blank" rel="noopener" href="${waLink(b.client_phone, receiptText(b))}">🧾 Not paid yet — send a receipt</a>
        <p class="tiny faint" style="text-align:center;margin-top:-4px">A polite receipt with a pay link. No awkward asking.</p>` : ""}
      ${complete ? `<button class="btn block ghost" id="tplater">Not paid yet — remind me later</button>` : ""}`;
      s.el.querySelectorAll("[data-m]").forEach((x) => x.onclick = () => { keep(); lines[+x.dataset.li].method = x.dataset.m; paint(); });
      s.el.querySelectorAll("[data-la]").forEach((x) => x.oninput = () => { lines[+x.dataset.la].amount = x.value; const left2 = Math.round((due - sum()) * 100) / 100, g = s.el.querySelector("#tpgo");
        g.textContent = `Record ${money(sum(), me.currency)}`; g.disabled = sum() <= 0 || left2 < -0.004; const lt = s.el.querySelector(".tp-left"); lt.className = "tp-left " + (left2 > 0.004 ? "open" : left2 < -0.004 ? "over" : "ok");
        lt.textContent = left2 > 0.004 ? `${money(left2, me.currency)} still open` : left2 < -0.004 ? `${money(-left2, me.currency)} more than due` : "✓ Fully covered"; });
      s.el.querySelectorAll("[data-lx]").forEach((x) => x.onclick = () => { keep(); lines.splice(+x.dataset.lx, 1); paint(); });
      const sp = s.el.querySelector("#tpsplit"); if (sp) sp.onclick = () => { keep(); let rest = Math.round((due - sum()) * 100) / 100;
        if (rest <= 0.004) { const l0 = lines[lines.length - 1]; rest = Math.round(Number(l0.amount) / 2 * 100) / 100; l0.amount = Math.round((Number(l0.amount) - rest) * 100) / 100; } // fully covered: split the last line in two
        lines.push({ method: methods.find((k) => !lines.some((l) => l.method === k)) || methods[1], amount: rest, ref: "" }); paint(); };
      s.el.querySelector("#tpgo").onclick = async (e) => { keep(); e.currentTarget.disabled = true;
        try { const made = await api.addPayments(b.id, lines.map((l) => ({ method: l.method, amount: Number(l.amount), ref: l.ref.trim() || null })));
          if (complete) await api.updateBooking(b.id, { status: "completed" });
          s.close(); await draw(); const ids = (made || []).map((r) => r.id);
          undoToast(`${lines.filter((l) => Number(l.amount) > 0).map((l) => `${PAY_METHODS[l.method][1]} ${money(l.amount, me.currency)}`).join(" + ")} ✓`, async () => { await api.removePayments(ids); if (complete) await api.updateBooking(b.id, { status: b.status }); });
        } catch (err) { e.currentTarget.disabled = false; toast(errMsg(err)); } };
      const rc = s.el.querySelector("#rcpt"); if (rc) rc.addEventListener("click", async () => { const before = snapshot(b);
        try { await api.updateBooking(b.id, { status: "completed" }); } catch (e) { return toast(errMsg(e)); }
        setTimeout(s.close, 300); await draw(); undoToast(`Receipt sent · ${money(leftToPay(b), me.currency)} due`, () => api.updateBooking(b.id, before)); });
      const lt = s.el.querySelector("#tplater"); if (lt) lt.onclick = async () => { const before = snapshot(b);
        try { await api.updateBooking(b.id, { status: "completed" }); } catch (e) { return toast(errMsg(e)); }
        s.close(); await draw(); undoToast(`Done · ${money(leftToPay(b), me.currency)} still due`, () => api.updateBooking(b.id, before)); };
    };
    const keep = () => { s.el.querySelectorAll("[data-la]").forEach((x) => { lines[+x.dataset.la].amount = x.value; }); s.el.querySelectorAll("[data-lr]").forEach((x) => { lines[+x.dataset.lr].ref = x.value; }); };
    paint();
  }
  // The invoice for a booking: issue once (numbers never repeat), then share; corrections by credit note.
  async function invoiceSheet(b) {
    const list = await api.invoicesFor(b.id).catch(() => []), main = list.find((x) => x.kind !== "credit_note");
    const s = sheet("");
    const paint = () => { s.el.querySelector(".stack").innerHTML = main ? `<h3>🧾 ${esc(main.number)}</h3>
        <p class="small muted">Issued ${esc(fmtDate(main.issued_at, tz, { day: "numeric", month: "short", year: "numeric" }))} · ${money(main.total, me.currency)}. Invoices are never edited — corrections go on a credit note.</p>
        <a class="btn block" href="${esc(invoiceUrl(main.token))}" target="_blank" rel="noopener">Open invoice</a>
        ${digits(b.client_phone).length >= 8 ? `<a class="btn block wa" target="_blank" rel="noopener" href="${waLink(b.client_phone, `Hi ${firstName(b.client_name)}, here's your invoice ${main.number} from ${me.display_name}: ${invoiceUrl(main.token)}`)}">Send on WhatsApp</a>` : ""}
        ${list.filter((x) => x.credit_of).map((x) => `<a class="team-row" href="${esc(invoiceUrl(x.token))}" target="_blank" rel="noopener"><i class="sdot any" style="background:var(--rose)">↩</i><div class="grow"><b>${esc(x.number)}</b><small>Credit note · ${money(x.total, me.currency)}</small></div></a>`).join("")}
        ${myRole() !== "staff" ? `<details class="tiny"><summary class="link small">Issue a credit note (refund or correction)</summary><div class="stack" style="margin-top:8px">
          <label class="f"><span>Amount (${esc(me.currency)})</span><input class="input" id="cna" type="number" min="1" step="0.01" inputmode="decimal"></label>
          <label class="f"><span>Reason</span><input class="input" id="cnr" maxlength="200" placeholder="e.g. Refund for cancelled session"></label>
          <button class="btn block ghost" id="cngo">Issue credit note</button></div></details>` : ""}`
      : `<h3>🧾 Invoice for ${esc(firstName(b.client_name))}</h3>
        <p class="small muted">${esc(me.tax_id ? `A ${String(me.country || "").toUpperCase() === "IN" ? "GST" : (me.tax_name || "VAT")} invoice with your tax number, in your country's format.` : "A receipt (add your tax number in Setup to issue tax invoices).")} It gets the next number in your series and can't be edited afterwards.</p>
        <details><summary class="link small">Business customer? Add their details</summary><div class="stack" style="margin-top:8px">
          <label class="f"><span>Company name</span><input class="input" id="byn" maxlength="120" value="${esc(b.client_name)}"></label>
          <label class="f"><span>${String(me.country || "").toUpperCase() === "IN" ? "Their GSTIN" : "Their TRN / VAT number"}</span><input class="input" id="byt" maxlength="40"></label>
          <label class="f"><span>Address</span><input class="input" id="bya" maxlength="200"></label></div></details>
        <button class="btn block amber" id="ivgo">Issue invoice</button>`;
      const go = s.el.querySelector("#ivgo"); if (go) go.onclick = async () => { go.disabled = true;
        try { const buyer = { name: (s.el.querySelector("#byn") || {}).value || "", tax_id: ((s.el.querySelector("#byt") || {}).value || "").trim() || null, address: ((s.el.querySelector("#bya") || {}).value || "").trim() || null };
          await api.issueInvoice(b.id, buyer); s.close(); invoiceSheet(b); } catch (e) { go.disabled = false; toast(errMsg(e)); } };
      const cn = s.el.querySelector("#cngo"); if (cn) cn.onclick = async () => { const a = Number(s.el.querySelector("#cna").value);
        try { const r = await api.creditNote(main.id, a, s.el.querySelector("#cnr").value.trim()); s.close(); toast(`Credit note ${r.number} issued`); invoiceSheet(b); } catch (e) { toast(/amount_invalid/.test(String(e && e.message)) ? "More than what's left on this invoice." : errMsg(e)); } };
    };
    paint();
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
    const s = sheet(`<h3>Block time${st.who && whoOf({ staff_id: st.who }) ? ` · ${esc(whoOf({ staff_id: st.who }).name)}` : ""}</h3><p class="small muted">${st.who ? "Nobody can book this person then, on any channel." : hasTeam() ? "Closes the whole business for everyone. To block one person, pick them at the top of Today first." : "Nobody can book over it, on any channel."}</p>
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
      try { await api.addBooking({ service_id: svc.id, channel: "other", client_name: st2.why, client_phone: "", starts_at: start.toISOString(), ends_at: end.toISOString(), amount: 0, paid: true, is_block: true, staff_id: st.who || null }); }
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
  // Money in: what came in today by method, what customers say they paid (to check), matching with the bank statement, and closing the day.
  async function cashUp(tab = "today") {
    const [from, to] = dayBoundsUtc(st.day, tz), isToday = st.day === todayIn(tz);
    const day = isToday ? "today" : fmtDate(from, tz, { weekday: "long", day: "numeric", month: "short" });
    const [list, rows] = await Promise.all([api.bookings(from, to), api.paymentsRange(from, to).catch(() => [])]);
    const live = list.filter((b) => !b.is_block && !["cancelled", "held"].includes(b.status));
    const inDay = (r) => { const t0 = new Date(r.verified_at && r.status === "verified" && new Date(r.received_at) < from ? r.verified_at : r.received_at); return t0 >= from && t0 < to; };
    const got = rows.filter((r) => counted(r) && inDay(r)), pending = rows.filter((r) => r.status === "pending");
    const by = {}; got.forEach((r) => { (by[r.method] = by[r.method] || { n: 0, v: 0 }).n++; by[r.method].v += Number(r.amount); });
    const total = got.reduce((a, r) => a + Number(r.amount), 0), cashExp = (by.cash || { v: 0 }).v;
    const owing = live.filter((b) => !b.paid && leftToPay(b) && b.status !== "no_show" && +new Date(b.starts_at) <= Date.now() + 3600000);
    const due = owing.reduce((a, b) => a + leftToPay(b), 0), credits = live.filter((b) => b.pass_id && b.status !== "no_show").length;
    const kept = live.filter((b) => b.status === "no_show" && Number(b.prepaid)).reduce((a, b) => a + Number(b.prepaid), 0);
    const who = (r) => (r.bookings && r.bookings.client_name) || "Client";
    const summary = (counted0) => `Slot · money in · ${day}\nIn: ${money(total, me.currency)}${Object.entries(by).map(([k, v]) => `\n· ${PAY_METHODS[k][1]}: ${money(v.v, me.currency)} (${v.n})`).join("")}${credits ? `\n· Package credits used: ${credits}` : ""}${kept ? `\n· Deposits kept (no-shows): ${money(kept, me.currency)}` : ""}${due ? `\nStill to collect: ${money(due, me.currency)}` : ""}${pending.length ? `\nTo check: ${pending.length} (${money(pending.reduce((a, r) => a + Number(r.amount), 0), me.currency)})` : ""}${counted0 != null ? `\nCash counted: ${money(counted0, me.currency)} · expected ${money(cashExp, me.currency)} · ${counted0 - cashExp === 0 ? "balanced ✓" : (counted0 > cashExp ? "over " : "short ") + money(Math.abs(counted0 - cashExp), me.currency)}` : ""}`;
    const s = sheet("");
    const paint = () => {
      const body = {
        today: `<div class="cashtotal"><span class="small">In ${esc(day)}</span><b>${money(total, me.currency)}</b>${due ? `<span class="tiny">+ ${money(due, me.currency)} still to collect</span>` : ""}</div>
          <div class="cashrows">${Object.entries(by).sort((a, z) => z[1].v - a[1].v).map(([k, v]) => `<div class="row between"><span>${PAY_METHODS[k][0]} ${esc(PAY_METHODS[k][1])} <span class="faint tiny">· ${v.n}</span></span><b>${money(v.v, me.currency)}</b></div>`).join("") || `<p class="small muted">Nothing recorded yet.</p>`}
            ${credits ? `<div class="row between"><span>🎟 Package credits</span><b>${credits} used</b></div>` : ""}
            ${kept ? `<div class="row between"><span>🛡 Deposits kept (no-shows)</span><b>${money(kept, me.currency)}</b></div>` : ""}</div>
          ${got.length ? `<div class="mi-list">${got.sort((a, z) => z.received_at.localeCompare(a.received_at)).map((r) => `<div class="mi-row"><span class="mi-ic">${PAY_METHODS[r.method][0]}</span><span class="grow"><b>${esc(who(r))}</b><small>${esc(fmtTime(r.received_at, tz))} · ${esc(PAY_METHODS[r.method][1])}${r.ref ? " · " + esc(r.ref) : ""}${r.status === "verified" ? " · ✓ bank" : ""}</small></span><b>${money(r.amount, me.currency)}</b></div>`).join("")}</div>` : ""}
          ${owing.length ? `<h3 style="margin-top:4px">Still to collect · ${money(due, me.currency)}</h3>
            ${owing.map((b) => `<div class="owe"><div class="row between"><span><b>${esc(b.client_name)}</b><span class="tiny faint"> · ${esc(fmtTime(b.starts_at, tz))}</span></span><b>${money(leftToPay(b), me.currency)}</b></div>
              <div class="paygrid sm">${PAY.slice(0, 3).map(([k, i, l]) => `<button class="payb" data-id="${b.id}" data-pm="${k}"><i>${i}</i>${esc(l)}</button>`).join("")}<button class="payb" data-split="${b.id}"><i>➗</i>Split</button></div></div>`).join("")}` : ""}`,
        check: pending.length ? `<p class="small muted">Customers say they paid these. Check your bank or UPI app, then confirm — only confirmed money counts.</p>
          ${pending.map((r) => `<div class="owe"><div class="row between"><span><b>${esc(who(r))}</b><span class="tiny faint"> · ${esc(fmtDate(r.received_at, tz, { day: "numeric", month: "short" }))}</span></span><b>${money(r.amount, me.currency)}</b></div>
            <div class="tiny faint">${PAY_METHODS[r.method][0]} ${esc(PAY_METHODS[r.method][1])}${r.ref ? ` · “${esc(r.ref)}”` : ""}</div>
            <div class="row" style="gap:8px;margin-top:8px"><button class="btn sm amber" data-ok="${r.id}">✓ Received</button><button class="btn sm ghost" data-no="${r.id}">Not received</button></div></div>`).join("")}`
          : `<div class="empty">Nothing to check. 🎉</div>`,
        bank: `<p class="small muted">Download your bank statement as a CSV file (every bank app can), then pick it here. Slot matches incoming money to transfers, UPI and card payouts by amount and date — you confirm.</p>
          <label class="btn block ghost" style="text-align:center">📄 Choose bank statement (CSV)<input type="file" id="csv" accept=".csv,text/csv" hidden></label>
          <div id="bankres"></div>`,
        close: `<p class="small muted">Count the cash in the drawer. Slot compares it with the cash recorded ${esc(day)}.</p>
          <div class="cashrows"><div class="row between"><span>💵 Expected cash</span><b>${money(cashExp, me.currency)}</b></div></div>
          <label class="f"><span>Cash counted (${esc(me.currency)})</span><input class="input" id="cc" type="number" min="0" step="0.01" inputmode="decimal"></label>
          <div id="ccd"></div>
          <a class="btn block wa" id="ccsend" target="_blank" rel="noopener" href="${me.whatsapp ? waLink(me.whatsapp, summary(null)) : waShare(summary(null))}">Close the day & send me the summary</a>`,
      }[tab];
      s.el.querySelector(".stack").innerHTML = `<h3>Money in · ${esc(day)}</h3>
        <div class="seg mi-tabs">${[["today", "Today"], ["check", `To check${pending.length ? ` · ${pending.length}` : ""}`], ["bank", "Bank"], ["close", "Close"]].map(([k, l]) => `<button data-mt="${k}" class="${tab === k ? "on" : ""}">${l}</button>`).join("")}</div>${body}`;
      s.el.querySelectorAll("[data-mt]").forEach((b) => b.onclick = () => { tab = b.dataset.mt; paint(); });
      s.el.querySelectorAll("button.payb[data-id]").forEach((x) => x.onclick = async () => {
        const b = owing.find((o) => o.id === x.dataset.id);
        let made; try { made = await api.addPayments(b.id, [{ method: x.dataset.pm, amount: leftToPay(b) }]); } catch (e) { return toast(errMsg(e)); }
        s.close(); await draw(); cashUp(); undoToast(`${payLabel(x.dataset.pm)[2]} ${money(leftToPay(b), me.currency)} from ${firstName(b.client_name)} ✓`, () => api.removePayments((made || []).map((r) => r.id)));
      });
      s.el.querySelectorAll("[data-split]").forEach((x) => x.onclick = () => { s.close(); payHow(owing.find((o) => o.id === x.dataset.split), false); });
      s.el.querySelectorAll("[data-ok]").forEach((x) => x.onclick = async () => { await api.setPayment(x.dataset.ok, { status: "verified", verified_at: new Date().toISOString() }); s.close(); await draw(); cashUp("check"); toast("Confirmed ✓"); });
      s.el.querySelectorAll("[data-no]").forEach((x) => x.onclick = async () => { await api.setPayment(x.dataset.no, { status: "rejected" }); s.close(); await draw(); cashUp("check"); toast("Marked not received"); });
      const cc = s.el.querySelector("#cc"); if (cc) cc.oninput = () => { const v = Number(cc.value), d = Math.round((v - cashExp) * 100) / 100;
        s.el.querySelector("#ccd").innerHTML = cc.value === "" ? "" : `<div class="tp-left ${d === 0 ? "ok" : "over"}">${d === 0 ? "✓ Balanced" : `${d > 0 ? "Over" : "Short"} by ${money(Math.abs(d), me.currency)}`}</div>`;
        s.el.querySelector("#ccsend").href = me.whatsapp ? waLink(me.whatsapp, summary(v)) : waShare(summary(v)); };
      const csv = s.el.querySelector("#csv"); if (csv) csv.onchange = async () => { const f = csv.files[0]; if (!f) return; bankMatch(await f.text(), s.el.querySelector("#bankres")); };
    };
    paint();
  }
  // Statement CSV → incoming credits → matched to unconfirmed transfers / UPI / card / online lines by amount (±0.01) and date (±7 days).
  async function bankMatch(text, out) {
    const rowsCsv = parseCsv(text); if (rowsCsv.length < 2) { out.innerHTML = `<p class="small rose-t">That file has no rows.</p>`; return; }
    const head = rowsCsv[0].map((h) => h.toLowerCase().trim()), col = (re) => head.findIndex((h) => re.test(h));
    const ci = { date: col(/date|posted|value/), desc: col(/desc|narr|detail|particular|memo|reference|remark/), credit: col(/^cr$|credit|deposit|money in|paid in/), amount: col(/^amount|amt/) };
    const num = (v) => { const x = String(v || "").replace(/[^\d.,-]/g, ""); const n = Number(x.includes(",") && !x.includes(".") ? x.replace(",", ".") : x.replace(/,/g, "")); return isFinite(n) ? n : 0; };
    const credits = rowsCsv.slice(1).map((r) => ({ date: new Date(r[ci.date] || ""), desc: (r[ci.desc] || r.join(" ")).slice(0, 180), amt: ci.credit >= 0 ? num(r[ci.credit]) : num(r[ci.amount]) })).filter((c) => c.amt > 0);
    const open = await api.unmatched().catch(() => []), used = new Set();
    const pairs = credits.map((c) => { const m = open.filter((r) => !used.has(r.id) && Math.abs(Number(r.amount) - c.amt) < 0.011 && (isNaN(c.date) || Math.abs(c.date - new Date(r.received_at)) < 7 * 864e5))
      .sort((a, z) => (z.bookings && c.desc.toLowerCase().includes(firstName(z.bookings.client_name).toLowerCase()) ? 1 : 0) - (a.bookings && c.desc.toLowerCase().includes(firstName(a.bookings.client_name).toLowerCase()) ? 1 : 0))[0];
      if (m) used.add(m.id); return { c, m }; });
    const hits = pairs.filter((p) => p.m), misses = pairs.filter((p) => !p.m);
    out.innerHTML = `<div class="cashrows"><div class="row between"><span>Credits in file</span><b>${credits.length}</b></div><div class="row between"><span>Matched</span><b>${hits.length}</b></div></div>
      ${hits.map((p, i) => `<label class="mi-row"><input type="checkbox" data-hit="${i}" checked><span class="grow"><b>${esc((p.m.bookings && p.m.bookings.client_name) || "Client")} · ${money(p.m.amount, me.currency)}</b><small>${esc(PAY_METHODS[p.m.method][1])} · ${esc(p.c.desc)}</small></span></label>`).join("")}
      ${hits.length ? `<button class="btn block amber" id="bkgo">Confirm ${hits.length} match${hits.length > 1 ? "es" : ""}</button>` : `<p class="small muted">No matches — nothing open has the same amount within a week.</p>`}
      ${misses.length ? `<details><summary class="tiny faint">${misses.length} credit${misses.length > 1 ? "s" : ""} not linked to a booking</summary>${misses.slice(0, 30).map((p) => `<div class="tiny faint">${money(p.c.amt, me.currency)} · ${esc(p.c.desc)}</div>`).join("")}</details>` : ""}`;
    const go = out.querySelector("#bkgo"); if (go) go.onclick = async () => { go.disabled = true; let n = 0;
      for (const [i, p] of hits.entries()) { if (!out.querySelector(`[data-hit="${i}"]`).checked) continue; await api.setPayment(p.m.id, { status: "verified", verified_at: new Date().toISOString(), bank_ref: p.c.desc.slice(0, 200) }); n++; }
      toast(`${n} payment${n === 1 ? "" : "s"} matched to your bank ✓`); await draw(); };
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
    if (ROLE === "owner" && crew().length < 2 && !localStorage.getItem("slot_team_skip")) acts.unshift({ i: "👥", l: t("Add your team"), s: t("Each person gets their own calendar · managers & sign-ins"), go: () => { const m = sheet(`<div id="tpw"><div class="empty">Loading…</div></div>`, { onClose: () => draw() }); teamPanel(m.el.querySelector("#tpw"), me).catch((e) => toast(errMsg(e))); } });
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
      const all = await api.bookings(from, to), list = all.filter(mine);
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
      const runs = openRuns(st.day, all.filter((b) => !b.is_block ? !["cancelled"].includes(b.status) : b.status !== "cancelled"));
      const openCount = runs.reduce((a, r) => a + r.slots.length, 0);
      const isToday = st.day === todayIn(tz);
      const sessions = {};
      const singles = list.filter((b) => { const sv = svcMap()[b.service_id]; if (sv && sv.capacity > 1) { const k = b.service_id + "|" + b.starts_at; (sessions[k] = sessions[k] || []).push(b); return false; } return true; });
      const items = [...singles.map((b) => ({ t: +new Date(b.starts_at), html: ticket(b) })),
        ...Object.entries(sessions).map(([k, bs]) => ({ t: +new Date(bs[0].starts_at), html: sessionCard(k, bs) })),
        ...runs.map((r, i) => ({ t: +r.start, html: `<button class="tk open" data-run="${i}"><div class="tk-time"><b>${esc(fmtTime(r.start, tz))}</b><span>open</span></div>
          <div class="tk-body"><div class="row between"><div><b>${r.slots.length} open slot${r.slots.length > 1 ? "s" : ""}</b><div class="small tk-svc">until ${esc(fmtTime(r.end, tz))} · tap to add someone</div></div><span class="tk-chip">＋</span></div></div></button>` }))]
        .sort((a, b) => a.t - b.t);
      const br = isToday && ROLE !== "staff" ? await brief(list, runs) : null;
      panel.innerHTML = `<div class="stack">
        ${br ? br.html : ""}
        <div class="pulse">
          <div><span class="small" style="opacity:.75">${isToday ? t("Cleared today") : "Cleared"}</span><b class="big">${money(cleared, me.currency)}</b>${due ? `<span class="small" style="opacity:.75">+ ${money(due, me.currency)} still due</span>` : ""}</div>
          <div class="fill"><div class="ring" style="--p:${fill}"><span>${fill}%</span></div><span class="tiny" style="opacity:.75">${avail ? `${openCount} open` : "Day off"}</span></div>
        </div>
        ${whoFilter()}
        <div class="daynav"><button id="prev" aria-label="Previous day">‹</button>
          <div style="text-align:center"><b style="font-family:var(--display);font-size:20px">${isToday ? "Today" : esc(fmtDate(from, tz, { weekday:"long" }))}</b><div class="small muted">${esc(fmtDate(+from + 6 * 3600000, tz, { day:"numeric", month:"long" }))}</div></div>
          <button id="next" aria-label="Next day">›</button></div>
        ${list.some((b) => b.status === "confirmed") ? `<p class="tiny faint" style="text-align:center">${esc(t("Swipe right → done & paid · swipe left → no-show · tap for more"))}</p>` : ""}
        <div class="timeline">${items.length ? items.map((x) => x.html).join("") : `<div class="card empty">${avail ? "Nothing booked yet." : "You're not working this day."} Share your link to fill it.</div>`}</div>
      </div>`;
      bindWho(panel);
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
      const list = (await api.bookings(new Date(), new Date(Date.now() + 60 * 86400000))).filter(mine).filter((b) => b.status === "confirmed" || (b.status === "held" && +new Date(b.hold_expires_at) > Date.now()));
      const wl = await api.waitlist(todayIn(tz), addDays(todayIn(tz), 60));
      const groups = {}; list.forEach((b) => { const k = dayKey(partsInTz(new Date(b.starts_at), tz)); (groups[k] = groups[k] || []).push(b); });
      panel.innerHTML = `<div class="stack">
        ${whoFilter()}
        ${wl.length ? `<div class="card stack"><div class="row between"><h3>Waitlist</h3><span class="pill amber">${wl.length}</span></div>
          ${wl.map((w) => `<div class="row between small"><span><b>${esc(w.client_name)}</b><span class="faint"> · ${esc(fmtDate(keyToUtc(w.day, 720, tz), tz, { weekday:"short", day:"numeric", month:"short" }))}</span></span>
            <span class="row" style="gap:6px"><a class="btn sm wa" target="_blank" rel="noopener" href="${waLink(w.client_phone, `Hi ${firstName(w.client_name)}! A slot is open with ${me.display_name}. Book it here 👉 ${link}`)}">Offer</a><button class="x" data-wrm="${w.id}" aria-label="Remove">✕</button></span></div>`).join("")}</div>` : ""}
        ${Object.keys(groups).length ? Object.entries(groups).map(([k, bs]) => `<h3 style="margin-top:8px">${esc(fmtDate(bs[0].starts_at, tz, { weekday:"long", day:"numeric", month:"short" }))}</h3><div class="timeline">${bs.map((b) => ticket(b)).join("")}</div>`).join("")
          : `<div class="card empty">No upcoming bookings yet.</div>`}</div>`;
      panel.querySelectorAll("[data-wrm]").forEach((b) => b.onclick = async () => { await api.removeWaitlist(b.dataset.wrm); draw(); });
      bindWho(panel);
      bindSwipes(panel);
    }

    if (st.tab === "team") return teamPanel(panel, me, async () => { team = await api.staffAll().catch(() => team); });
    if (st.tab === "clients") return peopleTab(panel).catch((e) => { console.error(e); panel.innerHTML = `<div class="card">${esc(errMsg(e))}</div>`; });
  }
  draw();
}

