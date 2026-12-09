// Console-error filters for the live suite (tests/live/live.spec.js). Pure functions, unit-tested in
// tests/unit/console-filters.test.js against the exact messages each browser prints, so a change here
// can't silently stop (or start) hiding real errors.
//
// Rule for every matcher (SEC-008, code scanning): never match a URL by substring. Parse it and compare
// scheme, exact host and path; in message text, require the scheme, an escaped host, and a path that
// ends at a non-path character (browsers follow the URL with a quote, a full stop or a space).

const END = "(?![A-Za-z0-9_~%-])"; // the path ends here: next char is not part of a path segment

// Cloudflare Web Analytics (OPS-010). WebKit sometimes prints the URL as "https: /cloudflareinsights.com/…".
const RUM_IN_TEXT = new RegExp(`\\bhttps:\\s?\\/\\/?cloudflareinsights\\.com\\/cdn-cgi\\/rum${END}`);
const PREVIEW_CORS = /^Origin https:\/\/[a-z0-9.-]+\.pages\.dev is not allowed by Access-Control-Allow-Origin/;

// Cloudflare Page Shield reports (OPS-013).
const PAGE_SHIELD_HOST = "csp-reporting.cloudflare.com";
const PAGE_SHIELD_IN_TEXT = new RegExp(`\\bhttps:\\/\\/csp-reporting\\.cloudflare\\.com(?![A-Za-z0-9.-])`);

export function isOnHost(url, host, pathPrefix = "") {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname === host && u.pathname.startsWith(pathPrefix);
  } catch { return false; }
}
export const isRum = (url) => isOnHost(url, "cloudflareinsights.com", "/cdn-cgi/rum");
const hostOf = (pageUrl) => { try { return new URL(pageUrl).hostname; } catch { return ""; } };

/** entry: { text, loc }. True if the console error belongs to the analytics request. */
export const fromRum = (e) => RUM_IN_TEXT.test(e.text) || isRum(e.loc);

/**
 * On a pages.dev deployment, drop the errors caused by the analytics endpoint rejecting the beacon, but
 * only when that request really was rejected (network evidence or the browser's own error for it).
 * Returns { kept, tolerated }.
 */
export function filterAnalytics(pageUrl, entries, rumRejected) {
  if (!/\.pages\.dev$/.test(hostOf(pageUrl)) || !(rumRejected || entries.some(fromRum))) return { kept: entries, tolerated: 0 };
  const kept = entries.filter((e) => !(fromRum(e) || (e.loc === "" && PREVIEW_CORS.test(e.text))));
  return { kept, tolerated: entries.length - kept.length };
}

/** On jayantgoswami.com only, drop Page Shield reports the browser cancelled. Returns { kept, tolerated }. */
export function filterPageShield(pageUrl, entries) {
  const host = hostOf(pageUrl);
  if (host !== "jayantgoswami.com" && host !== "www.jayantgoswami.com") return { kept: entries, tolerated: 0 };
  const kept = entries.filter((e) => !(PAGE_SHIELD_IN_TEXT.test(e.text) || isOnHost(e.loc, PAGE_SHIELD_HOST)));
  return { kept, tolerated: entries.length - kept.length };
}
