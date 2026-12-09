// Edge middleware for every request that isn't a static asset (see public/_routes.json).
//
// Request lifecycle:
//   1. request.received  — trace context created (or continued from the caller's `traceparent`)
//   2. guard             — canonical-host redirect, method allow-list
//   3. origin.fetch      — static file served via next(), with a timeout
//   4. fallback          — on error, retry straight from the asset store; if that fails, a plain 503
//   5. response.sent     — security headers ensured, trace headers added, one summary log line
//
// The middleware fails open: whatever goes wrong inside it, the visitor still gets the page if the
// asset store can serve it. It holds no secrets and makes no outbound network calls.

import { applySecurityHeaders } from "../lib/edge/security-headers.js";
import { startTrace, requestFields, log, clean } from "../lib/edge/trace.js";

const ORIGIN_TIMEOUT_MS = 10_000;
const READ_METHODS = new Set(["GET", "HEAD"]);
// Fixed same-site path redirects. Targets are relative paths only, so they can never point off-site.
const PATH_ALIASES = { "/security.txt": "/.well-known/security.txt" };
// Search-engine ownership files (e.g. Google Search Console) must answer 200 at their exact .html URL.
// Pages normally 308-redirects /x.html to /x, which verifiers may reject, so serve these directly.
const VERIFICATION_FILE = /^\/google[0-9a-f]{16}\.html$/;
// Never public, even if a stale copy is still in Cloudflare's cache: any path segment starting with "_"
// (authoring templates, _headers, _routes.json) and the 404 page's own URL, which must not answer 200.
const NOT_PUBLIC = /(^|\/)_[^/]*|^\/404(\.html)?$/;
// Lets Chromium browsers fetch a page when a visitor starts to click or hovers a link, so navigation
// feels instant. Rules are in a same-origin file (an inline <script> would need a CSP exception).
const SPECULATION_RULES_PATH = "/speculation-rules.json";

class TimeoutError extends Error {
  constructor(ms) { super(`origin did not respond within ${ms} ms`); this.name = "TimeoutError"; }
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new TimeoutError(ms)), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Canonical host from SITE_URL, or null if it isn't set to a real custom domain. */
function canonicalHost(siteUrl) {
  try {
    const u = new URL(siteUrl);
    return u.protocol === "https:" && !u.hostname.endsWith(".pages.dev") ? u.hostname : null;
  } catch { return null; }
}

/**
 * The production *.pages.dev alias and www. both 301 to the canonical domain, so search engines see
 * one site. Preview deployments (<hash>.<project>.pages.dev) are left alone but marked noindex.
 */
function hostPolicy(url, siteUrl) {
  const host = url.hostname;
  const canon = canonicalHost(siteUrl);
  const isPagesDev = host.endsWith(".pages.dev");
  const isPreview = isPagesDev && host.split(".").length > 3;
  if (canon && host !== canon && (host === `www.${canon}` || (isPagesDev && !isPreview))) {
    return { redirect: `https://${canon}${url.pathname}${url.search}` };
  }
  if (Object.prototype.hasOwnProperty.call(PATH_ALIASES, url.pathname)) return { redirect: PATH_ALIASES[url.pathname] };
  return { noindex: isPreview };
}

function plain(status, body, extra = {}) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}

/**
 * An error response a person can act on. Browsers get a small HTML page in the site's style (the
 * stylesheet's original path stays available) with a way back; other clients get plain text. All text
 * is fixed here, never taken from the request.
 */
function errorResponse(request, status, title, message, extra = {}) {
  const accept = (request.headers && request.headers.get("accept")) || "";
  if (!accept.includes("text/html")) return plain(status, `${message}\n`, extra);
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Jayant Goswami - Product Manager</title>
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="stylesheet" href="/assets/css/style.css">
</head>
<body>
  <main id="main" class="container section">
    <h1>${title}</h1>
    <p>${message}</p>
    <p><a class="btn btn-primary" href="/">Go to the home page</a></p>
  </main>
</body>
</html>
`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}

/** The site's own 404 page with a real 404 status; plain text if the asset store can't provide it. */
async function notFound(request, url, env) {
  try {
    const page = await withTimeout(env.ASSETS.fetch(new Request(new URL("/404", url.origin))), ORIGIN_TIMEOUT_MS);
    if (page.ok) {
      return new Response(page.body, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    }
  } catch { /* fall through to plain text */ }
  return plain(404, "Not found\n");
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const started = Date.now();
  const url = new URL(request.url);
  const trace = startTrace(request);
  const fields = requestFields(request, url, trace);
  let response;
  let outcome = "ok";
  let error = null;
  let originMs = null;

  try {
    const policy = hostPolicy(url, env && env.SITE_URL);
    if (policy.redirect) {
      outcome = "redirect";
      response = new Response(null, { status: 301, headers: { Location: policy.redirect, "Cache-Control": "public, max-age=3600" } });
    } else if (!url.pathname.startsWith("/api/") && !READ_METHODS.has(request.method)) {
      outcome = "method_not_allowed";
      response = plain(405, "Method not allowed\n", { Allow: "GET, HEAD" });
    } else if (NOT_PUBLIC.test(url.pathname)) {
      outcome = "not_public";
      response = await notFound(request, url, env);
    } else {
      const t = Date.now();
      if (VERIFICATION_FILE.test(url.pathname) && env && env.ASSETS) {
        const assetUrl = new URL(url.pathname.slice(0, -".html".length), url.origin);
        response = await withTimeout(env.ASSETS.fetch(new Request(assetUrl, { method: request.method })), ORIGIN_TIMEOUT_MS);
      } else {
        response = await withTimeout(next(), ORIGIN_TIMEOUT_MS);
      }
      originMs = Date.now() - t;
    }
    if (policy.noindex) fields.preview = true;
  } catch (e) {
    error = { name: clean(e && e.name, 40), message: clean(e && e.message, 200) };
    if (e instanceof TimeoutError) {
      outcome = "timeout";
      response = errorResponse(request, 504, "This page is taking too long",
        "The server didn't respond in time. Please reload the page in a moment.", { "Retry-After": "10" });
    } else {
      outcome = "fallback";
      try {
        response = await withTimeout(env.ASSETS.fetch(request), ORIGIN_TIMEOUT_MS);
      } catch (e2) {
        outcome = "error";
        error.fallback = clean(e2 && e2.message, 200);
        response = errorResponse(request, 503, "Temporarily unavailable",
          "The site is having a moment. Please reload the page in about 30 seconds.", { "Retry-After": "30" });
      }
    }
  }

  // Responses from next() can be immutable; copy so headers can be set.
  try {
    response = new Response(response.body, response);
    const h = response.headers;
    applySecurityHeaders(h, url.pathname);
    h.set("X-Request-Id", trace.traceId);
    h.set("Reporting-Endpoints", `csp="/api/report?trace=${trace.traceId}"`);
    const total = Date.now() - started;
    h.set("Server-Timing", `edge;dur=${total}` + (originMs != null ? `, origin;dur=${originMs}` : "") + `, trace;desc="${trace.traceId}"`);
    if (fields.preview) h.set("X-Robots-Tag", "noindex, nofollow");
    const type = h.get("content-type") || "";
    if (url.pathname === SPECULATION_RULES_PATH) {
      h.set("Content-Type", "application/speculationrules+json"); // the type browsers require
    } else if (response.status === 200 && type.startsWith("text/html")) {
      h.set("Speculation-Rules", `"${SPECULATION_RULES_PATH}"`);
    }
  } catch (e) {
    // Header decoration is best-effort; the page itself is what matters.
    error = error || { name: clean(e && e.name, 40), message: clean(e && e.message, 200) };
  }

  const status = response.status;
  log(error ? (outcome === "fallback" ? "warn" : "error") : status >= 500 ? "error" : status >= 400 ? "warn" : "info", "request", {
    ...fields,
    status,
    outcome,
    duration_ms: Date.now() - started,
    origin_ms: originMs,
    content_type: clean(response.headers.get("content-type"), 60),
    error,
  });
  return response;
}
