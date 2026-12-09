// Inlined into every page's <head> by build.sh (CSP allows it by hash) so the theme applies before first paint.
// Themes: "dark" (default), "light", or "system" (follow the device setting). The stylesheet treats a
// missing attribute as dark too, so visitors without JavaScript also get the default.
(function () {
  var t = "dark";
  try {
    var saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark" || saved === "system") t = saved;
  } catch (e) { /* storage blocked (private mode): keep the default */ }
  document.documentElement.setAttribute("data-theme", t);
  // UX-005: main.js always runs before the page's load event. If by then it hasn't started (the file was
  // blocked or failed its integrity check) or hasn't set up the menu, the CSS shows the menu links and
  // hides controls that need it, exactly as for visitors without JavaScript. Full-line comments only:
  // build.sh joins this file into one line.
  window.addEventListener("load", function () {
    var r = document.documentElement;
    if (!r.hasAttribute("data-js")) r.setAttribute("data-js", "off");
    if (!r.hasAttribute("data-menu")) r.setAttribute("data-menu", "fallback");
  });
})();
