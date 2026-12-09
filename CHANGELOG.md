# Changelog

All notable changes to jayantgoswami.com. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project uses [Semantic Versioning](https://semver.org/) adapted for a website:

- **MAJOR:** a redesign, a new platform, or anything that changes URLs visitors or search engines rely on.
- **MINOR:** new pages, sections, features, prototypes or security/observability capabilities.
- **PATCH:** content edits, fixes, copy changes, dependency or configuration tweaks.

Every release is tagged in git as `vX.Y.Z` on the commit that was deployed. To tag in GitHub Desktop:
**History → right-click the commit → Create Tag…**, then **Push origin**. Every release has a rollback
plan: the standing procedure is [docs/ROLLBACK.md](docs/ROLLBACK.md), and each version's plan is in
[docs/VERSION-HISTORY.md](docs/VERSION-HISTORY.md), the narrative release notes.

Add new entries under **Unreleased** as you work; rename the heading to a version and date when you
deploy.

## [Unreleased]

## [1.7.0] - 2026-12-09

OAuth Atlas, the first hosted prototype, goes live on the site, and every deploy is now tested in real
browsers. Release notes and rollback plan: [docs/VERSION-HISTORY.md](docs/VERSION-HISTORY.md#170--oauth-atlas-goes-live-and-every-deploy-is-tested-in-real-browsers).

### Added
- **OAuth Atlas case study** (`/case-studies/oauth-atlas`) on the Work tab (6 case studies, 12 items),
  with a screenshot, *Try it live ↗* and the source on GitHub.
- **OAuth Atlas demo card** on the Demos tab, structured like CampaignCrafter's (Problem / Solution /
  Impact, media, links); the screenshot opens the live prototype.
- **Home → See a prototype** shows OAuth Atlas and CampaignCrafter side by side, with *All demos*.
- `oauth-atlas-preview.webp` (1280×720, 42 KB) from `assets-src/oauth-atlas-source.png` via `npm run images`.
- **Post-deploy live browser suite** (`tests/live/`, `playwright.live.config.js`, `npm run test:live`):
  every page in Chromium, Firefox, WebKit, iPad Mini, Pixel 7 and iPhone 14 plus a throttled
  slow-mobile network; header/footer consistency, light theme, card alignment, security headers,
  private files, outbound-link allow-list, axe, and cross-site checks that every linked prototype is up
  with secure headers and opens without `window.opener`. Runs in `smoke.yml` after the smoke test.
- **`preview.yml`**: on every pull request, waits for the Cloudflare Pages preview and runs the smoke
  test and the live suite against it (skips with a notice if previews are off).
- **Regression tests** `tests/e2e/prototypes.spec.js`: the OAuth Atlas cards, links (new tab,
  `noopener noreferrer`), image, filter counts, sitemap and card alignment on every page that features it.
- **[docs/ROLLBACK.md](docs/ROLLBACK.md)** and **[docs/VERSION-HISTORY.md](docs/VERSION-HISTORY.md)**.
- Smoke test: `/case-studies/oauth-atlas` (status, headers, trace ID) and two content checks (50 checks).

### Changed
- Build allow-list adds `https://github.com/jayant4202/oauth-atlas`.
- Lighthouse budgets also cover the OAuth Atlas case study.
- Demos and Work page descriptions mention OAuth Atlas.

### Fixed
- **Live suite false failures on `pages.dev` deployments (OPS-010).** Cloudflare Web Analytics' endpoint rejects beacons
  from `pages.dev` hosts; the suite now tolerates exactly those errors there (never on jayantgoswami.com).
- **Production deploys had stopped (OPS-012).** Cloudflare's production branch was still `main` after the rename to
  `portfolio-main`; fixed in the Cloudflare dashboard before this release.
- **CI and the post-deploy smoke test didn't run on pushes (OPS-009).** Both workflows listened to
  `main`, but the default branch is `portfolio-main`; only the daily scheduled smoke run still ran.

## [1.6.1] - 2026-12-07

### Fixed
- **Smoke test failed right after the 1.6.0 deploy (OPS-007, run 47861778886).** Five checks that need
  Cloudflare's edge functions (POST / â 405, /security.txt â 301, both report-endpoint checks, the
  home page canonical) failed about 5 seconds after the deployment first served the commit; the
  same checks passed minutes later and the site itself was never affected. The workflow now waits
  until the deployment's functions answer correctly three times in a row before testing.
- `scripts/smoke.sh` retries a failed check once after 5 seconds (a pass on retry is a warning), and
  status checks now report the codes received instead of only the check name. Content checks use the
  same timeouts and network retries as the rest.

## [1.6.0] - 2026-12-07

Experience, resilience and error handling, with a public issues register. Every change is tracked in
[docs/ISSUES.md](docs/ISSUES.md) by ID.

### Added
- **Issues register** ([docs/ISSUES.md](docs/ISSUES.md)): every known bug, performance,
  accessibility, SEO, security, operations and dependency issue, with severity, status, fix and
  target release, plus the release plan for 1.7.0 and 2.0. Open account and DNS weaknesses are listed
  without details until fixed.
- **Instant navigation (PERF-002):** a `Speculation-Rules` header and `/speculation-rules.json` let
  Chromium browsers prefetch a page when the visitor hovers or starts to tap a link. Downloads, PDFs,
  video, the API and new-tab links are never prefetched. No CSP exception was needed.

### Fixed
- **UX-002:** on phones without JavaScript, the menu links were hidden behind a button that couldn't
  open. They now show as a second header row.
- **UX-004:** when the site is down or slow, browsers get a styled HTML error page (503, 504) with a link
  home and `noindex`, instead of bare text. Other clients still get plain text.
- **SEC-003:** a removed page could still be served from Cloudflare's cache (the authoring template,
  seen live after 1.5.0). Any path segment starting with `_` now always answers 404.
- **BUG-003:** `/404` and `/404.html` answered 200 (a "soft 404"); they now answer 404.
- **A11Y-001:** phone menu: Escape returns focus to the menu button, a tap outside closes the menu, and
  the button declares what it controls (`aria-controls`).
- **A11Y-002:** work filters announce their result to screen readers ("Showing 5 of 11").
- **UX-003:** filter buttons are hidden when JavaScript is off, since every card is already shown.
- **DEP-001:** `npm audit fix` updates the local Cloudflare dev server (wrangler 4.171.1) to clear a
  high-severity `ws` advisory and a low `minimatch` one. Dev tools only; this supersedes Dependabot PR #5.
- Docs: the operations guide no longer hints at the state of the Cloudflare account's 2FA.

### Tests
- 135 unit tests (11 new: never-public paths, HTML error pages, speculation rules) and 183 browser
  tests passing locally across Chromium, Firefox, WebKit, and Chrome and Safari on phones.
- New browser tests: the phone menu without JavaScript, tap-outside and focus return, filter
  announcements, `/404` status, and prefetch on hover verified through Chromium's own diagnostics
  (which caught a pattern that would have silently disabled prefetching).

## [1.5.0] - 2026-12-05

Google indexing fixed at the root, faster first paint, hardened encryption, and the site prepared
for hosted prototypes.

### Fixed
- **Google Search Console: "Duplicate without user-selected canonical" (5), "Page with redirect" (3),
  "Crawled – currently not indexed" (2).** Cloudflare serves pages at extensionless URLs (`/work`) and
  308-redirects `/work.html` there, but every canonical tag, `og:url`, sitemap entry and internal link
  pointed at the `.html` URL. Google found canonicals that redirect, ignored them, and treated the two
  URLs as duplicates.
  - All of them now use the extensionless URL. The home page canonical is `https://jayantgoswami.com/`.
  - The build fails if any link, canonical or sitemap entry ends in `.html`, and its link checker
    resolves extensionless URLs.
  - Old `.html` URLs keep working: they redirect, and Google consolidates them over the next recrawls.
- **The case-study authoring template was public** at `/case-studies/_template`, with a canonical
  pointing to a page that doesn't exist. The build no longer publishes `_*.html` files.
- **Encryption layer hardening** (`lib/edge/pii.js`; no data affected, since none has been stored yet):
  - Malformed tokens (bad base64 length, too-short ciphertext) now always raise `PIIDecryptError`
    instead of a raw browser `DOMException`.
  - Decryption requires the purpose label, as encryption already did. Labels are restricted to
    `[a-z0-9:._-]`, at most 64 characters, so the associated data can't be ambiguous.
  - The token's version and key id are now authenticated with the ciphertext, so a token can't be
    pointed at another key or relabelled without decryption failing.
  - Five new unit tests cover these cases.
- Flaky e2e test: the stylesheet-recovery test no longer fails when its check lands mid-reload.

### Changed (PageSpeed Insights)
- **Theme script inlined** into each page's `<head>` by the build. It was the slowest render-blocking
  request (PageSpeed estimated 470 ms on mobile). The CSP allows exactly this script by its SHA-256
  hash; `unsafe-inline` stays forbidden, and editing `theme.js` fails the build until the hash is
  updated in both header sources.
- **No layout shift from the theme picker:** CSS shows it from first paint once the theme script has
  run, instead of `main.js` revealing it later. It stays hidden without JavaScript.
- **HSTS `preload`** added (`max-age=63072000; includeSubDomains; preload`).
- Not changed, by design: PageSpeed's "legacy JavaScript" and "cache lifetime" notes are about
  Cloudflare's own analytics script, and its CSP note about host allow-lists refers to that same
  single, exact host. Scores were already 100 in all four categories on mobile and desktop.

### Added
- **Ready to host prototypes:** [docs/PROTOTYPES.md](docs/PROTOTYPES.md) is the hosting contract for
  prototypes built in separate Claude Code sessions: one Worker per prototype on
  `<name>.apps.jayantgoswami.com`, required headers, secret handling, spend and rate limits, PII
  encryption, embedding rules and a launch checklist. The build's link allow-list and the prototype
  viewer now accept `*.apps.jayantgoswami.com`.
- E2E tests: extensionless canonicals with no `.html` links on every page, a sitemap with
  extensionless URLs only, templates not published, and the inline theme script matching its CSP hash.

### Fixed (monitoring only)
- **GitHub smoke test failed every run since 2026-11-30.** Cloudflare Bot Fight Mode challenges
  GitHub's runners on jayantgoswami.com, and the free plan can't exempt them. The workflow now reads
  the Cloudflare Pages check run for the commit, derives that deployment's own address
  (`<id>.portfolio-jg.pages.dev`, the same build outside the challenged zone), confirms it serves the
  commit, and runs the HTTP checks there. TLS, certificate and http→https checks still target the
  domain; if Cloudflare challenges one of those, it shows as a warning instead of a failure.
- `scripts/smoke.sh` takes `SITE_HOST` for the public domain, separate from the URL it tests, and
  reports skipped checks.

## [1.4.2] - 2026-12-05

Search Console clean-up: PDFs and the demo video each have one URL again.

### Fixed
- **Google Search Console: "Duplicate without user-selected canonical" (2 PDFs) and "Crawled – currently
  not indexed" (a PDF and the demo video under two URLs).** The build added a `?v=` version stamp to
  video and PDF links. Cloudflare Pages ignores query strings, so every stamp served the same file under
  a new URL, and each new stamp looked like a duplicate page to Google.
  - Video and PDF links now use their clean URL (`/assets/docs/<name>.pdf`). The build fails if any
    asset link carries a query string.
  - Video and PDFs send a `Link: <clean URL>; rel="canonical"` header, so the `?v=` URLs Google already
    knows fold into the clean one.
  - New e2e tests and a smoke check cover both.

### Fixed (tests and monitoring)
- CI: the "video downloads nothing until played" test is skipped on Playwright WebKit, whose Linux build
  (no H.264) probes MP4 sources regardless of `preload="none"`. Real Safari is unaffected.
- Smoke test: the post-deploy wait step now detects a Cloudflare bot challenge and says so, instead
  of waiting 15 minutes and reporting the commit as "not live".
- Smoke test reliability:
  - Removed `pipefail`. With `grep -q`, it made a random passing check fail: curl got SIGPIPE when grep
    stopped reading early.
  - `openssl` TLS checks have a 15-second watchdog. One hung for about 15 minutes on macOS.
  - Every request retries network errors twice.
  - Private-file checks report the status they actually received.
  - TLS 1.1 refusal is checked with curl, which has a hard timeout. macOS openssl could hang there.
  - The watchdog no longer holds the output pipe, which added about 14 s per TLS check.
  - A typical run now takes 13 s, down from occasionally 15+ minutes.
- E2E: the six-width header-icon test has a 90 s budget, so it no longer times out on slow machines.

## [1.4.1] - 2026-11-26

Hotfix: the site could render unstyled in a browser after the 1.4.0 deploy.

### Fixed
- **Unstyled pages after a deploy (seen in Safari).**
  - *Cause:* Cloudflare Pages ignores `?v=` query strings. While 1.4.0 propagated, a browser could get
    the new page with the old stylesheet. The integrity check (SRI) correctly refused it, and
    1.4.0's new one-year `immutable` cache kept the refused copy, so reloading didn't help.
  - *Fix:* CSS, JS and images are now served from content-hashed filenames
    (`/assets/h/style.<hash>.css`). A URL can only ever return one version. A file that isn't there
    yet is an uncached 404, never wrong bytes.
  - *Caching:* only `/assets/h/*` keeps the one-year cache. Original paths, video and PDFs are back
    to one day.
- **Self-healing:** if the stylesheet ever fails to load (for example during a deploy), the page
  reloads itself once. A per-tab guard prevents loops.

### Added
- Build gate: fails if any page, stylesheet or `srcset` still references an unhashed CSS, JS or
  image path.
- Tests:
  - every CSS, JS and image URL is content-hashed and cached for a year
  - original paths keep a 1-day cache
  - a missing hashed file is an uncached 404
  - recovery reloads once, then stops (no loop)

## [1.4.0] - 2026-11-26

Profile icons, PII protection, speed and image loading, and bug fixes.

### Added
- **GitHub and LinkedIn icons in the top-right corner of every page.** They open the profiles in a
  new tab (`rel="me noopener noreferrer"`) and replace only the header's "LinkedIn ↗" button. Every
  other LinkedIn button and link (home CTA, About, footer, mobile menu) is unchanged. They are
  visible at every width down to 320 px: on very narrow phones the name text hides and the photo stays.
  GitHub was also added to the build's outbound-link allow-list and to the structured data (`sameAs`).
- **PII protection layer (`lib/edge/pii.js`):**
  - Redaction of emails, phone numbers and IPs, applied to every log line.
  - HMAC pseudonymisation; the report endpoint's rate limiter no longer holds raw IPs, even in memory.
  - AES-256-GCM encryption with purpose binding and key rotation, ready for any stored PII (roadmap
    v2.0). It is configured through a Cloudflare secret, never the repo, and fails closed.
  - 40 new unit tests.
- PII inventory and key-management runbook in SECURITY.md.
- `/version.json` (the deployed commit). The post-deploy smoke test now waits for the pushed commit to
  be live before testing.
- `npm run images` (`scripts/optimize-images.mjs`, sharp): generates every photo size and format from
  one master.
- New tests:
  - header icons on every page and at every width
  - other LinkedIn links untouched
  - modern image formats served, hidden photos not downloaded
  - video not downloaded until played
  - cache headers
  - `version.json`
- Build gate: every `srcset` image and video `poster` must exist and be fingerprinted.
- `docs/SETUP.md`: step-by-step Mac setup guide (with links) for development, testing, automation and
  maintenance, covering account security, update cadence and troubleshooting.
- `.githooks/pre-commit`: blocks commits that contain secrets (gitleaks) or fail the release gate.
  Works from GitHub Desktop. Enable with `git config core.hooksPath .githooks`.
- Google Search Console ownership file `/google8b0f2db1d47e57ef.html`. The middleware serves Google
  verification files directly with a 200, bypassing Pages' `.html` → extensionless 308 redirect, which
  verifiers can reject. Covered by unit and end-to-end tests; excluded from page tests and HTML lint.

### Changed (speed and image loading)
- **Photos are served as AVIF and WebP with JPEG fallback,** via `<picture>`. The About photo drops
  from 91 KB to 19 KB, and the header avatar from 6.7 KB to 2.5 KB.
- **The About page no longer downloads images it hides:**
  - Phones get a 1-pixel placeholder instead of the large photo.
  - The small mobile avatar is lazy-loaded at 160 px instead of a 360 px photo.
- **Link-preview image: 667 KB PNG → 30 KB JPEG,** with `og:image` width, height and alt text.
- **Demo video:**
  - It now downloads only when played (`preload="none"`), with an 11 KB poster frame.
  - Fixed width, height and aspect ratio prevent layout shift.
- **Fingerprinted CSS, JS and images are cached for a year** (`immutable`). Video and PDFs stay at
  one day.
- Result: every page weighs 21–32 KB on first load, and Lighthouse is 100/100/100/100 on all
  tested pages (Demos performance 99 → 100).

### Fixed
- **Cloudflare Web Analytics still recorded nothing.** The beacon loaded but posts to `/cdn-cgi/rum`
  on the site itself, which `connect-src` blocked. Added `'self'` to `connect-src`.
- **The post-deploy smoke test never ran:** Cloudflare Pages doesn't emit GitHub `deployment_status`
  events. It now triggers on push and waits for the commit to go live.
- **Smoke-test failures on GitHub were unreadable without signing in.** Each failed check is now a
  public annotation, and a Cloudflare bot challenge is detected and explained in one message.
- GitHub Actions updated to v7 (checkout, setup-node, upload-artifact). This removes the Node 20
  deprecation warnings and supersedes Dependabot PRs #1–#3.
- PII redaction patterns: phone numbers ending a sentence and `::`-compressed IPv6 addresses are now
  caught, and clock times are no longer mistaken for IPv6 (found by the new tests).

## [1.3.0] - 2026-11-24

Testing and automation foundation (roadmap v1.3).

### Added
- **Automated test suite** (`npm run check`), documented in `docs/TESTING.md`:
  - 70 Vitest unit tests for the edge middleware, report endpoint and helpers. A mutation check
    confirmed that planted bugs fail the suite.
  - 143 Playwright end-to-end tests on `wrangler pages dev`, which applies the real headers and
    Functions. They cover Chromium, Firefox, WebKit, Pixel 7 and iPhone 14: every page, theme picker,
    filters, mobile menu, media fallbacks, no-JS mode, server security and the report endpoint.
  - axe-core accessibility scan of every page: 0 serious or critical issues.
  - html-validate (standards + a11y), ShellCheck, and Lighthouse CI budgets. Baseline is
    100/100/100/100.
- `scripts/smoke.sh`: 44 checks against the live site.
- **GitHub Actions:**
  - `ci.yml`: build gate, ShellCheck, gitleaks, Semgrep, unit, HTML, end-to-end, Lighthouse.
  - `smoke.yml`: after each production deploy, plus daily.
  - Dependabot: weekly.
- `package.json` (dev tooling only), `package-lock.json`, `.nvmrc`.

### Changed
- `robots.txt`: removed the non-standard `Content-Signal` line, which failed robots.txt validators
  (Lighthouse SEO 92 → 100). The AI-training opt-out is unchanged: per-crawler `Disallow` rules,
  plus Cloudflare's edge policy.
- Removed redundant `aria-label` attributes from result lists (flagged by html-validate).
- `build.sh` and `smoke.sh` are now ShellCheck-clean.
- The local dev server runs over HTTPS, so Safari-engine tests use the exact production CSP.

### Deploy notes
- Set `SKIP_DEPENDENCY_INSTALL=1` in Cloudflare Pages. The build doesn't need the new dev tools.
- Optional: protect `main` with required CI checks (docs/TESTING.md → "Making CI a real gate").

## [1.2.1] - 2026-11-24

Security sanity pass on the live site.

### Fixed
- **Stale security headers on cached files.** Cloudflare's cache keeps the headers a file was first
  cached with. Files whose content never changed (the demo video, images) were still serving headers
  from the first deployment. Asset fingerprints now cover both the file and `public/_headers`, so any
  header change gives every asset a new URL. The video, resume and assignment PDFs are now
  fingerprinted too. The build fails if any asset link lacks a fingerprint.
- **Cloudflare Web Analytics was silently blocked** by the Content-Security-Policy, so no visits were
  recorded. The CSP now allows exactly `static.cloudflareinsights.com` (script) and
  `cloudflareinsights.com` (beacon). The privacy page describes the cookieless analytics.
- `/security.txt` now redirects to `/.well-known/security.txt` (RFC 9116 legacy location).

### Changed
- CSP reports are classified by likely origin (`browser-extension`, `cloudflare-bot-detection`,
  `unknown`). Expected noise is logged at `info`, so only `unknown` violations appear as warnings.
  `'report-sample'` was added to `script-src` to make classification possible.

### Verified (live)
- All 12 security headers are present on every page, redirect, 404 and API response.
- HTTP redirects to HTTPS. TLS 1.0 and 1.1 are refused; TLS 1.3 is negotiated. The certificate is
  from Google Trust Services, valid until Feb 2027.
- No open redirects, path traversal, reflected input, source-file exposure, cookies or
  `X-Powered-By` leaks. Non-GET methods return 405. The report endpoint rejects wrong types, oversized
  bodies and bad JSON, and echoes nothing.
- Pages are cross-origin isolated (`crossOriginIsolated === true`), Trusted Types are enforced, and
  the demo video plays under COEP.

### Known / pending (Cloudflare dashboard)
- `www.jayantgoswami.com` has no DNS record yet.
- DNSSEC, CAA and email anti-spoofing records are not set (see docs/OPERATIONS.md).

## [1.2.0] - 2026-11-22

### Added
- Theme picker: **Dark (default)**, Light, System. Dark applies even without JavaScript.
- Edge middleware (`functions/_middleware.js`): W3C trace context per request, `X-Request-Id`,
  `Server-Timing`, structured JSON logs, canonical-host 301s (`www`, `*.pages.dev`), `noindex` on
  preview deployments, method allow-list, 10 s origin timeout, and a fail-open fallback.
- `POST /api/report`: CSP violation reports linked to the originating page's trace ID, with size,
  type and rate limits.
- Subresource Integrity (SHA-384) on every script and stylesheet.
- `robots.txt` AI policy: search and answer engines allowed, AI training crawlers disallowed,
  `Content-Signal` header.
- Engineering docs: `docs/ARCHITECTURE.md`, `docs/OBSERVABILITY.md`, `docs/OPERATIONS.md`,
  `SECURITY.md`.

### Changed
- CSP hardened: Trusted Types, `worker-src 'none'`, `manifest-src 'self'`, reporting.
- New headers: `Cross-Origin-Embedder-Policy: require-corp`, an expanded `Permissions-Policy`, and
  `Reporting-Endpoints`.
- The build gate now checks parity between `_headers` and the edge header baseline, SRI presence,
  `_routes.json` validity, and the absence of outbound `fetch` in edge code.

### Fixed
- Canonical URLs, sitemap and `security.txt` pointed to an unreachable `*.pages.dev` host
  (`SITE_URL` misconfigured). The build now warns about this.

## [1.1.0] - 2026-11-21

### Added
- Profile photo as the site logo, with an initials fallback.
- Result chips with ▲/▼ trend arrows (green = good, red = bad) on every card and case study.
- Animated background: problems → AI → products.
- CampaignCrafter case study, with a problem / solution / impact summary on Demos.
- About page: Education, Resume and Skills tiles.
- `/.well-known/security.txt`.
- Content-fingerprinted asset URLs (cache-busting).
- Tag-balance check in the build.

### Changed
- Generic, product-focused intro. Tighter spacing. Title Case for tags.
- Work filters show only the selected category.

### Removed
- The live AI demo (spend categoriser) and its API.

## [1.0.0] - 2026-11-20

### Added
- Initial launch on Cloudflare Pages at jayantgoswami.com: home, work, demos, about, privacy, 404.
- 5 case studies, 6 assignments and research pieces, the CampaignCrafter demo video, resume
  download and LinkedIn link.
- Strict CSP and security headers, plus a build-time gate covering link allow-list, PDF safety,
  internal links, inline code and file-size limits.

[Unreleased]: https://github.com/jayant4202/portfolio/compare/v1.4.1...HEAD
[1.4.1]: https://github.com/jayant4202/portfolio/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/jayant4202/portfolio/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/jayant4202/portfolio/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/jayant4202/portfolio/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/jayant4202/portfolio/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/jayant4202/portfolio/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/jayant4202/portfolio/releases/tag/v1.0.0
