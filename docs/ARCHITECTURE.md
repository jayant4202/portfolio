# Architecture

## Goals and constraints

1. **Fast and always available.** Pages are static files on a global CDN, with no origin server to
   fail.
2. **Minimal attack surface.** No runtime dependencies, no state, no secrets. One pinned build tool
   (esbuild) and the only third-party code in the browser is Cloudflare Web Analytics, from the same
   provider that already hosts the site.
3. **Robust by default.** Every enhancement degrades gracefully: no JavaScript, no CSS, a missing
   image or a failed video still leaves a usable page.
4. **Unsafe changes can't ship.** Correctness and security rules are enforced by the build, not by
   reviewers remembering them.
5. **Observable.** Every request that reaches the edge code can be traced and diagnosed.

## Components

```
Browser
  │ HTTPS
  ▼
Cloudflare edge: DDoS · WAF · Bot Fight Mode · AI Labyrinth · AI crawler policy
  │
  ▼
_routes.json ──── /assets/* ─────────────────────────────▶ Static asset store (+ public/_headers)
  │
  │ every other path
  ▼
functions/_middleware.js
  1. trace context (W3C traceparent)
  2. guard: canonical-host 301, method allow-list, 404 for never-public paths (`/_…`, `/404`)
  3. next() ─────────────────────────────────────────────▶ Static asset store, or functions/api/report.js
  4. on error: env.ASSETS.fetch → 503 (504 on timeout): an HTML page for browsers, text otherwise
  5. headers: security baseline, X-Request-Id, Server-Timing, Reporting-Endpoints?trace=…,
     Speculation-Rules on HTML pages (prefetch on hover or tap; rules in /speculation-rules.json)
  6. one JSON log line ──────────────────────────────────▶ Real-time logs / wrangler tail
  │
  ▼
Browser ── CSP violation ── POST /api/report?trace=<page trace> ──▶ functions/api/report.js ──▶ log
```

| Component | Responsibility | Failure behaviour |
|---|---|---|
| Static asset store | Serves `dist/`; applies `_headers` | Cloudflare-managed |
| `_routes.json` | Keeps `/assets/*` off Functions, so they're free, fast and unaffected by edge bugs | — |
| `functions/_middleware.js` | Tracing, header baseline, host canonicalisation | Fails open to the asset store; 10 s origin timeout returns 504 |
| `functions/api/report.js` | Ingests CSP reports | Always 204 for valid input; 4xx for malformed or abusive input |
| `lib/edge/*` | Shared, pure helpers | No I/O except `console` |
| `theme.js` | Applies the saved theme before first paint. Inlined into every page by `build.sh`, allowed by its CSP hash | Storage blocked → dark default |
| `main.js` | Theme picker, menu, filters, media fallbacks, the pointer glow, error reports to `/api/report` (OBS-001) | Each feature in its own `try/catch`; one failure never cascades. Without JavaScript, CSS shows the phone menu links and hides controls that need scripts. If `main.js` fails to load, the head script marks the page (`data-js="off"`, `data-menu="fallback"`) and CSS falls back to the no-JavaScript layout (UX-005) |

### Hosted prototypes

Prototypes run on their own Cloudflare Workers at `<name>.apps.jayantgoswami.com`, deployed from their
own repositories ([PROTOTYPES.md](PROTOTYPES.md)). The portfolio only links to them (new tab,
`noopener noreferrer`); it never embeds or calls them, so its CSP (`frame-src 'none'`, COEP) is
unchanged and a prototype failure can't break the portfolio. The coupling is tested, not assumed: the
build allow-lists `*.apps.jayantgoswami.com`, `tests/e2e/prototypes.spec.js` checks every link, and the
post-deploy live suite probes each linked prototype's health and headers.

| Prototype | Host | Shown on |
|---|---|---|
| OAuth Atlas | `oauth-atlas.apps.jayantgoswami.com` | Home (See a prototype), Demos, Work → case study |

## Request lifecycle

For a page request such as `GET /work.html`:

1. **Edge security:** Cloudflare's WAF, bot and DDoS layers run first. Requests they block never
   reach our code.
2. **Routing:** `_routes.json` includes `/*` and excludes `/assets/*`, so the middleware runs.
3. **Trace context:** `startTrace` continues a valid incoming `traceparent` or starts a new
   128-bit trace ID. Every request gets a new 64-bit span ID.
4. **Guard:**
   - `*.pages.dev` production aliases and `www.` 301-redirect to the canonical `SITE_URL`. Preview
     deployments are left reachable but marked `noindex`.
   - Methods other than `GET` and `HEAD` get `405`, except under `/api/`.
5. **Origin:** `next()` serves the static file, raced against a 10 s timeout.
6. **Fallback:** if `next()` throws, the middleware retries via `env.ASSETS.fetch`. If that also
   fails, it returns a plain-text 503 with `Retry-After`. A timeout returns a 504.
7. **Decorate:** adds any missing baseline security header, plus `X-Request-Id`, `Server-Timing`
   (`edge`, `origin`, `trace`) and a per-request `Reporting-Endpoints` URL that carries the trace ID.
8. **Log:** writes one structured line with status, outcome, durations and sanitised request
   metadata.
9. **Browser:** if the page's CSP blocks something, the browser POSTs a report to
   `/api/report?trace=<id>`. That report is logged with `page_trace_id`, which links it back to step 8.

Static assets (`/assets/*`) take the short path: the CDN serves them with `_headers`, and they get
no trace.

## Key decisions

Each decision, with its context, trade-off and when to revisit it, is recorded once in
[DECISIONS.md](DECISIONS.md). How they shape this architecture:

| Area | Decision | Record |
|---|---|---|
| Platform | Static HTML on Cloudflare Pages; Functions run on documents only, never on assets | D1 |
| Quality | `build.sh` is the release gate: the rules that matter are executable and block deploys | D2 |
| Security | Strict CSP with Trusted Types; the one inline script is allowed by its hash | D3 |
| Caching | Content-hashed asset filenames with SRI and a one-year cache; never `?v=` | D4 |
| Prototypes | Separate Workers on `*.apps.jayantgoswami.com`, linked rather than embedded | D5 |
| Testing | Post-deploy tests run against the deployment's own address and wait until it's ready | D6 |
| Brand | One tab title, photo icons, one card system | D7, D8, D10 |
| Performance | Minify with esbuild, then hash, so SRI covers the exact bytes served | D12 |
| Background | Three decorative layers, all transform- or SVG-animated, none taking clicks | D14 |
| Link previews | Preview image rendered from HTML with the site's own design | D15 |
| Supply chain | CI actions pinned to commit SHAs; downloaded tools verified by checksum | D16 |

Two rules follow from these and are worth knowing before changing code:

- **Header definitions are duplicated and enforced equal.** Cloudflare doesn't apply `_headers` to
  Functions responses, so the middleware re-asserts the same baseline. The build fails if the two
  copies differ.
- **The middleware fails open.** Tracing is best-effort; the page is not. Security headers are still
  applied on the fallback path.

### Background layers

| Layer | Element | What moves | Cost |
|---|---|---|---|
| Colour glows | `body::after` | Slow drift (CSS `transform`, 42 s) | Composited on the GPU; no repaint |
| Neural network | `body::before` → `ai-network.svg` | Signals along links, firing rings, turning hub orbits, flowing streams (SVG animation) | One image; the centre is dimmed so text keeps its contrast |
| Pointer glow | `.bg-spot`, added by `main.js` | Follows the mouse (`transform` inside `requestAnimationFrame`) | Desktop only; no layout or paint per move |

Reduced motion swaps in `ai-network-static.svg`, stops the drift and skips the glow. Print hides all
three. The SVG animates with attributes only, because the CSP blocks `<style>` inside it.

## Extending

- **Embedding a hosted prototype:** add its origin to `frame-src` in both header files, to
  `DEMO_HOST_SUFFIXES` in `main.js`, and to the build allow-list. Note that COEP `require-corp`
  requires the embedded site to send CORP/CORS headers, or the frame will be blocked.
- **New API endpoint:** add `functions/api/<name>.js` exporting `onRequestPost` / `onRequestGet`
  and a catch-all `onRequest` that returns 405. Validate content type and size, sanitise everything
  you log, and keep it free of outbound calls unless you deliberately relax the build rule.
- **Persistent logs:** see [OBSERVABILITY.md](OBSERVABILITY.md#retention).
