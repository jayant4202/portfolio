# Error guide

What each error means, who sees it, and what to do. Use this page when something fails: a visitor
reports a problem, a build stops, a CI gate turns red or a log line looks wrong.

**Quick routing**

| You saw… | Go to |
|---|---|
| An error page or status code on the site | [1. Visitor-facing responses](#1-visitor-facing-responses) |
| A feature that stopped working in the browser | [2. Browser-side fallbacks](#2-browser-side-fallbacks) |
| `BUILD FAILED: …` (locally, in CI or on Cloudflare) | [3. Build errors](#3-build-errors) |
| A red check on a commit or pull request | [4. CI and post-deploy checks](#4-ci-and-post-deploy-checks) |
| A `warn` or `error` line in the logs | [5. Log events](#5-log-events) |

Every response carries an `X-Request-Id` header. Quote it when reporting a problem: it is the trace ID
that ties the response to its log lines ([OBSERVABILITY.md](OBSERVABILITY.md)).

---

## 1. Visitor-facing responses

All error text is fixed in code; nothing from the request is echoed back.

| Status | What the visitor sees | Meaning | Action |
|---|---|---|---|
| **301** | Nothing (the browser follows it) | A non-canonical address (the `www` host or the production `pages.dev` alias) redirects to the canonical domain | None. Expected |
| **404** | The site's "Page not found" page | The page doesn't exist, or the path is never public (files starting with `_`, the 404 page's own URL) | If a real page is missing, check the link; the build blocks broken internal links |
| **405** | `Method not allowed` (plain text) | A request other than GET/HEAD to a page, or anything but POST to `/api/report` | None. Normal for scanners |
| **413** | Empty | A report to `/api/report` was larger than 16 KB | None. Oversized reports are dropped by design |
| **415** | Empty | A report with an unsupported content type | None |
| **429** | Empty, `Retry-After: 60` | Too many reports from one client in a minute | None. A sustained flood shows as `csp.report.rate_limited` in the logs |
| **503** | "Temporarily unavailable", `Retry-After: 30` | The page couldn't be served, even from the fallback path | Check [Cloudflare Status](https://www.cloudflarestatus.com); see the runbook in [OPERATIONS.md](OPERATIONS.md#incident-runbooks) |
| **504** | "This page is taking too long", `Retry-After: 10` | The asset store didn't answer within 10 seconds | Usually transient. Repeated 504s: same runbook as 503 |

## 2. Browser-side fallbacks

The site is built to degrade, never to break. Each case below is reported to `/api/report` as a
`js.error` log line (at most three per page view).

| Symptom | Cause | What the visitor gets |
|---|---|---|
| Menu links shown in a row on a phone, no ☰ button | `main.js` failed to load (UX-005) | A working menu without JavaScript |
| No theme picker or work filters | `main.js` failed to load | All content visible; dark theme |
| One feature missing (for example the pointer glow) | That feature threw an error; `safely()` switched it off (`kind: "feature"`) | Everything else keeps working |
| Page reloads once by itself | The stylesheet failed its integrity check during a deploy | A fresh page with the new stylesheet |
| Initials instead of a photo | The image failed to load | The initials badge |
| "Your browser can't play this video" | The browser can't play MP4 | A download link |

## 3. Build errors

`build.sh` is the release gate: it stops and prints `BUILD FAILED: <reason>`, and nothing deploys.
Run `npm run build` locally to reproduce.

| Message starts with | Meaning | Fix |
|---|---|---|
| `set SITE_URL to your domain` | `SITE_URL` is missing or malformed | Set it (Cloudflare: Settings → Variables). See [SETUP.md](SETUP.md) |
| `placeholder domain still present` | A file contains a `YOUR-DOMAIN` placeholder the build couldn't replace | Use `https://YOUR-DOMAIN.com` exactly, or a relative path |
| `the inline theme script's CSP hash is missing` | `theme.js` changed, so its hash changed | Copy the printed hash into `public/_headers` **and** `lib/edge/security-headers.js` |
| `theme.js still loaded as a file` | A page references `theme.js` in a form the inliner doesn't recognise | Use `<script src="/assets/js/theme.js"></script>` exactly |
| `esbuild is missing` | Dependencies weren't installed | Run `npm ci`. On Cloudflare, `SKIP_DEPENDENCY_INSTALL` must be unset |
| `could not minify` | A CSS or JS file has a syntax error | Fix the file named in the message |
| `… ending in .html` | A link, canonical or sitemap entry uses `.html` | Use the extensionless URL (`/work`, not `/work.html`) |
| `asset references not rewritten` | An asset name the fingerprinting step can't handle | Rename it without spaces or special characters |
| `asset links with a query string` | `?v=` on an asset link | Remove it; the build fingerprints files itself |
| `stylesheet or script without an integrity hash` | A local script or stylesheet escaped the SRI step | Link it with a plain `/assets/…` path |
| `links to sites not on the allow-list` | A new external link | Add the site to `ALLOWED_EXTERNAL` in `build.sh` deliberately, or remove the link |
| `unsafe link scheme` / `meta refresh redirect` / `inline style or event handler` | Code the security policy forbids | Move styles to `style.css` and behaviour to `main.js` |
| `link opens a new tab without rel=noopener` | `target="_blank"` without `rel="noopener"` | Add `rel="noopener noreferrer"` |
| `unclosed <tag>` | Broken HTML structure | Close the tag named in the message |
| `broken internal links` / `bad srcset image references` | A link or image points to a missing file | Fix the path or add the file |
| `not a real PDF` / `PDF contains active content` / `PDF has an unsafe link` | A PDF is corrupt or contains scripts, launch actions or embedded files | Re-export the PDF as a plain document |
| `file over 25 MB` | Cloudflare Pages' per-file limit | Compress the file or host it elsewhere |
| `security header … differs` / `… global headers but …` / `… does not pin it` | `public/_headers` and `lib/edge/security-headers.js` disagree | Make the two match; the message names the header |
| `edge code must not make outbound network calls` | A `fetch()` to the network in `functions/` or `lib/` | Remove it. Edge code only reads the site's own assets |
| `public/_routes.json is missing` / `is not valid` | The routing file is missing or malformed | Restore it from git |
| `files that shouldn't be public` | `.md`, `.sh`, `.env`, key or certificate files in `public/` | Move them out of `public/` |

## 4. CI and post-deploy checks

| Check | Fails when | First step |
|---|---|---|
| **Build gate and static checks** | A build error (section 3), a ShellCheck finding, the gitleaks download failing its checksum, or a secret in git history | Open the job's annotations. For a secret: rotate it first, then remove it |
| **Unit tests (edge code)** | Middleware, report, trace, PII or asset-metadata behaviour changed | `npm run test:unit` |
| **End-to-end, accessibility and security** | A page, feature, accessibility rule (axe) or header test fails in one of five browsers | `npm run test:e2e`; the HTML report is uploaded as an artifact |
| **HTML validation** | Invalid markup | `npm run lint:html` |
| **Static analysis (Semgrep)** | A high-severity code pattern in `functions/`, `lib/` or browser scripts | Fix the pattern; never silence the rule without a written reason in ISSUES.md |
| **Lighthouse budgets** | A score below budget on any audited page | Download the `lighthouse` artifact (the `lighthouse-results` folder) |
| **CodeQL** | A code-scanning alert | Triage into [ISSUES.md](ISSUES.md) as a `SEC` item |
| **smoke** (after deploy) | The deployed commit isn't the pushed one, or a live HTTP, header or TLS check fails | The failed checks are annotations; a check that passed only on retry is a yellow warning, not a failure |
| **Live browser suite** (after deploy) | Real browsers find a broken page, console error or header on the deployment | Download the `playwright-report-live` artifact |

## 5. Log events

One JSON line per event; full schema in [OBSERVABILITY.md](OBSERVABILITY.md#log-schema).

| Event | Level | Meaning | Action |
|---|---|---|---|
| `request` with `outcome: "ok"` / `"redirect"` | info | Normal traffic | None |
| `request`, `outcome: "not_public"` / `"method_not_allowed"` | warn | Someone asked for a hidden file or used the wrong method | None unless sustained (then check Cloudflare's security events) |
| `request`, `outcome: "fallback"` | warn | The normal path failed and the asset store served the page directly | One-off: ignore. A spike: the middleware is unhealthy; roll back |
| `request`, `outcome: "timeout"` | error | Visitor got a 504 | Check Cloudflare Status |
| `request`, `outcome: "error"` | error | Visitor got a 503: both paths failed | Platform incident; follow the runbook |
| `js.error`, `origin: "site"` | warn | A real script error on the site's own pages, reported by the browser | Fix it; `feature` names the component that switched itself off |
| `js.error`, `origin: "other"` | info | An error from an extension, another site, or a report that didn't come from the site's own pages (SEC-012) | None |
| `csp.violation`, `origin: "unknown"` | warn | Something the security policy blocked that isn't a known extension or Cloudflare script | Investigate: a recent change may have added inline code |
| `csp.violation`, `origin: "browser-extension"` / `"cloudflare-bot-detection"` | info | Expected noise | None |
| `csp.report.rate_limited` | warn | One client sent more than 30 reports in a minute | None unless sustained |
| `csp.report.empty` | info | A report arrived with nothing usable in it | None |
