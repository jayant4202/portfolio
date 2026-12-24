// Site behaviour. No inline scripts anywhere — required by the Content-Security-Policy in _headers.
// Every feature is optional: the site is fully usable without JavaScript, and each feature is set up
// independently, so a failure in one never breaks the others.
(function () {
  "use strict";
  var root = document.documentElement;
  root.setAttribute("data-js", "on"); // the head script uses this to detect a failed load (UX-005)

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
    var options = Array.prototype.slice.call(picker.querySelectorAll("[data-theme-option]"));
    var THEMES = { dark: "Dark", light: "Light", system: "System" };

    function current() { var t = root.getAttribute("data-theme"); return THEMES[t] ? t : "dark"; }
    function render() {
      var t = current();
      options.forEach(function (o) { o.setAttribute("aria-checked", String(o.getAttribute("data-theme-option") === t)); });
      btn.setAttribute("aria-label", "Change theme (current: " + THEMES[t] + ")");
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

  /* ---------- Menu on phones and small tablets ---------- */
  safely("menu", function () {
    var btn = document.querySelector("[data-menu-toggle]");
    var links = document.querySelector(".nav-links");
    if (!btn || !links) return;
    function isOpen() { return links.classList.contains("open"); }
    function set(open) {
      links.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    // The links come before the button in the page, so opening moves focus to the first one: otherwise
    // Tab would skip the menu and go to the page behind it.
    btn.addEventListener("click", function () { set(!isOpen()); if (isOpen()) links.querySelector("a").focus(); });
    // Escape closes the menu and puts focus back on its button, so keyboard users aren't stranded.
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) { set(false); btn.focus(); } });
    // A tap outside the open menu, or moving focus out of it, closes it.
    document.addEventListener("click", function (e) { if (isOpen() && !links.contains(e.target) && !btn.contains(e.target)) set(false); });
    links.addEventListener("focusout", function (e) {
      if (isOpen() && e.relatedTarget && !links.contains(e.relatedTarget) && !btn.contains(e.relatedTarget)) set(false);
    });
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
  safely("photos", function () {
    document.querySelectorAll("figure[data-initials] img").forEach(function (img) {
      function fail() { img.closest("figure").classList.add("no-photo"); img.hidden = true; }
      img.addEventListener("error", fail);
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) fail();
    });
  });

  /* ---------- Work filters, kept in the address (/work?show=case-study) ---------- */
  safely("filters", function () {
    var filters = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
    var status = document.querySelector("[data-filter-status]");
    if (!filters.length || !status) return;
    var cards = document.querySelectorAll("[data-kind]");
    function fromUrl() {
      var show = new URLSearchParams(location.search).get("show");
      return filters.some(function (b) { return b.getAttribute("data-filter") === show; }) ? show : "all";
    }
    function apply(f, announce) {
      var shown = 0;
      filters.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-filter") === f)); });
      cards.forEach(function (card) {
        card.hidden = !(f === "all" || card.getAttribute("data-kind") === f);
        if (!card.hidden) shown++;
      });
      document.querySelectorAll("section[data-group]").forEach(function (section) {
        section.hidden = !(f === "all" || section.getAttribute("data-group") === f);
      });
      // Screen readers hear the result ("Showing 7 of 13"), since the list changes silently.
      if (announce) status.textContent = "Showing " + shown + " of " + cards.length;
    }
    filters.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.getAttribute("data-filter");
        if (f !== fromUrl()) history.pushState(null, "", location.pathname + (f === "all" ? "" : "?show=" + f));
        apply(f, true);
      });
    });
    window.addEventListener("popstate", function () { apply(fromUrl(), true); });
    apply(fromUrl(), false);
  });

  /* ---------- Keyboard focus is always fully on screen (Firefox leaves a half-visible item where it is) ---------- */
  safely("focus", function () {
    document.querySelector("main").addEventListener("focusin", function (e) {
      if (e.target.matches("a:focus-visible, button:focus-visible")) e.target.scrollIntoView({ block: "nearest" });
    });
  });

  /* ---------- Back to top (after two screens) and reading progress ---------- */
  safely("scroll", function () {
    var toTop = document.querySelector("[data-top]");
    var progress = document.querySelector("[data-progress]"); // case studies and assignments only
    var queued = false;
    function update() {
      queued = false;
      var y = window.scrollY, end = root.scrollHeight - window.innerHeight;
      if (toTop) toTop.classList.toggle("show", y > window.innerHeight * 2);
      if (progress) progress.style.transform = "scaleX(" + (end > 0 ? Math.min(1, Math.max(0, y / end)) : 0) + ")";
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    if (toTop) toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0 }); // smooth or instant: the stylesheet decides, following reduced motion
      document.querySelector(".brand").focus({ preventScroll: true });
    });
    update();
  });

  /* ---------- Copy link ---------- */
  safely("copy-link", function () {
    var status = document.querySelector("[data-copy-status]");
    if (!status || !navigator.clipboard) return; // the buttons stay hidden where copying can't work
    document.querySelectorAll("[data-copy]").forEach(function (btn) {
      var label = btn.querySelector("[data-copy-label]"), idle = label.textContent, timer;
      function say(message) {
        label.textContent = message;
        status.textContent = message;
        clearTimeout(timer);
        timer = setTimeout(function () { label.textContent = idle; status.textContent = ""; }, 2500);
      }
      btn.addEventListener("click", function () {
        navigator.clipboard.writeText(location.origin + location.pathname + btn.getAttribute("data-copy"))
          .then(function () { say("Link copied"); }, function () { say("Couldn't copy"); });
      });
      btn.hidden = false;
    });
  });

  /* ---------- Pictures: a quiet placeholder while one is still loading ---------- */
  safely("loading", function () {
    document.querySelectorAll("img[data-load]").forEach(function (img) {
      if (img.complete) return;
      function done() { img.classList.remove("loading"); }
      img.classList.add("loading");
      img.addEventListener("load", done);
      img.addEventListener("error", done);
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

})();
