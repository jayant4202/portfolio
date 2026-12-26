# Changelog

All notable changes to jayantgoswami.com. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project uses [Semantic Versioning](https://semver.org/) adapted for a website:

- **MAJOR:** a redesign, a new platform, or anything that changes URLs visitors or search engines rely on.
- **MINOR:** new pages, sections, features, prototypes or security/observability capabilities.
- **PATCH:** content edits, fixes, copy changes, dependency or configuration tweaks.

Every release is tagged in git as `vX.Y.Z` on the commit that was deployed. To tag in GitHub Desktop:
**History → right-click the commit → Create Tag…**, then **Push origin**. Every release has a rollback
plan: the standing procedure is [docs/engineering/ROLLBACK.md](docs/engineering/ROLLBACK.md), and each version's plan is in
[docs/engineering/VERSION-HISTORY.md](docs/engineering/VERSION-HISTORY.md), the narrative release notes.

Add new entries under **Unreleased** as you work; rename the heading to a version and date when you
deploy.

## [Unreleased]

## [2.3.1] - 2026-12-26

Documentation release. The site itself is unchanged.

### Added
- `docs/README.md` and an index for each section, and `npm run check:docs`, also in CI (DOC-003).
- The prototype contract now sets one documentation layout for every project.

### Changed
- Documents moved to `docs/product/` and `docs/engineering/`; `SOURCES.md` is at the root. `docs/PROTOTYPES.md` stays where it was, because every project links to it.
- Links to OAuth Atlas's documents follow its new layout.
- The dated decision log runs newest first, like the other records.

## [2.3.0] - 2026-12-26

Ring Rosie goes live, the fifth hosted prototype.

### Added
- A Ring Rosie card at the top of Demos, with "Try it live" and a link to the source.
- A regression test for the card, a smoke check, and a daily probe of the prototype.

### Changed
- The privacy and licence pages mention Ring Rosie, including how its microphone works.
- One test covers every prototype that has a Demos card but no case study, instead of a copy for each.
- The prototype contract (`docs/PROTOTYPES.md`) requires a Dark, Light and System theme picker in every new prototype, with a launch check. SignalDesk 0.3.0 is the reference. Documentation only; the site doesn't change.

## [2.2.0] - 2026-12-26

SignalDesk goes live, the fourth hosted prototype.

### Added
- A SignalDesk card at the top of Demos, with "Try it live" and a link to the source.
- A regression test for the card, a smoke check, and a daily probe of the prototype.

### Changed
- The privacy and licence pages mention SignalDesk.
- One loop in `scripts/optimize-images.mjs` makes every prototype preview, instead of a copied block for each.
- The live "Try it live" test follows whichever prototype is first, so a new card no longer breaks it.

## [2.1.0] - 2026-12-24

Campaign Crafter goes live, the third hosted prototype.

### Added
- "Try it live" on the CampaignCrafter card on Demos and in its case study, with a link to the source.
- A regression test for the new links, a smoke check, and a daily probe of the prototype.

### Changed
- Demos and the case study separate the original proof of concept, which cut creation time by 65%, from the rebuilt version.
- The privacy and licence pages mention Campaign Crafter.

## [2.0.1] - 2026-12-24

Owner feedback on the redesign.

### Changed
- About: Education and Skills sit below the photo, and Volunteering below Experience, as in 1.12.1. Hobbies close the page.
- Demos: every "Try it live" is the filled button.

### Fixed
- After using "On this page" in a case study or assignment, Back returns to the page you came from (UX-034).
- The hosted prototypes no longer accept TLS 1.0 or 1.1 (SEC-016; a Cloudflare setting, changed by the owner).

### Removed
- Copy link, on every page.
- Experience and Interests & hobbies on Home; both are on About.
- The "Independent" label on Demos.

## [2.0.0] - 2026-12-24

A visual redesign. Every fact, figure, case study, URL, download and page title is unchanged.

### Changed
- **New design on every page (UX-017 to UX-032, A11Y-003 to A11Y-004):** one stylesheet written from scratch with one spacing scale, one
  type scale and shared components, sized in `rem` so it follows the browser's text size. The visual anchor is a drawn cricket
  ground (a night match in dark, a day match in light) in the Home and 404 heroes only.
- **Cards** show the company, title, one line and the strongest figure. The other figures are on each project's own page,
  and the tags moved there as "Topics". The Onboarding redesign and IFC cards now open Experience on About.
- **Home** shows each project once and adds Experience and Interests; About puts Experience, then hobbies, before Education and Skills.
- **Wording:** one-sentence intros; Lending Atlas is an "assistant" everywhere, not a "co-pilot"; "·" separators removed.
- **Phones:** GitHub and LinkedIn move from the header into the menu, so the name always fits.
- **Link previews** redrawn in the new design (`npm run og-image`).

### Added
- Contact button (LinkedIn) and Back to top on every page; reading progress on case studies and assignments; Copy link on
  case studies, assignments, demos and the video page, announced to screen readers.
- Work filters in the address (`/work?show=case-study`), so they survive reload, Back and sharing.
- Tablet (iPad Mini) test project, and `tests/e2e/redesign.spec.js`: every page at 10 sizes, plus the new controls.
- `docs/SOURCES.md`: origin and licence of every image, icon and font.

### Fixed
- The 18 problems from the redesign audit ([docs/engineering/ISSUES.md](docs/engineering/ISSUES.md) → Fixed in 2.0.0).
- Before release: sideways scrolling at 320 px in wide fonts (UX-033), and Firefox leaving a focused card half off screen (A11Y-005).

### Removed
- The animated background: `ai-network.svg`, `ai-network-static.svg` (58 KB), `scripts/make-background.mjs`,
  `npm run background` and the pointer glow.
- The unused prototype viewer (`data-demo-url`) in `main.js`; no page used it and the CSP blocks frames.

## [1.12.1] - 2026-12-24

### Fixed
- **Text unescaped twice in the preview-image script (SEC-015, reported as code-scanning alert 2):**
  `scripts/make-og-image.mjs`, added in 1.12.0, decoded HTML entities by hand and handled `&amp;`
  first, so a heading containing `&amp;lt;` became a real `<` (CodeQL `js/double-escaping`). The
  browser's own HTML parser now reads the heading. A tool the owner runs by hand on the site's own
  pages: visitors were never exposed, and the six preview images and pages are byte-identical.
- **Flaky test (TEST-010):** the card-arrow test visits every card in one test and once ran out of its
  30-second limit on CI's WebKit. It now has 90 seconds.

## [1.12.0] - 2026-12-21

### Changed
- **Licence: proprietary, all rights reserved (LIC-001).** The repository and site are no longer free to
  use or copy. One licence now covers code and content, matching Lending Atlas: view, link and quote
  short excerpts with attribution; any other use needs a paid written licence. Replaces the MIT (code)
  plus all-rights-reserved (content) split. `package.json` licence is `UNLICENSED`. Copies taken from
  earlier versions keep the MIT grant those versions gave for the code.
- **Home order (UX-016):** "See a prototype" now sits directly below the KPIs, above Featured case
  studies and Recent assignments.

### Added
- **`/licence` page**, linked from every page's footer and listed in the sitemap.
- **A link-preview image per case study** (roadmap): `npm run og-image` also renders
  `public/assets/img/og/<slug>.jpg` (1200×630, 44–54 KB each) titled with the page's heading, and
  points that page's `og:image` and `og:image:alt` at it. Six case studies.
- `tests/e2e/release-1-12.spec.js`: Home section order, licence page and footer links, and one
  distinct, loading preview image per case study.

### Fixed
- **Code-scanning alert 1 (SEC-014, CodeQL `js/bad-tag-filter`, rated high):** a test extracted the
  inline theme script with `/<script>([^<]+)</script>/`, which misses upper-case tags and attributes.
  Test-only and not exploitable (it never filtered untrusted HTML). The test now reads scripts from the
  browser's parsed page and also requires exactly one executable inline script, allowed by its hash.

## [1.11.0] - 2026-12-21

### Added
- **Video watch page (SEO-005):** `/videos/campaigncrafter-demo`, where the CampaignCrafter demo is the
  main content, so Google can index it ("Video isn't on a watch page" in Search Console). VideoObject
  structured data (name, description, thumbnail, upload date, duration, content URL), `og:video`
  tags, and a `<video:video>` entry in the sitemap. Linked from the Home card, the Demos card ("Open
  the video page") and the case study ("Watch the 2-minute demo").
- `tests/e2e/video.spec.js`: the watch page leads with one video, its structured data is complete and
  its URLs resolve, the sitemap carries the video entry, Home / Demos / case study link to it, and the
  video downloads nothing until played.
- OPERATIONS.md → **Search Console reports**: which "not indexed" reports are expected and why.

### Reviewed, no change needed
- Search Console "Page with redirect" (old `.html` URLs), "Duplicate without user-selected canonical"
  (old `?v=` PDFs), "Alternate page with proper canonical tag" (old `?v=` resume) and "Crawled -
  currently not indexed" (old `?v=` video): all are retired URLs that redirect or carry a canonical
  header to the clean URL. Verified live on 2026-12-21. Tracked as SEO-003 (monitoring).

## [1.10.3] - 2026-12-16

### Fixed
- **Card arrows open their page again (BUG-004).** On desktop, clicking the arrow at the bottom of a
  card ("Try the prototype →", "Watch the demo →", "Read the case study →") did nothing, while the rest
  of the card worked. The arrow's hover nudge is a CSS transform, which lifted it above the card's
  stretched title link and caught the click. The call to action is decorative (`aria-hidden`), so it now
  lets clicks through (`pointer-events: none`). Affected every linked card on Home and Work; phones were
  not affected (no hover).

### Added
- `tests/e2e/cards.spec.js`: on Home and Work, the arrow of every linked card sits on that card's link
  even while hovered, and clicking a Home prototype card's arrow opens Demos. Fails on 1.10.2.

## [1.10.2] - 2026-12-16

### Changed
- Docs only: PROTOTYPES.md records Lending Atlas 1.2.0 (full-text corpus of RBI directions, chats with
  follow-ups). Nothing visitor-facing changed. Recorded after the fact in 1.10.3.

## [1.10.1] - 2026-12-16

### Changed
- **Lending Atlas renamed and repositioned:** "an AI co-pilot for teams building lending and payments
  products" replaces "cited answers on Indian lending and payments rules" and the "RAG" wording on
  Home, Demos, Work and the case study. Tag `RAG` → `AI Co-pilot`. The separate RAG chatbot case
  study (a different project) is unchanged.
- **Case study rewritten:** impact is now framed as the outcomes the product is built for (hours →
  seconds to the governing rule, earlier compliance checks, auditable decisions, one source of truth),
  clearly labelled as targets, instead of test-suite numbers. The note about live AI generation being
  off was removed. Coverage no longer lists LOS / LMS / refunds topics (no longer cited by the prototype).
- **One free question per visitor per week** (was "one session") on Demos and Privacy, matching Lending
  Atlas 1.1.0. Privacy now points to the prototype's Privacy page (it no longer has an About tab).
- New `lending-atlas-preview.webp` (1280×720, 42 KB) from a screenshot of the redesigned prototype.

### Fixed
- Links to Lending Atlas docs in PROTOTYPES.md and VERSION-HISTORY.md follow its new
  `docs/product/` and `docs/engineering/` layout.

## [1.10.0] - 2026-12-15

### Added
- **Lending Atlas**, the second hosted prototype (link-out, `https://lending-atlas.apps.jayantgoswami.com/`):
  a maker–checker RAG assistant with cited answers on Indian lending and payments rules.
  - Demos card `#la-h` (first, above OAuth Atlas) with a preview screenshot, Problem / Solution / Impact.
  - Home → See a prototype card (first of three).
  - Work → case-study card; filter counts 13 / 7 / 6.
  - New case study `/case-studies/lending-atlas`; added to the sitemap and Lighthouse URLs.
- `lending-atlas-preview.webp` (1280×720, 45 KB) from `assets-src/lending-atlas-source.png` via `npm run images`
  (a screenshot of the prototype itself, so no third-party licence applies).
- Smoke checks: `/case-studies/lending-atlas` headers, the demos link and the home card.
- `docs/PROTOTYPES.md` register row and "where to read more" table for Lending Atlas.

### Changed
- `tests/e2e/prototypes.spec.js` is now data-driven (`PROTOTYPES` list): every card, case-study,
  sitemap and safe-link check runs for each prototype. Adding the next one is a one-line change.
- Home "See a prototype" uses the standard auto-fill grid instead of the two-column pair (three cards).
- Live suite: the cross-site probe takes `PROTOTYPE_PROBE_URLS` (`<subdomain>=<url>,…`) so each prototype
  can be probed on its `workers.dev` address; `PROTOTYPE_PROBE_URL` still works for a single prototype.
  The smoke and preview workflows pass both prototypes (`vars.LENDING_ATLAS_PROBE_URL` overrides).
- `build.sh` allow-list: `https://github.com/jayant4202/lending-atlas`.
- Privacy page: a Prototypes section (prototypes run on their own addresses; Lending Atlas sets one cookie on its own host for the weekly pass).


## [1.9.0] - 2026-12-10

### Changed
- **Link preview (UX-011):** new image rendered from HTML (`scripts/make-og-image.mjs`, `npm run og-image`)
  with the current headline and background; home `og:title` is now "Jayant Goswami — Product Manager".
- **Background (UX-013):** three layers: drifting colour glows (`body::after`), an animated network
  (travelling signals, firing nodes, turning hubs, flowing streams), and a pointer glow on desktop
  (`.bg-spot`, `main.js`). Still image with reduced motion; hidden in print.
- **Demos (UX-012):** full-width cards; media and links on the left, Problem / Solution / Impact on the right.
- **Work (UX-014):** removed "Each card opens the full write-up." from the introduction.

### Added
- **About (UX-015):** Growth Jockey (Aug–Dec 2023) and WakeInvestor (May–Dec 2021) in Experience; new
  Volunteering & extracurriculars section (NSS BITS Pilani, Oct 2022).
- `docs/ERRORS.md`: every visitor-facing status, browser fallback, build error, CI check and log event.
- Charts: tests per release (README, TESTING), issues fixed per release (ROADMAP).
- `tests/e2e/release-1-9.spec.js` (35 runs across 5 projects) and one unit test for SEC-012.

### Security
- **SEC-012:** `/api/report` counts a `js-error` report as the site's own only with a same-origin `Origin` header.
- **SEC-013:** CI actions pinned to commit SHAs, Semgrep image pinned by digest, gitleaks verified by
  SHA-256, `persist-credentials: false` on every checkout, the preview URL passed as an environment variable.
- **DEP-002:** npm override gives `@lhci/cli` the patched `chrome-launcher` 1.2.3; `npm audit` 0 vulnerabilities.
- **DEP-003:** applied Dependabot PR 6 (axe 4.14.1, Playwright 1.65.2, html-validate 11.27.0, sharp 0.35.6,
  Vitest 5.1.2) plus Wrangler 4.172.1; dev tools pinned exactly.

### Docs
- **DOC-001:** removed duplicated setup, rollback and testing text; ARCHITECTURE's decisions condensed
  into a map of D-records; ROADMAP restructured into now / next / later, risks and shipped.
- **DOC-002:** DNS record values and test-infrastructure details replaced with required control states.
- Decisions D14–D16; rule 17 (optimise with every release) added to the working rules.


## [1.8.1] - 2026-12-10

### Fixed
- **CI "Build gate" job failed on the 1.8.0 push (TEST-009, [run 48390122476](https://github.com/jayant4202/portfolio/actions/runs/48390122476)).**
  The job ran `build.sh` without installing dependencies, and since 1.8.0 the build needs esbuild to
  minify CSS and JS. It now installs with `npm ci` first. The site was not affected: Cloudflare
  installs dependencies, so 1.8.0 deployed and passed its smoke and live-browser checks.

## [1.8.0] - 2026-12-10

### Changed
- **Home and About:** removed the "Product Manager · AI-native" label (UX-009). The home headline
  moved up into its place; the About profile card shows the name only.
- **Background (UX-010):** one neural network now spans the whole page, so the middle is no longer
  empty. It has jittered nodes, nearest-neighbour links, three slow data streams and signal pulses.
  The centre is dimmed rather than cleared, with a soft glow behind the headline. Reduced-motion users
  get the static version.

### Added
- **Browser error reports (OBS-001):** errors in the site's own scripts are sent to `/api/report` and
  logged as `js.error`, with the page's trace ID. At most 3 per page view; no query strings, stack
  traces or cookies.
- **Menu fallback (UX-005):** if `main.js` fails to load, phone visitors still get the menu links.
- Unit tests that keep published images and PDFs free of identifying metadata.

### Performance
- **CSS and JavaScript are minified at build time (PERF-003)** with esbuild: 46.8 KB → 32.2 KB in
  total. Eleven unused CSS rule groups removed. Lighthouse: 100 in every category on all six audited
  pages.

### Security and privacy
- **Repository scan (SEC-011):** no secrets found. Removed photo metadata losslessly and blanked
  identifying PDF metadata. Reworded docs that stated the current DNS setup.

### Fixed
- **Lighthouse reports are uploaded again (TEST-003):** they were written to a hidden folder, which
  GitHub's upload step skips.

### Owner action
- **Cloudflare Pages must install dependencies:** make sure `SKIP_DEPENDENCY_INSTALL` is not set
  (OPS-004). The build now needs esbuild.

## [1.7.3] - 2026-12-09

Security hardening from an external scan of the live site (urlscan.io). The scan found nothing
malicious.

### Security
- **No more `Access-Control-Allow-Origin: *` (SEC-009).** Cloudflare Pages adds it to every response,
  which lets any website's scripts read the site's responses. The edge middleware now removes it from
  every page and edge response. For static files, `_headers` pins it to the site's own origin. Unit,
  end-to-end, smoke and build-gate checks keep it that way.
- Triaged the scan's other findings (SEC-010, accepted): console errors caused by the scanner's own
  signed requests, Permissions-Policy warnings from its browser build, the "new domain" reputation
  flag, and the `Server-Timing` trace header. DNS and preload items stay with SEC-006 and SEC-007.
- Re-checked code scanning alert #1 (SEC-008): no matching code remains and CodeQL passes.

### Docs
- SECURITY.md: the HSTS row now shows `preload`, matching the live header, and says plainly that the
  domain hasn't been submitted to the browsers' preload list. New "External scans" section.

## [1.7.2] - 2026-12-09

Fixes the two CI failures on the 1.7.1 push, and adds a license. The site itself was fine: 1.7.1 is
live and its smoke test passed.

### Fixed
- **Live browser suite failed 45 tests after the 1.7.1 deploy (TEST-007, [run 48366660023](https://github.com/jayant4202/portfolio/actions/runs/48366660023)).**
  The stricter URL matching added for code scanning (SEC-008) expected a space or `/` after
  `…/cdn-cgi/rum`, but Chromium follows it with a quote and Firefox with a full stop, so the known
  analytics noise on `pages.dev` was no longer recognised. The match now ends at any character that
  can't continue a path. The filters moved to `tests/live/console-filters.js` with 15 unit tests built
  from the exact messages each browser prints, including look-alike hosts that must never be hidden.
- **Mobile Safari card-click test failed on CI (TEST-008, [run 48366659949](https://github.com/jayant4202/portfolio/actions/runs/48366659949)).**
  With smooth scrolling, slow CI WebKit read the card's position mid-scroll and the click missed. The
  test now waits until the card has stopped moving and waits for the navigation it starts.

### Changed
- Cards lift on hover only on devices with a mouse (`hover: hover` and `pointer: fine`); on touch
  screens a sticky hover after a tap no longer moves the card under the finger.

### Added
- **[LICENSE](LICENSE):** MIT for the code; all rights reserved for the content (text, resume,
  documents, photos, video, personal details). `package.json` points to it; README has a License section.
- [docs/product/DECISIONS.md](docs/product/DECISIONS.md) D11 (licensing).

## [1.7.1] - 2026-12-09

Brand polish across every page, the first code-scanning alert fixed, and the post-deploy tests made
reliable. Release notes and rollback: [docs/VERSION-HISTORY.md](docs/engineering/VERSION-HISTORY.md#171--one-identity-in-every-tab-a-calmer-background-and-one-card-system).

### Changed
- **Browser tabs (UX-006):** every page's title is now "Jayant Goswami - Product Manager", and the tab icon
  is the profile photo instead of "JG": `favicon-32.png`, `favicon-192.png`, `apple-touch-icon.png` and
  `/favicon.ico` (16/32/48 px), generated by `scripts/make-icons.mjs` (part of `npm run images`).
  `application-name` and `apple-mobile-web-app-title` say "Jayant Goswami". Page-specific `og:title`
  and descriptions are unchanged (SEO-004 accepted). The edge error page uses the same title and icon.
- **Background (UX-007):** a sparse neural-network graph on the page edges with slow signal pulses,
  a faint dot grid and soft colour glows (`ai-network.svg`, `scripts/make-background.mjs`); a still
  version for reduced motion. Replaces `ai-flow.svg`, whose labels showed through behind content.
- **Cards (UX-008):** one card system on every page: type and organisation, title, summary, a KPI strip,
  tags, and the call to action pinned to the bottom behind a hairline; accent line on top; equal
  heights in every grid. Cards, panels, stats and Problem/Solution/Impact tiles share one surface.
- `/version.json` also reports `site`, the `SITE_URL` the build was made for.
- Decision log moved from ROADMAP.md to the new [docs/product/DECISIONS.md](docs/product/DECISIONS.md) (numbered records
  D1–D10, same format as the prototype repositories).
- [docs/PROTOTYPES.md](docs/PROTOTYPES.md) §6: hosted prototypes register, linking to OAuth Atlas's own
  architecture, verification, testing and rollback documents.

### Fixed
- **Code scanning alert #1 (SEC-008):** the live suite matched analytics errors by URL substring; it now
  parses URLs and matches scheme, exact host and path.
- **Scheduled smoke test tested a preview build (TEST-005):** the workflow now picks the production
  build of the commit and checks `version.json`'s `site` before testing.
- **Smoke test started before pages were live (TEST-006):** it now waits until pages and functions
  answer correctly three rounds in a row (up to 3 minutes).
- **Page Shield report errors on iOS Safari (OPS-013):** tolerated by the live suite on the custom
  domain only, matched by exact host, and recorded.

### Added
- `tests/e2e/identity.spec.js`: tab title, icon links, icon images and `/favicon.ico` on every page.
- Unit test: the edge error page's title.

### Removed
- `assets/img/favicon.svg` ("JG"), `assets/img/ai-flow.svg` and `ai-flow-static.svg`.

## [1.7.0] - 2026-12-09

OAuth Atlas, the first hosted prototype, goes live on the site, and every deploy is now tested in real
browsers. Release notes and rollback plan: [docs/VERSION-HISTORY.md](docs/engineering/VERSION-HISTORY.md#170--oauth-atlas-goes-live-and-every-deploy-is-tested-in-real-browsers).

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
- **[docs/engineering/ROLLBACK.md](docs/engineering/ROLLBACK.md)** and **[docs/engineering/VERSION-HISTORY.md](docs/engineering/VERSION-HISTORY.md)**.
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
  Cloudflare's edge functions (POST / → 405, /security.txt → 301, both report-endpoint checks, the
  home page canonical) failed about 5 seconds after the deployment first served the commit; the
  same checks passed minutes later and the site itself was never affected. The workflow now waits
  until the deployment's functions answer correctly three times in a row before testing.
- `scripts/smoke.sh` retries a failed check once after 5 seconds (a pass on retry is a warning), and
  status checks now report the codes received instead of only the check name. Content checks use the
  same timeouts and network retries as the rest.

## [1.6.0] - 2026-12-07

Experience, resilience and error handling, with a public issues register. Every change is tracked in
[docs/engineering/ISSUES.md](docs/engineering/ISSUES.md) by ID.

### Added
- **Issues register** ([docs/engineering/ISSUES.md](docs/engineering/ISSUES.md)): every known bug, performance,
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
- **GitHub smoke test failed every run since 2026-11-30.** The domain's bot protection challenged
  GitHub's runners. The workflow now reads
  the Cloudflare Pages check run for the commit, derives that deployment's own address
  (the same build at its own deployment address), confirms it serves the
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
- DNS and account hardening items for the owner, tracked privately as SEC-007 (general guidance in
  docs/OPERATIONS.md). _Wording changed in 1.8.0 so the public log no longer states the current DNS setup._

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
