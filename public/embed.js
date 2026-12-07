/* Slot website widget: <script src="https://YOUR-SLOT-SITE/embed.js" data-handle="your-handle"></script> */
(function () {
  var s = document.currentScript; if (!s) return;
  var h = (s.getAttribute("data-handle") || "").toLowerCase().replace(/[^a-z0-9-]/g, ""); if (!h) return;
  var f = document.createElement("iframe");
  f.src = new URL(s.src).origin + "/" + h + "?ref=web&embed=1";
  f.title = "Book an appointment"; f.loading = "lazy"; f.allow = "payment; clipboard-write";
  f.style.cssText = "display:block;width:100%;max-width:" + (s.getAttribute("data-width") || "520") + "px;height:" + (s.getAttribute("data-height") || "980") + "px;border:0;border-radius:18px;margin:0 auto;background:#F5F1E8";
  s.parentNode.insertBefore(f, s.nextSibling);
})();
