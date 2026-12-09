// Site behaviour. No inline scripts anywhere — required by the Content-Security-Policy in _headers.
// Every feature is optional: the site is fully usable without JavaScript, and each feature is set up
// independently, so a failure in one never breaks the others.
(function () {
  "use strict";
  var root = document.documentElement;
  root.setAttribute("data-js", "on"); // the head script uses this to detect a failed load (UX-005)

  // Hosts allowed in the prototype viewer. Keep in sync with frame-src in _headers (currently 'none':
  // add hosts there too when you publish an embeddable prototype).
  var DEMO_HOST_SUFFIXES = [".apps.jayantgoswami.com", ".vercel.app", ".streamlit.app", ".lovable.app", ".replit.app", ".pages.dev"];
  var EMBED_TIMEOUT_MS = 15000;

  /* ---------- Error reporting (OBS-001) ----------
     Errors in the site's own scripts are sent to /api/report so they can be seen and fixed. At most
     MAX_ERROR_REPORTS per page view, duplicates dropped, fire-and-forget. Sent: the error kind, the
     message (cut to 200 characters), the script's path, line and column, the page path, the feature
     name, and the page view's trace ID. Never sent: query strings, stack traces, cookies. Errors from
     browser extensions and other sites' scripts are ignored. */
  var MAX_ERROR_REPORTS = 3;
  var reportError = (function () {
    var sent = 0, seen = {}, trace = "";
    try {
      // The page's trace ID, from the Server-Timing header the edge adds to every page.
      var nav = performance.getEntriesByType("navigation")[0];
      ((nav && nav.serverTiming) || []).forEach(function (t) {
        if (t.name === "trace" && /^[0-9a-f]{32}$/.test(t.description)) trace = t.description;
      });
    } catch (e) { /* no Navigation Timing: report without a trace ID */ }
    function ownPath(u) {
      try { var x = new URL(u, location.href); return x.origin === location.origin ? x.origin + x.pathname : null; }
      catch (e) { return null; }
    }
    function report(kind, message, source, line, column, feature) {
      try {
        if (sent >= MAX_ERROR_REPORTS || !window.fetch) return;
        var msg = String(message || "").slice(0, 200);
        var key = [kind, msg, source, line].join("|");
        if (seen[key]) return;
        seen[key] = true; sent++;
        fetch("/api/report" + (trace ? "?trace=" + trace : ""), {
          method: "POST", keepalive: true, credentials: "omit",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "js-error", body: {
            kind: kind, message: msg, source: source, line: line | 0, column: column | 0,
            page: location.origin + location.pathname, feature: feature || null } }),
        }).catch(function () { /* reporting must never cause another error */ });
      } catch (e) { /* ditto */ }
    }
    report.own = ownPath;
    return report;
  })();
  // Script errors: only from this site's own files (cross-origin errors arrive as "Script error." with no file).
  window.addEventListener("error", function (e) {
    var src = e.filename ? reportError.own(e.filename) : null;
    if (src) reportError("error", e.message, src, e.lineno, e.colno);
  });
  window.addEventListener("unhandledrejection", function (e) {
    var r = e.reason;
    reportError("rejection", r && r.message ? r.message : String(r), null, 0, 0);
  });

  function safely(name, fn) {
    try { fn(); } catch (e) {
      if (window.console) console.warn("[site] " + name + " disabled:", e);
      reportError("feature", e && e.message ? e.message : String(e), null, 0, 0, name);
    }
  }

  /* ---------- Theme toggle ---------- */
  // Dark is the default; visitors can pick Light or System (follow the device). The picker is shown by CSS
  // once the inline theme script sets data-theme; without JavaScript it stays hidden (no dead button).
  safely("theme", function () {
    var picker = document.querySelector("[data-theme-picker]");
    if (!picker) return;
    var btn = picker.querySelector("[data-theme-toggle]");
    var menu = picker.querySelector('[role="menu"]');
    var icon = picker.querySelector("[data-theme-icon]");
    var options = Array.prototype.slice.call(picker.querySelectorAll("[data-theme-option]"));
    var THEMES = { dark: { icon: "☾", label: "Dark" }, light: { icon: "☀", label: "Light" }, system: { icon: "◐", label: "System" } };

    function current() { var t = root.getAttribute("data-theme"); return THEMES[t] ? t : "dark"; }
    function render() {
      var t = current();
      options.forEach(function (o) { o.setAttribute("aria-checked", String(o.getAttribute("data-theme-option") === t)); });
      if (icon) icon.textContent = THEMES[t].icon;
      btn.setAttribute("aria-label", "Change theme (current: " + THEMES[t].label + ")");
    }
    function open(focusChecked) {
      menu.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      if (focusChecked) (picker.querySelector('[aria-checked="true"]') || options[0]).focus();
    }
    function close(returnFocus) {
      if (menu.hidden) return;
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      if (returnFocus) btn.focus();
    }
    function choose(t) {
      if (!THEMES[t]) return;
      root.setAttribute("data-theme", t);
      try { localStorage.setItem("theme", t); } catch (e) { /* private mode: applies for this visit only */ }
      render();
    }

    btn.addEventListener("click", function () { menu.hidden ? open(false) : close(false); });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(true); }
    });
    options.forEach(function (o, i) {
      o.addEventListener("click", function () { choose(o.getAttribute("data-theme-option")); close(true); });
      o.addEventListener("keydown", function (e) {
        var step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
        if (step) { e.preventDefault(); options[(i + step + options.length) % options.length].focus(); }
        else if (e.key === "Home") { e.preventDefault(); options[0].focus(); }
        else if (e.key === "End") { e.preventDefault(); options[options.length - 1].focus(); }
        else if (e.key === "Tab") close(false);
      });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(true); });
    document.addEventListener("click", function (e) { if (!picker.contains(e.target)) close(false); });
    // Keep tabs in sync if the theme is changed in another tab.
    window.addEventListener("storage", function (e) { if (e.key === "theme" && THEMES[e.newValue]) { root.setAttribute("data-theme", e.newValue); render(); } });

    render();
  });

  /* ---------- Mobile menu ---------- */
  safely("menu", function () {
    var btn = document.querySelector("[data-menu-toggle]");
    var links = document.querySelector(".nav-links");
    if (!btn || !links) return;
    if (!links.id) links.id = "site-nav";
    btn.setAttribute("aria-controls", links.id);
    function isOpen() { return links.classList.contains("open"); }
    function set(open) {
      links.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    btn.addEventListener("click", function () { set(!isOpen()); });
    // Escape closes the menu and puts focus back on its button, so keyboard users aren't stranded.
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) { set(false); btn.focus(); } });
    // A tap or click anywhere outside the open menu closes it.
    document.addEventListener("click", function (e) { if (isOpen() && !links.contains(e.target) && !btn.contains(e.target)) set(false); });
    links.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    root.setAttribute("data-menu", "ready");
  });

  /* ---------- Stylesheet recovery ----------
     If the stylesheet failed to load (e.g. a visitor arrives in the seconds while a new deploy is
     still reaching their Cloudflare data centre), reload once, shortly after. A per-tab flag keyed to
     the stylesheet URL prevents loops; a later successful load clears it. */
  safely("css-recovery", function () {
    var link = document.querySelector('link[rel="stylesheet"]');
    if (!link) return;
    var key = "css-retry:" + link.getAttribute("href");
    function loaded() { try { return !!(link.sheet && link.sheet.cssRules.length); } catch (e) { return true; } }
    function check() {
      if (loaded()) { try { sessionStorage.removeItem(key); } catch (e) { /* storage blocked */ } return; }
      var tried = false;
      try { tried = sessionStorage.getItem(key) === "1"; sessionStorage.setItem(key, "1"); } catch (e) { tried = true; }
      if (!tried) setTimeout(function () { location.reload(); }, 1500);
    }
    if (document.readyState === "complete") check(); else window.addEventListener("load", check);
  });

  /* ---------- Background glow that follows the pointer ---------- */
  // Desktop only (a fine pointer that can hover), and never with reduced motion. One element moved with
  // transform inside requestAnimationFrame, so it costs no layout or paint per mouse move.
  safely("spotlight", function () {
    if (!window.matchMedia || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var spot = document.createElement("div");
    spot.className = "bg-spot";
    spot.setAttribute("aria-hidden", "true");
    document.body.appendChild(spot);
    var x = 0, y = 0, queued = false;
    function paint() { queued = false; spot.style.transform = "translate3d(" + x + "px," + y + "px,0)"; }
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY;
      if (!spot.classList.contains("on")) spot.classList.add("on");
      if (!queued) { queued = true; requestAnimationFrame(paint); }
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", function () { spot.classList.remove("on"); });
  });

  /* ---------- Footer year ---------- */
  safely("year", function () {
    document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  });

  /* ---------- Photos: if one fails to load, show initials instead of a broken image ---------- */
  safely("avatar", function () {
    document.querySelectorAll(".brand-mark img").forEach(function (img) {
      function fail() { img.hidden = true; }
      img.addEventListener("error", fail);
      if (img.complete && img.naturalWidth === 0) fail();
    });
  });
  safely("small-photos", function () {
    document.querySelectorAll(".about-avatar-sm").forEach(function (img) {
      function fail() { img.hidden = true; }
      img.addEventListener("error", fail);
      if (img.complete && img.naturalWidth === 0) fail();
    });
  });
  safely("photos", function () {
    document.querySelectorAll("figure[data-initials] img").forEach(function (img) {
      function fail() { img.closest("figure").classList.add("no-photo"); img.hidden = true; }
      img.addEventListener("error", fail);
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) fail();
    });
  });

  /* ---------- Work filters ---------- */
  safely("filters", function () {
    var filters = document.querySelectorAll("[data-filter]");
    if (!filters.length) return;
    var cards = document.querySelectorAll("[data-kind]");
    // Screen readers hear the result of each filter ("Showing 5 of 11"), since the list changes silently.
    var status = document.createElement("p");
    status.className = "visually-hidden";
    status.setAttribute("role", "status");
    filters[0].parentNode.insertAdjacentElement("afterend", status);
    function apply(f) {
      var shown = 0;
      filters.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-filter") === f)); });
      cards.forEach(function (card) {
        var on = f === "all" || card.getAttribute("data-kind") === f;
        card.hidden = !on;
        if (on) shown++;
      });
      document.querySelectorAll("section[data-group]").forEach(function (section) {
        section.hidden = !(f === "all" || section.getAttribute("data-group") === f);
      });
      status.textContent = "Showing " + shown + " of " + cards.length;
    }
    filters.forEach(function (btn) {
      btn.addEventListener("click", function () { apply(btn.getAttribute("data-filter")); });
    });
  });

  /* ---------- Demo videos: show a fallback if the video can't play ---------- */
  safely("video", function () {
    document.querySelectorAll("video").forEach(function (v) {
      var src = v.querySelector("source");
      function fail() {
        if (v.dataset.failed) return;
        v.dataset.failed = "1";
        var note = document.createElement("p");
        note.className = "demo-fallback";
        note.textContent = "This video couldn't load in your browser. ";
        var a = document.createElement("a");
        a.href = (src && src.getAttribute("src")) || v.currentSrc || "#";
        a.textContent = "Download it instead";
        note.appendChild(a);
        v.replaceWith(note);
      }
      v.addEventListener("error", fail);
      if (src) src.addEventListener("error", fail);
      if (v.error) fail();
    });
  });

  /* ---------- Prototype viewer (sandboxed iframe, allow-listed hosts only; used when a page has one) ---------- */
  function allowedDemoUrl(raw) {
    var url;
    try { url = new URL(raw, location.href); } catch (e) { return null; }
    if (url.protocol !== "https:") return null;
    var host = url.hostname.toLowerCase();
    var ok = DEMO_HOST_SUFFIXES.some(function (s) { return host.length > s.length && host.slice(-s.length) === s; });
    return ok ? url : null;
  }

  safely("demo-modal", function () {
    var buttons = document.querySelectorAll("[data-demo-url]");
    if (!buttons.length) return;
    var modal = document.querySelector("dialog.demo-modal");
    if (!modal || typeof modal.showModal !== "function") {
      buttons.forEach(function (btn) {
        var url = allowedDemoUrl(btn.getAttribute("data-demo-url"));
        if (!url) { btn.disabled = true; return; }
        btn.addEventListener("click", function () { window.open(url.href, "_blank", "noopener,noreferrer"); });
      });
      return;
    }
    var frame = modal.querySelector("iframe");
    var title = modal.querySelector("[data-modal-title]");
    var newTab = modal.querySelector("[data-modal-newtab]");
    var status = modal.querySelector("[data-modal-status]");
    var timer = null;
    buttons.forEach(function (btn) {
      var url = allowedDemoUrl(btn.getAttribute("data-demo-url"));
      if (!url) { btn.disabled = true; btn.title = "Demo link not allowed"; return; }
      btn.addEventListener("click", function () {
        title.textContent = btn.getAttribute("data-demo-title") || "Prototype demo";
        newTab.href = url.href;
        if (status) { status.hidden = false; status.textContent = "Loading the prototype…"; }
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (status) status.textContent = "This prototype is slow to load or may be asleep. Try “Open in new tab”.";
        }, EMBED_TIMEOUT_MS);
        frame.onload = function () {
          if (frame.src === "about:blank") return;
          clearTimeout(timer);
          if (status) status.hidden = true;
        };
        frame.src = url.href;
        modal.showModal();
      });
    });
    modal.querySelector("[data-modal-close]").addEventListener("click", function () { modal.close(); });
    modal.addEventListener("close", function () { clearTimeout(timer); frame.src = "about:blank"; });
  });
})();
