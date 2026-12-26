# Testing and automation

Every change goes through five layers of automated checks. They run locally with one command, and
on GitHub for every push and pull request.

| Layer | Tool | What it proves | Command |
|---|---|---|---|
| Release gate | `build.sh` | Links, SRI, PDF safety, header parity, no secrets or inline code (see README) | `npm run build` |
| Unit | Vitest | Edge middleware and report endpoint: tracing, redirects, 405s, fallbacks, timeouts, sanitisation, rate limits (178 tests, including the PII encryption and redaction layer and published-file metadata) | `npm run test:unit` |
| End-to-end | Playwright on `wrangler pages dev` | Every page in Chromium, Firefox, WebKit, iPad, Android and iPhone sizes: no CSP violations or console errors, no overflow, images load, theme, filters, menu, media fallbacks, no-JS mode | `npm run test:e2e` |
| Accessibility | axe-core (in Playwright) | No serious or critical WCAG 2.1 AA violations on any page | part of `test:e2e` |
| Server security | Playwright request API | All security headers, trace IDs, 405s, `/security.txt` redirect, report-endpoint abuse handling, private files not served, robots policy | part of `test:e2e` |
| Markup | html-validate | Standards-conformant HTML with a11y rules | `npm run lint:html` |
| Performance / SEO | Lighthouse CI | Accessibility ≥ 95 and SEO ≥ 95 (errors); performance and best practices ≥ 90 (warnings) | `npm run lighthouse` |
| Scripts | ShellCheck | `build.sh` and `scripts/*.sh` are clean | `npm run lint:sh` |
| Secrets | gitleaks (CI) | No credentials anywhere in git history | CI only |
| Code security | Semgrep (CI) | No high-severity patterns in edge or browser JS | CI only |
| Production | `scripts/smoke.sh` | 50 live checks: headers, TLS, redirects, private files, certificate and security.txt expiry, prototype links | `npm run smoke` |
| Post-deploy browsers | Playwright on the deployment (`tests/live/`) | Every page in Chromium, Firefox, WebKit, iPad Mini, Pixel 7 and iPhone 14 plus a slow-mobile network: renders without console or enforced-CSP errors, no overflow, visible images load, identical header and footer, light theme, cards line up; security headers, private files, outbound allow-list, axe; every linked prototype is up and secure and opens without `window.opener` | `LIVE_BASE_URL=… npm run test:live` |
| Video watch page | Playwright (`tests/e2e/video.spec.js`) | The watch page leads with one video; complete VideoObject data whose URLs resolve; video sitemap entry; Home, Demos and case study link to it; nothing downloads until play (SEO-005) | part of `test:e2e` |
| Redesign | Playwright (`tests/e2e/redesign.spec.js`) | Every page at 320, 375, 430, 768, 1024, 1280, 1440 and 1920 px, a sideways phone and 200% zoom, each in the device's font and a wide one: no overflow, name visible, targets of 44 px. Floating buttons, progress, Back after in-page links, filters in the address, menu by keyboard, still background, reduced motion, no-JavaScript | part of `test:e2e` |
| Card links | Playwright (`tests/e2e/cards.spec.js`) | The arrow on every linked card (Home, Work) sits on the card's link even while hovered; a Home prototype arrow opens Demos (BUG-004) | part of `test:e2e` |
| Prototype regression | Playwright (`tests/e2e/prototypes.spec.js`) | How each page presents and links to hosted prototypes | part of `test:e2e` |
| Brand identity | Playwright (`tests/e2e/identity.spec.js`) | Every page has the shared tab title and the photo icons; each icon loads as a square image; `/favicon.ico` is a valid 3-size ICO | part of `test:e2e` |
| Code scanning | GitHub code scanning (enabled in the repository settings) | Unsafe patterns in all JavaScript, including tests; alerts under Security → Code scanning | GitHub only |

Current baseline (2026-12-26, v2.3.0): 185 unit and 506 end-to-end tests, all passing (intentional
single-browser checks skipped elsewhere), 0 known dependency vulnerabilities at the last audit (CI). Results for every
release are in [Test results by release](#test-results-by-release).

### Test coverage trend

Automated checks per release. Each bar is a test that runs on every push; end-to-end counts are
summed across the browser projects (six since 2.0.0).

```mermaid
xychart-beta
  title "Automated tests per release"
  x-axis ["1.7.0", "1.7.1", "1.7.2", "1.7.3", "1.8.0", "1.9.0", "2.0.0", "2.0.1", "2.1.0", "2.2.0", "2.3.0"]
  y-axis "Tests" 0 --> 700
  bar [359, 374, 389, 392, 451, 487, 659, 673, 679, 685, 691]
  line [135, 135, 150, 151, 177, 178, 185, 185, 185, 185, 185]
```

| Release | Unit | End-to-end | Total | Change |
|---|---:|---:|---:|---|
| 1.7.0 | 135 | 224 | 359 | Prototype regression suite |
| 1.7.1 | 135 | 239 | 374 | Brand identity checks |
| 1.7.2 | 150 | 239 | 389 | Console-filter tests from real browser messages |
| 1.7.3 | 151 | 241 | 392 | Cross-origin (CORS) checks |
| 1.8.0 | 177 | 274 | 451 | Published-file metadata, browser error reports, no-JS fallbacks |
| 1.9.0 | 178 | 309 | 487 | Report-origin check, Demos layout, About entries, background layers |
| 2.0.0 | 185 | 474 | 659 | Tablet project, every page at 10 sizes, new controls |
| 2.0.1 | 185 | 488 | 673 | About layout, Home sections, Back after in-page links |
| 2.1.0 | 185 | 494 | 679 | Campaign Crafter links |
| 2.2.0 | 185 | 500 | 685 | SignalDesk card |
| 2.3.0 | 185 | 506 | 691 | Ring Rosie card |

Bars: total. Line: unit tests.

## Setup

Install the tools once with [SETUP.md](SETUP.md), then `npm ci` and `npx playwright install`.
What a failing check means, and the first step to fix it: [ERRORS.md](ERRORS.md).

## Everyday commands

```bash
npm run dev           # site at https://localhost:8788 exactly as Cloudflare serves it (accept the local certificate)
npm test              # unit + end-to-end
npm run check         # lint + all tests (run before every push)
npm run test:e2e:ui   # Playwright's visual runner: watch tests, time-travel through failures
npm run lighthouse    # performance/SEO report in .lighthouseci/
npm run smoke         # check the live site
```

A failed Playwright run leaves screenshots and a trace per failure in `test-results/`. Open one with
`npx playwright show-trace test-results/<test>/trace.zip`, or browse the HTML report with
`npx playwright show-report`.

## Why the local server uses HTTPS

The production CSP includes `upgrade-insecure-requests`. WebKit (Safari's engine) applies it even
to `http://localhost`, so on a plain-HTTP server every asset would fail in Safari-engine tests. The
local server runs over HTTPS with a self-signed certificate, so tests use the exact production
policy.

## Known test-environment limits

- **Cloudflare's injections only happen on Cloudflare's hosts.** Web Analytics, bot detection and Page
  Shield are not present on the local server, so a live-suite run against `localhost` can't prove the
  console filters for them. Those filters are unit-tested against recorded real messages
  (`tests/unit/console-filters.test.js`); after changing them, also run the live suite against a
  `pages.dev` deployment (TEST-007).
- **Playwright's WebKit can't play H.264 MP4.** The "video plays" test is skipped on WebKit projects;
  real Safari is unaffected. The broken-video fallback test still runs everywhere.
- **The local emulator differs from Cloudflare** for `/_headers` (502 locally) and `/_routes.json`
  (served locally). Production returns 404 for both, which `smoke.sh` checks against the live site.
- **No visual-regression screenshots yet.** Font rendering differs between macOS and the Linux CI
  runners, so baselines would need generating in CI. Add them when the design stabilises.

## Continuous integration (`.github/workflows/`)

| Workflow | Trigger | Jobs |
|---|---|---|
| `ci.yml` | Every push to `portfolio-main`, every pull request, manual | Build gate + ShellCheck + gitleaks · Semgrep · Unit · HTML · End-to-end · Lighthouse |
| `smoke.yml` | After each push to `portfolio-main`, daily at 08:47 IST, manual | `scripts/smoke.sh` against the commit's own `pages.dev` deployment; TLS checks against jayantgoswami.com. Then the **live browser suite** against the same deployment, with OAuth Atlas probed via its workers.dev address |
| `preview.yml` | Every pull request, manual | Waits for the branch's Cloudflare Pages preview, then runs the smoke test and the live suite against it. Skips with a notice if previews are off |
| `dependabot.yml` | Weekly | Grouped update PRs for dev tools and Actions; CI must pass before merging |

Reports (Playwright HTML, Lighthouse) are attached to each run as downloadable artifacts.

### Making CI a real gate

Cloudflare Pages deploys `main` on its own, independently of GitHub Actions. For tests to block a
bad release:

1. Work on a branch and open a pull request. In GitHub Desktop: **Branch → New branch**, commit,
   **Publish branch**, then **Create Pull Request**. Cloudflare builds a preview URL for the branch,
   and `preview.yml` tests it.
2. On GitHub: **Settings → Branches → Add branch ruleset** for `portfolio-main`. Turn on **Require status
   checks to pass** and select the CI jobs.
3. Merge only when CI is green. The merge deploys to production, and `smoke.yml` then verifies the
   live site.

## Release testing policy

1. **Before merge:** the full local suite (`npm run check`, `npm run lighthouse`) and, for anything
   visitors see, the live suite against the local server (`LIVE_BASE_URL=https://localhost:8788 npm run test:live`
   with `npm run dev` running).
2. **On the pull request:** CI, plus the smoke test and live suite against the Cloudflare preview.
3. **After deploy:** the smoke test and the live suite against the production deployment (`smoke.yml`).
   The release isn't done until both are green. A failure caused by the release → [ROLLBACK.md](ROLLBACK.md).
4. **Cross-site:** a change that links to a prototype must keep both sites green: the portfolio's live
   suite probes every linked prototype, and the prototype's own live suite runs after its deploys.
5. **Record the results** below, newest first, with every release.

## Test results by release

### v2.3.1 (2026-12-26)

| Check | Result |
|---|---|
| Build gate, HTML validation | **Passed** |
| Unit | **All passed** (187 by this runner's count), run with Node's test runner through an adapter because Vitest can't start on this Mac |
| End-to-end (Playwright, 6 projects) | **506 passed, 0 failed** |
| Documents | Links, indexes, order and rollback plans pass |
| All six live sites, read-only | Hidden files, unknown paths, other methods, old TLS and other origins are all refused. Security headers present |
| Not run | ShellCheck, gitleaks, Semgrep and Lighthouse: CI runs them. Physical devices |


### v2.3.0 (2026-12-26)

| Check | Result |
|---|---|
| Build gate, HTML validation | **Passed:** 89 files |
| End-to-end (Playwright, 6 projects) | **506 passed, 0 failed** |
| Live suite's prototype checks, against the local build | **Passed** in Chromium and mobile Chrome: all five prototypes are up and secure, and links open safely |
| Ring Rosie, live | 0.3.0 healthy at commit `99f9737`. 0.4.0, which adds the theme picker, passes its own tests locally and must be deployed before this release |
| Visual | The Demos card looked at on desktop in both themes and on a phone |
| Not run | Unit tests (Vitest can't start on this Mac), ShellCheck, gitleaks, Semgrep and Lighthouse: CI runs them. Physical devices and the production deploy |

### v2.2.0 (2026-12-26)

| Check | Result |
|---|---|
| Build gate, HTML validation | **Passed:** 87 files |
| End-to-end (Playwright, 6 projects) | **500 passed.** With all six profiles running at once, 2 Chromium tests first got 429: the profiles share the report endpoint's limit of 30 a minute. Chromium run alone then passed 140 of 140 |
| Live suite's prototype checks, against the local build | **Passed** in Chromium and mobile Chrome: all four prototypes are up and secure, and links open safely |
| SignalDesk 0.2.0, live | Healthy at commit `cfd2d92`; refuses TLS 1.0 and 1.1; sets no cookie; key journeys pass in Chromium, Firefox and WebKit |
| Visual | The Demos card looked at on desktop and phone |
| Not run | Unit tests (Vitest can't start on this Mac), ShellCheck, gitleaks, Semgrep and Lighthouse: CI runs them. Physical devices and the production deploy |

### v2.1.0 (2026-12-24)

| Check | Result |
|---|---|
| Build gate, HTML validation | **Passed:** 85 files |
| End-to-end (Playwright, 6 projects) | **494 passed, 0 failed** |
| Campaign Crafter 0.1.1, live | Healthy at commit `a5347e9`; refuses TLS 1.0 and 1.1; 25 of 26 smoke checks. The open one: its `VISITOR_HASH_KEY` isn't set |
| Visual | The Demos card and the case study looked at on desktop and phone |
| Not run | Unit tests (Vitest can't start on this Mac), ShellCheck, gitleaks, Semgrep and Lighthouse: CI runs them. Physical devices and the production deploy |

### v2.0.1 (2026-12-24)

| Check | Result |
|---|---|
| 2.0.0 after deploy | Live commit `696f365`. GitHub: all 11 checks green. Live suite on the domain: 138 passed, 2 more on retry (Firefox logged report-only messages that block nothing) |
| Old TLS versions | Refused by the main site and both prototypes, 4 of 4 attempts each |
| Build gate, HTML validation | **Passed:** 85 files |
| End-to-end (Playwright, 6 projects) | **488 passed, 0 failed** |
| Lighthouse (desktop, 7 pages) | **100 in every category** |
| Visual | About, Home, Demos and an assignment looked at on desktop, tablet and phone |
| Not verified | Physical devices; ShellCheck, gitleaks, Semgrep, unit tests in Vitest (CI; no code they cover changed); the production deploy |

Tests changed with the design: the copy-link test is removed with the feature; Demos may have one filled button per live prototype,
and its prototypes no longer show a company. Added: Back after "On this page", the sections on Home and About, and About's order.

### v2.0.0 (2026-12-24)

| Check | Result |
|---|---|
| Build gate, HTML validation | **Passed:** 85 files. `build.sh`, `_headers`, `theme.js` and its CSP hash are unchanged |
| End-to-end (Playwright, 6 projects) | **474 passed, 0 failed**, 372 skipped (single-browser checks). +113 from 1.12.1: the tablet project and `redesign.spec.js` |
| CI, first run on the release branch | **2 failed**, 471 passed, 1 passed on retry (TEST-011). Both failures were real: UX-033 and A11Y-005. Linux's fallback font is wider than the Mac's, which hid them locally |
| After the fix | **474 passed, 0 failed** in the normal font, and again in a copy of the site set in Verdana. The new wide-font check fails on the old stylesheet, as it should |
| Unit | **185 of 185 passed** through a temporary stand-in for Vitest, which can't load on this Mac without Node (see v1.10.0). CI runs the real suite |
| Lighthouse (desktop, 7 pages) | **100 in every category**; LCP 202 to 342 ms (was 202 to 284; Demos is the slowest), CLS 0, TBT 0 |
| Live suite, pointed at the local build | **135 passed**, 4 skipped, including the two hosted prototypes. Security-header and private-file groups run after the deploy |
| Size | CSS + JS minified 34,389 → 28,389 bytes; compressed 9,292 → 8,094 |
| Accessibility | axe: no violations on any page at 375 and 1280 px, in both themes |
| Visual | Every page looked at on phone, tablet and desktop. Checked at 10 sizes × 2 themes by script: no overflow, no covered content, no small targets |
| Found by the tests before release | Clicking a card's arrow did nothing (BUG-004's test); on phones, focus could stop behind the bottom bar. Both fixed |
| Not verified | Physical phones and tablets, screen readers, Windows high contrast; ShellCheck, gitleaks, Semgrep and `npm audit` (CI); the production deploy |

Phone length at 375 px, before → after: Home 5,981 → 4,906, Work 6,321 → 4,226, Demos 3,878 → 3,636, About 4,583 → 4,609,
Lending Atlas 4,460 → 4,523, OAuth Atlas 3,863 → 4,138, video 1,458 → 1,539, privacy 1,750 → 1,750, licence 1,877 → 1,942.
Write-ups are slightly longer because they now carry the topics, larger targets and room for the bottom bar.

**Existing tests changed, each because the design deliberately changed what it checks**

| Test | Change |
|---|---|
| `pages`, `features` (theme, stylesheet recovery), live suite | New background colours, now in one place (`BG` in `helpers.js`) |
| `features`: outside tap closes the menu | Taps the page margin; the old point is now the bottom bar |
| `features`: photo formats | About shows one photo at every size; phones must get the 360 px file |
| `features`: profile icons | In the menu below 768 px. Target size raised from 34 to 44 px |
| `release-1-8`: name on About | Checks the header's name on every device, not the removed profile card |
| `release-1-9`: About headings | Role and company are separate lines; Volunteering is beside Education |
| `release-1-9`: Demos layout | Two columns from 992 px, so a tablet stacks |
| `release-1-9`: animated background (2 tests) | Removed with the feature; replaced by a "flat and still" test |
| `prototypes`: Home and Demos cards | First card is full width on tablets; the company replaces the type badge |
| `cards`: arrows | Scrolls the card to the middle, clear of the bottom bar |

No security or accessibility test was weakened.

### v1.12.1 (2026-12-24)

| Check | Result |
|---|---|
| SEC-015 reproduced | `&amp;lt;b&amp;gt;` in a heading: the old code returned `<b>`, the parser returns `&lt;b&gt;` as written |
| Generator output | Six case-study pages and six preview images **byte-identical** before and after |
| Build gate, HTML validation | **Passed:** 89 files |
| End-to-end (Playwright, 5 projects) | Two full runs, each **360 passed, 1 failed**, 239 skipped. A different `mobile-safari` navigation test failed each time, both with the page loaded (200) and the runner never seeing it finish (TEST-011); both pass when repeated |
| Live site, iPhone emulation | Menu → Work: **24 of 24** loaded |
| Unit (Vitest) | **Not run locally** (native-module limit, see v1.10.0); CI runs the suite |
| Not verified here | That alert 2 is `js/double-escaping` (the page needs sign-in) and closes after the push; ShellCheck, gitleaks, Semgrep, `npm audit`, Lighthouse (CI); production deploy |

### v1.12.0 (2026-12-21)

| Check | Result |
|---|---|
| Build gate (`build.sh`) | **Passed:** 89 files (licence page and six preview images, each also as a hashed copy) |
| HTML (html-validate) | **Passed** |
| End-to-end (Playwright, 5 projects, 2 workers) | **361 passed, 0 failed**, 239 skipped (single-browser checks). +13 from 1.11.0: `release-1-12.spec.js` (Home order, licence page and footer links, preview image per case study); the theme-script CSP test rewritten for SEC-014 |
| Code scanning (SEC-014) | Fix is in the test the alert points to; the alert closes when CodeQL runs on the pushed commit. **Not verified until then** |
| Preview images | All six opened and checked by eye: title, branding and layout correct, 44–54 KB each |
| Unit (Vitest) | **Not run locally** (native-module limit, see v1.10.0). No unit-tested code changed; CI runs the suite |
| Not verified here | ShellCheck, gitleaks, Semgrep, `npm audit`, Lighthouse (CI); production deploy and live suite (after push); Cloudflare items (deferred by the owner) |

### v1.11.0 (2026-12-21)

| Check | Result |
|---|---|
| Search Console exports reviewed (5 reports, 27 URLs) | Every URL checked live with `curl -I`: the 12 `.html` URLs answer 308 to the clean URL; the 14 `?v=` PDF and video URLs answer 200 with a canonical `Link` header to the clean URL; none is linked from the site or the sitemap. Only "Video isn't on a watch page" needed a change |
| Build gate (`build.sh`) | **Passed:** 76 files (+1, the watch page) |
| HTML (html-validate) | **Passed** |
| End-to-end (Playwright, 5 projects) | Full run: **340 passed, 8 failed**, 227 skipped. All 8 failures were Chromium timeouts (including teardown) while the Mac's load average was about 75; they included tests unchanged since passing on 2026-12-16. Rerun of every Chromium spec with 2 workers (as CI): **72 / 72 passed**, including the new `video.spec.js`. Firefox, WebKit and both mobile projects passed in the full run |
| Visual check | Watch page screenshots at 1440×900 and 390×844: the player is the first thing after the heading, above the fold on both |
| Unit (Vitest) | **Not run locally** (native-module limit, see v1.10.0). No unit-tested code changed; CI runs the suite |
| Not verified here | Google's Rich Results test on the deployed page, ShellCheck, gitleaks, Semgrep, `npm audit`, Lighthouse (CI runs the last four); production deploy and live suite (after push) |

### v1.10.3 (2026-12-16)

| Check | Result |
|---|---|
| Reproduced on production (before the fix) | Headless Chromium at 1440×900 and Pixel 7 against jayantgoswami.com: clicking the arrow of each of the 3 Home prototype cards left the page on `/` (desktop); clicking the title link navigated in 440 ms. After hovering, `elementFromPoint` returned the arrow `<span>` above the link |
| New test fails without the fix | `cards.spec.js` against a build without the rule: **failed** on Chromium for Home and Work; passed on mobile Safari (no hover, as expected) |
| Build gate (`build.sh`) | **Passed:** 75 files |
| HTML (html-validate) | **Passed** |
| End-to-end (Playwright, 5 projects) | **335 passed, 0 failed**, 205 skipped (single-browser checks). +15 from `cards.spec.js` |
| Unit (Vitest) | **Not run locally** (native-module limit, see v1.10.0). No unit-tested code changed; CI runs the suite |
| Not verified here | ShellCheck, gitleaks, Semgrep, `npm audit`, Lighthouse (CI runs them); production deploy and live suite (after push) |

### v1.10.1 (2026-12-16)

| Check | Result |
|---|---|
| Build gate (`build.sh`) | **Passed:** 75 files |
| Unit (Vitest) | **Not run locally** (native-module limit, see v1.10.0). No unit-tested code changed; CI runs the suite |
| End-to-end (Playwright, 5 projects) | **320 passed, 0 failed.** First run: 5 failures in `prototypes.spec.js` because the case study's "Results" heading was renamed; it is now "Expected results", which keeps the required structure |
| Live suite | **Not run:** run after both deploys (Lending Atlas 1.1.0 first) |
| Lending Atlas 1.1.0 (its own repository) | 63 unit, 115 e2e × 5 projects (226 / 226 on a double run), golden set 25 / 25, Lighthouse performance 1.0 on home, dashboard and guide: see its TESTING.md |
| Not verified here | ShellCheck, gitleaks, Semgrep, `npm audit`, Lighthouse for the portfolio pages (CI runs them); production deploy |

### v1.10.0 (2026-12-15)

| Check | Result |
|---|---|
| Build gate (`build.sh`) | **Passed:** 75 files; external-link allow-list includes the Lending Atlas repository |
| Unit (Vitest) | **Not run locally:** this machine's Node stand-in can't load Vitest's native module. No unit-tested code changed (`lib/`, `functions/` untouched); CI runs the suite |
| End-to-end (Playwright, 5 projects) | **320 passed, 0 failed** (309 at 1.9.0). `prototypes.spec.js` is now data-driven and covers both prototypes; `release-1-9.spec.js` no longer hard-codes two demo cards |
| Live suite, local release build | **126 passed, 2 failed.** Both failures are "Try it live opens the prototype in a new tab" (Chromium, mobile Chrome): `lending-atlas.apps.jayantgoswami.com` has no DNS record until the prototype is deployed with its custom domain. Cross-site header checks passed with Lending Atlas probed at its local server. **Re-run after the Lending Atlas deploy; expected to pass** |
| Lending Atlas (its own repository) | 61 unit, 88 e2e, golden set 25 / 25, Lighthouse 1 / 1 / 1 (0.94 performance on #dashboard): see its TESTING.md |
| Not verified here | ShellCheck, gitleaks, Semgrep and `npm audit` (CI runs them); Lighthouse for the new case study (CI runs it); production deploy |

### v1.9.0 (2026-12-10)

| Check | Result |
|---|---|
| Unit (Vitest) | **178 / 178 passed.** New: forged `js-error` reports without a same-origin `Origin` header log at info (SEC-012) |
| End-to-end (Playwright, 5 projects) | **309 passed, 0 failed.** New `release-1-9.spec.js`: preview title and hashed image, Work headline, Demos layout on desktop and phone, About order and volunteering, background layers, reduced motion |
| Live suite, local release build | **122 passed, 0 failed** |
| Lighthouse (6 pages) | **100 / 100 / 100 / 100** on every page; total blocking time 0 ms; LCP 0.2–0.35 s (local). Lighthouse CI ran with the `chrome-launcher` override (DEP-002) |
| HTML validation | Valid |
| `npm audit` | **0 vulnerabilities** (was 4 moderate, dev only) |
| Visual check | Home, Work, Demos and About in dark and light themes at 1440 px, and Demos at 390 px: no overlap or overflow; no console errors |
| Workflows | All three parse; no `@v` tags left; checkout blocks keep their options |
| Not verified here | ShellCheck (not installed locally; CI runs it), the gitleaks checksum step and Semgrep image pin (first run in CI), and how WhatsApp and LinkedIn refresh a cached preview |

### v1.8.1 (2026-12-10)

| Check | Result |
|---|---|
| Clean copy without `node_modules` | `build.sh` fails with "esbuild is missing", the same as CI run 48390122476 |
| Same copy after `npm ci` | Build OK (46,797 → 32,196 bytes minified); the lockfile includes esbuild's Linux binary |
| 1.8.0 in production (`e1ce513`) | Cloudflare build, smoke test, post-deploy live suite, CodeQL, unit, end-to-end, Lighthouse and HTML checks all green. Checked by hand: no hero label on Home or About, CSS served minified, error reporter in the live script, `/api/report` accepts a `js-error` report (204; one test report sent) |

### v1.8.0 (2026-12-10)

**Scope:** UX-005, OBS-001, PERF-003, TEST-003, UX-009 (label removed), UX-010 (background), SEC-011
(metadata and docs scrub), dead CSS removal. **Environment:** as v1.7.1, plus esbuild 0.28.2.

| Layer | Result |
|---|---|
| Unit (Vitest) | **177 / 177 passed.** New: 4 for `js.error` reports (site versus other origin, sanitising, personal-data redaction, feature name), and 22 metadata checks across every published image and PDF |
| End-to-end (Playwright, 5 projects) | **274 passed, 0 failed.** New `tests/e2e/release-1-8.spec.js`: with `main.js` blocked, phones show the menu links and the theme and filter buttons hide; with it loaded, nothing falls back; error reports (one per duplicate, none for cross-origin or extension errors, at most 3, trace ID attached, no query string); endpoint accepts a report; CSS and JS served minified; no hero label on Home or About |
| Live suite, local release build | **122 passed, 0 failed** (no console errors or CSP violations on any page in six browsers) |
| Lighthouse CI (6 pages, desktop) | **100 / 100 / 100 / 100 on every page**; reports written to `lighthouse-results/` (TEST-003) |
| HTML validation, build gate | Pass. The build prints the minification result: 46,797 → 32,196 bytes |
| Smoke against production (1.7.3, before this deploy) | **52 / 52 passed**, including SEC-009: static files send `Access-Control-Allow-Origin: https://jayantgoswami.com`, and pages send none |
| Visual check | Screenshots of Home (dark, light, phone), About and Work: the background fills the middle and text stays readable |
| Not verifiable locally | That Cloudflare installs esbuild during the build (OPS-004), and that `js.error` events appear in production logs. Check both after the deploy |

### v1.7.3 (2026-12-09)

**Scope:** CORS header removal (SEC-009), external scan triage (SEC-010), code scanning re-check.
**Environment:** as v1.7.1.

| Layer | Result |
|---|---|
| Unit (Vitest) | **151 / 151 passed**, including the new middleware test that removes the wildcard CORS header, and the `_headers` parity test that now also covers the pinned header |
| End-to-end (Playwright, 5 projects) | **241 passed, 0 failed** (2 new: pages and edge responses carry no `Access-Control-Allow-Origin`; the deployed `_headers` pins it to the site's origin) |
| Live suite, local release build | **122 passed, 0 failed** |
| Build gate | Pass. Negative test: deleting the `_headers` line fails the build with a clear message |
| HTML validation | Pass |
| Smoke against production **before** deploy (1.7.2) | The new page check **fails as intended** (`access-control-allow-origin: *` on `/`), proving it detects the issue; the static-file check reports `*` as a warning. 50 other checks passed |
| Not verifiable locally | Whether Cloudflare honours the static-file override: the local emulator adds `*` after `_headers`. The first production smoke run after the 1.7.3 deploy records it |

### v1.7.2 (2026-12-09)

**Scope:** live-suite console filters (TEST-007), the mobile Safari card-click test (TEST-008), touch
hover behaviour, LICENSE. **Environment:** as v1.7.1.

| Layer | Result |
|---|---|
| Unit (Vitest) | **150 / 150 passed**, including 15 new console-filter tests built from the real Chromium, Firefox and WebKit messages and from look-alike hosts. The 1.7.1 pattern fails the Chromium and Firefox cases, so these tests would have caught TEST-007 |
| End-to-end (Playwright, 5 projects) | **239 passed, 0 failed** |
| Card-click test, repeated | **20 / 20 passed** (10 × WebKit, 10 × mobile Safari) |
| Live suite: the failing 1.7.1 deployment (`8d1cf403.portfolio-jg.pages.dev`) | **122 passed, 0 failed** (45 failed in CI before the fix); the analytics noise was recognised and recorded 126 times |
| Live suite: release build (local) | **122 passed, 0 failed** |
| HTML validation, build gate | Pass |
| 1.7.1 smoke test in CI | Passed on its first real run: production build found, ready in 25 s, every check green |

### v1.7.1 (2026-12-09)

**Scope:** tab title and photo icons on every page, new background, unified card styles, code-scanning
fix in the live suite, smoke workflow (production build selection, readiness wait), Page Shield
tolerance, `version.json` `site` field.
**Environment:** macOS (darwin arm64), Node 22.23.5, Playwright 1.65.1 (Chromium, Firefox, WebKit, iPad
Mini, Pixel 7, iPhone 14), wrangler pages dev (HTTPS). Tested against OAuth Atlas 1.3.1.

| Layer | Result |
|---|---|
| Release gate (`build.sh`) | Passes for production and local URLs: 72 files; every icon and background reference rewritten to a hashed file; `version.json` carries `site` |
| Unit (Vitest) | **135 / 135 passed**; the error-page test now checks the shared tab title and the page heading |
| End-to-end (Playwright, 5 projects) | **239 passed, 0 failed**, including the new `identity.spec.js` (tab title and icon links on every page, each icon loads as a square image, `/favicon.ico` is a 3-size ICO). 186 skips are the intentional single-browser checks |
| HTML validation | Clean on every page |
| Live suite: release build (local server) | **122 passed, 0 failed** across 6 profiles + slow network: rendering, console and CSP errors, card alignment, light theme, header/footer consistency, axe, links and the OAuth Atlas probe |
| Visual | Home and Work checked at 1280 px (dark and light) and 390 px: the background stays at the edges, cards line up with the call to action on one baseline, the KPI panel is legible in both themes. Icons checked at 32 px (face recognisable) and 180 px |
| Smoke workflow | Production filter checked against real check runs: commit `020b320` selects its production build; `a7d547c` (preview only) selects nothing. Readiness loop passed 3/3 rounds against production deployment `98550fc8` |
| Code-scanning fix | The new URL matchers accept real analytics and Page Shield messages, including WebKit's `https: /host` form, and reject look-alike hosts (`cloudflareinsights.com.evil.com`, a host name inside a query string) |
| Lighthouse (desktop) | **100 in every category** on `/`, `/work`, `/about`, `/demos` and both prototype case studies; LCP 0.2–0.3 s, CLS 0, TBT 0 ms: the new background and card styles cost nothing measurable |

**Still to verify after deploy:** the post-deploy smoke test and live suite in `smoke.yml` (they exercise
the new production-build selection for real), and the tab icon in Safari on iOS and macOS on the
custom domain. Browsers cache favicons, so the old icon can stay in an existing tab until it is reloaded.

### v1.7.0 (2026-12-09)

**Scope:** OAuth Atlas case study, demo card and home card; live browser suite; preview testing; workflow
trigger fix; rollback plan and version history.
**Environment:** macOS (darwin arm64), Node 26.14.0, Playwright 1.65 (Chromium, Firefox, WebKit, iPad
Mini, Pixel 7, iPhone 14), wrangler pages dev (HTTPS), Lighthouse CI 0.16.1. Branch `release/v1.7.0-oauth-atlas`.

| Layer | Result |
|---|---|
| Release gate (`build.sh`) | Passes: 67 files; new outbound link on the allow-list; tag balance, SRI and links checked |
| Unit (Vitest) | **135 / 135 passed** (no edge code changed) |
| End-to-end (Playwright, 5 projects) | **224 passed, 0 failed**, including the 35 new prototype regression runs (7 tests × 5 projects). 186 skips are the existing intentional single-browser checks |
| HTML validation | Clean on every page, including the new case study |
| Lighthouse (desktop) | 100 in every category on `/`, `/work`, `/about`, `/demos`, `/case-studies/campaigncrafter` and `/case-studies/oauth-atlas`; CLS 0; LCP 0.2–0.3 s |
| Live suite: release build | **122 passed, 0 failed** (29 once-per-run checks skipped in other profiles) across 6 profiles + slow network, including the cross-site probe of OAuth Atlas and the new-tab `window.opener` check |
| Live suite: current production (1.6.1) | Every existing page passes in Chromium and WebKit; fails only on what 1.7.0 adds (the new case study, the prototype links), as expected before deploy |
| Visual | Home, Demos, Work and the case study checked at 1280 px and 390 px: two prototype cards side by side / stacked, equal heights, demo media the same width as the video |
| PR preview, first CI run ([run 48348831552](https://github.com/jayant4202/portfolio/actions/runs/48348831552)) | **Failed, fixed before merge.** Live suite: 89 failures, all the analytics beacon rejected on the `pages.dev` host (OPS-010, test fixed; then 122 passed, 0 failed, twice with retries off, against the same preview from macOS). Smoke: 46/50; the 4 canonical-host checks failed because the Preview environment's `SITE_URL` is wrong (OPS-011, owner action) |
| Post-deploy (production, merge commit `2a6500d`) | **CI on `portfolio-main`: green.** Smoke in CI ([run 48357488443](https://github.com/jayant4202/portfolio/actions/runs/48357488443)): 38/50 on the first attempt, because the deployment was still settling (404s for about a minute, TEST-006), so the live suite was skipped. **Re-run of the same deployment: smoke passed and the live suite passed 122, 0 failed, in CI.** From macOS minutes later against the same deployment: **smoke 50/50, live suite 122 passed, 0 failed**. Against jayantgoswami.com itself: **118 passed, 4 failed**, all on iPhone Safari, all Cloudflare Page Shield report requests cancelled by the browser (OPS-013, no visible effect) |

Defects found this cycle: OPS-009 (workflows listening to the old branch name, fixed), OPS-008 (Cloudflare's
bot-detection inline script blocked by the CSP on the custom domain; accepted, and tolerated only in that
exact form by the live suite). Test fixes during development: a card-click test clicked through the
stretched link overlay (now clicks by position); the live image check tried to scroll to an image hidden at
that screen size (now checks visible images only) and trusted Firefox's `complete` flag for lazy images
(now polls until loaded).

## Adding tests for new work

- **New page:** nothing to do. `pages.spec.js` discovers every page in `dist/`, and the live suite
  reads `public/sitemap.xml`, so both run their full page checks on it (add it to the sitemap).
- **New hosted prototype:** add it to `PROTOTYPES` in `tests/e2e/prototypes.spec.js` (every card,
  case-study and link check then runs for it); the live suite finds its links and probes it
  automatically. Add `<subdomain>=<workers.dev URL>` to `PROTOTYPE_PROBE_URLS` in the smoke and preview
  workflows, so Bot Fight Mode on the custom domain can't challenge the runner.
- **New interactive feature:** add a `test.describe` block to `tests/e2e/features.spec.js`.
- **New edge endpoint (for example, prototype trials):** add `tests/unit/<name>.test.js` with mocked
  `context` objects, following `report.test.js`, plus request-level checks in `security.spec.js`.
- **New security header:** add it to both header files (the build checks parity). The unit and
  e2e tests pick it up from `public/_headers` automatically.
