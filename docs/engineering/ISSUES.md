# Issues register

Every known bug, performance, accessibility, SEO, security and operations issue on jayantgoswami.com:
its severity, status, fix, and the release it's targeted for or fixed in. Update it **in the same
commit** as the fix, and mirror fixes in [CHANGELOG.md](../../CHANGELOG.md).

_Last updated: 2026-12-26 · Current release: 2.3.1_

## How to read it

| Severity | Meaning |
|---|---|
| **Critical** | Site down or unusable for many visitors, or data exposed. Fix immediately, hotfix release |
| **High** | A core journey broken for a group of visitors, or an exploitable weakness. Next release |
| **Medium** | Degraded experience or defence-in-depth gap with a workaround. Planned release |
| **Low** | Minor, cosmetic, or unlikely. Batched |
| **Info** | Known behaviour, documented; no action planned |

**Status:** `Open` · `In progress` · `Fixed` (with the release) · `Owner action` (needs a dashboard or
account change by the site owner) · `Accepted` (risk understood and accepted, with the reason) ·
`Monitoring` (fixed, waiting for an outside system such as Google to catch up).

**IDs** are permanent and never reused: `BUG` defect · `PERF` speed · `UX` experience · `A11Y`
accessibility · `SEO` search · `SEC` security · `OPS` operations and monitoring · `TEST` test suite · `DEP` third-party dependencies · `DOC` documentation.

**Security disclosure.** This repository is public. Open security weaknesses in account or DNS
configuration are listed **without details** until they're fixed. Report a vulnerability privately as
described in [SECURITY.md](../../SECURITY.md).

## Open and planned

| ID | Issue | Severity | Status | Fix / plan | Target |
|---|---|---|---|---|---|
| SEC-007 | Account and DNS hardening items (details withheld until closed; items from Cloudflare's Security Insights report of 2026-12-21 added) | High | Owner action | Steps given to the owner privately; general guidance in [OPERATIONS.md](OPERATIONS.md) → Cloudflare configuration | Before 3.0 |
| LIC-002 | The GitHub and LinkedIn icons in the header have not been compared with the files in each company's brand download. Colour (black or white) and use (a link to the owner's profile) follow both guidelines ([SOURCES.md](../../SOURCES.md)) | Low | Accepted | Owner decision, 2026-12-24: keep the icons the site has used since 1.4.0 | — |
| TEST-011 | Playwright's WebKit occasionally never reports a page as loaded after a link click, so a random `mobile-safari` navigation test fails (menu link, Home card). The page itself answers 200, and 24 of 24 taps worked on the live site. In isolation the menu test passes 50 of 50 | Low | Monitoring | CI retries a failed test once. Recheck when Playwright is next updated | Next dev-tool update |
| OPS-003 | Cloudflare Bot Fight Mode applies to the whole domain and may challenge prototypes' own API calls, which a script can't solve. OAuth Atlas is now live (1.7.0): GitHub's runners already get a 403 on its custom domain, so some visitors on VPNs or cloud browsers may too | Medium | Owner action | Test OAuth Atlas from a VPN or cloud browser; if challenged, turn Bot Fight Mode off and rely on rate limits (and Turnstile) ([PROTOTYPES.md](../PROTOTYPES.md) §4) | Now |
| OPS-011 | Cloudflare Pages' **Preview** environment builds with `SITE_URL=https://jayantgoswami.pages.dev`, a host that doesn't exist, so preview canonical links, sitemap, security.txt and PDF `Link` headers point there. Production is correct. Found by the preview smoke test (4 checks) | Low | Owner action | Pages project → Settings → Variables and secrets → **Preview** → `SITE_URL` = `https://jayantgoswami.com`, then rebuild the preview | Now |
| OPS-008 | On the custom domain, Cloudflare injects a per-request bot-detection inline script (Bot Fight Mode JavaScript detections); the strict CSP blocks it and browsers log a CSP error. No visible effect | Low | Accepted | Can't be allowed by hash (content changes per request); `unsafe-inline` would weaken the CSP. The live suite tolerates exactly this and records it. Goes away if Bot Fight Mode is turned off (OPS-003) | — |
| OPS-005 | Cloudflare's cache still holds copies of retired URLs (old `?v=` file URLs; the authoring template) | Low | Owner action | Mitigated: the template now always answers 404 (SEC-003), and the others carry a canonical header. To clear them: Caching → Purge Everything | Any time |
| OPS-006 | The pre-commit hook (gitleaks secret scan + build gate) isn't enabled on the owner's Mac | Low | Owner action | `git config core.hooksPath .githooks` (needs the Xcode command line tools) | Any time |
| SEC-006 | HSTS preload: the header has `preload`, but the domain isn't on browsers' built-in list | Low | Owner action | Submit at hstspreload.org once every current and future subdomain is HTTPS-only. Takes months to undo | Owner's call |
| SEO-003 | Old `.html` and `?v=` URLs still appear in Search Console under "Page with redirect", "Duplicate without user-selected canonical", "Alternate page with proper canonical tag" and "Crawled - currently not indexed" (exports of 2026-12-18: 12 + 10 + 2 + 2 URLs) | Low | Monitoring | Expected: fixed in 1.4.2 and 1.5.0, and re-verified live on 2026-12-21 (each redirects or has a canonical header; nothing links them). The resume's move to "Alternate page with proper canonical tag" shows the fix working. No action; see OPERATIONS.md → Search Console reports | — |
| SEC-010 | Findings from an external scan of jayantgoswami.com (urlscan.io, 2026-12-09) that need no code change. **(a)** Console CORS errors for Cloudflare's analytics script, citing a `signature-input` request header: the scanner signs its own requests (HTTP message signatures for bots), and Cloudflare's analytics host rejects that header. Real browsers don't send it; the live suite in six browsers shows no such error on the custom domain. **(b)** "Unrecognized feature: 'usb' / 'xr-spatial-tracking'" Permissions-Policy warnings: that browser build lacks those features; browsers that have them need them switched off. **(c)** "New / newly seen domain" risk category: reputation by domain age; the verdict was not malicious. **(d)** `Server-Timing` shows edge duration and the trace ID: intended for support, and without `Timing-Allow-Origin` other sites can't read it. Related scan findings are tracked as SEC-004 (analytics script host), SEC-006 (preload list) and SEC-007 (DNS hardening) | Info | Accepted | Re-scan after each release that changes headers; record new findings here | — |
| SEC-004 | Lighthouse notes that the CSP allows one script host (Cloudflare Web Analytics) instead of using hashes only | Info | Accepted | One exact host that serves only Cloudflare's own beacon. The alternative is removing analytics | — |
| SEC-005 | Bot Fight Mode injects an inline script that the CSP blocks, producing a CSP report on page views | Info | Accepted | Harmless; reports are classified `cloudflare-bot-detection` and logged at info level | — |
| SEO-004 | Every page now has the same `<title>` ("Jayant Goswami - Product Manager", owner decision, UX-006), so search results may show one title for several pages | Info | Accepted | Page-specific `og:title` and descriptions kept; Google often builds titles from headings. Revisit if Search Console shows clicks dropping on case-study pages ([DECISIONS.md](../product/DECISIONS.md) D7) | — |

## Fixed in 2.3.1 (2026-12-26)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| DOC-003 | The six repositories kept the same documents in different places, and only one checked its links | Low | One layout and one checker, in CI |

## Fixed in 2.0.1 (2026-12-24)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| UX-034 | After clicking a section under "On this page", Back stayed on the same case study instead of returning to the list | Medium | Links within a page replace the current history entry |
| SEC-016 | The hosted prototypes still accepted TLS 1.0 and 1.1. Current browsers never use them | Low | Minimum TLS 1.2 set in Cloudflare by the owner; all three hosts checked on 2026-12-24 |

## Fixed in 2.0.0 (2026-12-24)

From the redesign audit: every page type at 10 sizes, in both themes.

| ID | Issue | Severity | Fix |
|---|---|---|---|
| UX-017 | Home and Work were 7.4 and 7.8 phone screens long | High | Cards carry one line and one figure: 6.0 and 5.2 screens |
| UX-018 | Home repeated a project, several figures, 30 tags and nine resume or LinkedIn links | High | Each project and figure once; tags on each project's page |
| UX-019 | Lending Atlas was a "co-pilot" in most places and an "assistant" in its own closing section | High | "Assistant" everywhere, link previews included |
| A11Y-003 | Tap targets under 44 px in the header, filters, section links and footer | High | All 44 px or more; tested on every page at 10 sizes |
| UX-020 | A moving picture and colour glows ran behind all text | High | Flat, still background; the drawing is only in the hero |
| UX-021 | The name was missing from the header at 320 px | Medium | Profile links move into the phone menu |
| UX-022 | Lines of 89 to 103 characters in long text | Medium | A 42 rem column, under 85 characters |
| A11Y-004 | On phones, Tab skipped the open menu | Medium | Focus moves into the menu; Escape returns it to the button |
| UX-023 | Work filters were lost on reload, Back and sharing | Medium | Kept in the address |
| UX-024 | Text ignored a larger text size set in the browser | Medium | Sizes in `rem` |
| UX-025 | Hobbies came last, after five phone screens of About | Medium | Second section on About, and on Home |
| UX-026 | Gradient headline, all-caps labels, coloured borders, "·" separators, nested boxes | Medium | Removed |
| UX-027 | A lone card on the last row at some widths | Low | The first card widens when the count needs it |
| UX-028 | Hero buttons below the screen on a sideways phone | Low | Smaller headline on short screens |
| UX-029 | Three filled buttons competed on Demos | Low | One per page, tested |
| UX-030 | Case-study results split into a badge and a loose line | Low | Figure above its label |
| UX-031 | Without JavaScript, a three-row header stayed stuck on phones | Low | It scrolls away |
| UX-032 | The theme icon was tiny and differed by system | Low | Drawn icons |
| UX-033 | Found by CI on the release branch: at 320 px, a case-study page scrolled sideways by 22 px where the device's font is wide. A grid column could not shrink below its longest word | Medium | Every text column can shrink, and long words wrap. The layout test now also runs in a wide font |
| A11Y-005 | Found by CI on the release branch: Firefox leaves a keyboard-focused link where it is when part of it is already on screen, so a card could stay half hidden | Medium | The page scrolls the focused item fully into view |

## Fixed in 1.12.1 (2026-12-24)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| SEC-015 | GitHub code-scanning alert 2, identified as CodeQL `js/double-escaping`: the preview-image script decoded `&amp;` before `&lt;`, so text could be unescaped twice. A tool run by hand on the site's own pages; never shipped to visitors | Low | The browser's HTML parser reads the heading |
| TEST-010 | The card-arrow test timed out once on CI's WebKit (1.12.0; passed on retry): one test visits every card within 30 seconds | Low | Limit raised to 90 seconds for that test |

## Fixed in 1.12.0 (2026-12-21)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| SEC-014 | GitHub code-scanning alert 1 (CodeQL `js/bad-tag-filter`, rated high): a test pulled the inline theme script out of the HTML with a regex that misses upper-case tags and attributes. Test code only; it never filtered untrusted input | Low | The test reads scripts from the parsed page and requires exactly one executable inline script, allowed by its CSP hash |
| LIC-001 | The licence offered the code under MIT, so anyone could copy and reuse it | Medium | Proprietary licence for code and content, matching Lending Atlas; `/licence` page linked from every footer |
| UX-016 | Prototypes came after case studies and assignments on Home | Low | "See a prototype" sits directly below the KPIs |
| SEO-006 | Every case study shared the generic site preview image | Low | One preview image per case study, titled with its heading |

## Fixed in 1.11.0 (2026-12-21)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| SEO-005 | Search Console: "Video isn't on a watch page". The demo video was only on `/demos`, where it isn't the main content, so Google didn't index it | Low | Watch page `/videos/campaigncrafter-demo` with VideoObject data and a video sitemap entry; `video.spec.js` |

## Fixed in 1.10.3 (2026-12-16)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| BUG-004 | On desktop, clicking the arrow at the bottom of a linked card (Home prototypes, Home and Work case studies) did nothing; the rest of the card worked. The arrow's hover transform painted it above the card's stretched title link | Medium | The decorative call to action ignores the pointer (`pointer-events: none`); `cards.spec.js` clicks every card's arrow on Home and Work in all browsers |

## Fixed in 1.9.0 (2026-12-10)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| UX-011 | Sharing the site still showed the old link preview: the preview image carried the removed "Product Manager · AI-native" line, and the home page's preview title still said "AI-native Product Leader" | Medium | New preview image rendered from HTML by `scripts/make-og-image.mjs` (same background, colours and wording as the site), and a shorter preview title. The build gives the image a content-hashed URL, so apps fetch the new picture the next time they read the page. Apps that cache previews per link (WhatsApp, LinkedIn) can take days to refresh on their own |
| UX-012 | Demos cards left the right half of the card empty and put the links below Problem / Solution / Impact | Low | Cards now use the full width: media with its links on the left, Problem / Solution / Impact stacked on the right. On phones: media, links, then the three tiles |
| UX-013 | The background felt static | Low | Three layers: drifting colour glows, an animated neural network (travelling signals, firing nodes, turning hubs, flowing data streams), and a soft glow that follows the pointer on desktop. Reduced motion keeps a still image |
| UX-014 | The Work page introduction ended with "Each card opens the full write-up." | Low | Removed |
| UX-015 | About was missing two roles and extracurricular work | Low | Added Growth Jockey and WakeInvestor to Experience, and a Volunteering & extracurriculars section (NSS BITS Pilani) |
| SEC-012 | A forged JavaScript-error report could claim to come from the site's pages and raise a warning in the logs | Low | Reports count as the site's own only when the browser's `Origin` header matches the site; others are logged at info |
| SEC-013 | CI supply chain: actions referenced by movable tags, the gitleaks binary run without a checksum check, the Semgrep image unpinned, the job token left in `.git/config`, and one workflow value expanded directly into a shell command | Medium | Actions pinned to commit SHAs (Dependabot keeps them current), gitleaks verified against its published SHA-256, Semgrep pinned by digest, `persist-credentials: false` on every checkout, the value passed as an environment variable |
| DEP-002 | `glob` (moderate, GHSA-c6wh-w8c3-cv3g) inside Lighthouse CI's dependencies | Low | An npm override gives Lighthouse CI the same patched `chrome-launcher` Lighthouse already uses. `npm audit`: 0 vulnerabilities |
| DEP-003 | Open Dependabot update (PR 6): patch releases of axe, Playwright, html-validate, sharp and Vitest | Low | Applied, plus Wrangler; dev-tool versions now pinned exactly |
| DOC-001 | Documentation overlapped (setup steps in two places, rollback and testing summaries repeated) and had no guide to error messages | Low | Duplicates replaced with links; new [ERRORS.md](ERRORS.md) explains every visitor-facing status, browser fallback, build error, CI check and log event; charts added for tests per release and issues fixed per release |
| DOC-002 | Public docs listed DNS record values and explained how CI tests avoid the domain's bot protection | Medium | Replaced with the required state of each control; values stay in the dashboard |

## Fixed in 1.8.1 (2026-12-10)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| TEST-009 | CI's "Build gate" job failed on the 1.8.0 push ([run 48390122476](https://github.com/jayant4202/portfolio/actions/runs/48390122476)): it ran `build.sh` straight after checkout, without installing dependencies, and the build now needs esbuild (PERF-003). The build stopped with its own "esbuild is missing" message. Caused by 1.8.0: the other CI jobs and Cloudflare install dependencies first, so they passed. Production was unaffected | Medium (CI) | The job now runs `npm ci` first. Reproduced on a clean copy: the build fails without the install and passes after `npm ci` |

## Fixed in 1.8.0 (2026-12-10)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| OPS-004 | Cloudflare Pages' `SKIP_DEPENDENCY_INSTALL` had to be removed, because the build now needs esbuild | Low | Owner removed it on 2026-12-10; 1.8.0 built and deployed |
| UX-005 | If `main.js` failed to load while JavaScript was on, the phone menu button did nothing | Low | The inline head script checks at the page's `load` event, after `main.js` has either run or failed. If the menu wasn't set up, the page shows the menu links as it does without JavaScript, and hides the theme and filter buttons, which need the script. Nothing changes and nothing shifts when the script works |
| OBS-001 | JavaScript errors in visitors' browsers were only logged to their console | Low | `main.js` reports errors in the site's own scripts, and features that switch themselves off, to `/api/report`. At most 3 per page view, duplicates dropped. Sends the message, script path, line and the page's trace ID; no query strings, stack traces or cookies. Logged as `js.error` (docs/OBSERVABILITY.md) |
| PERF-003 | CSS and JavaScript weren't minified | Low | `build.sh` minifies them with esbuild before hashing, so integrity hashes cover the minified files: CSS 34 KB → 25 KB, main script 12 KB → 7 KB. Eleven unused CSS rule groups removed |
| TEST-003 | Lighthouse CI's artifact upload found no files | Low | Cause: the reports were in `.lighthouseci`, and GitHub's upload step skips hidden folders. Reports now go to `lighthouse-results/` (git-ignored), and the upload fails if it's empty |
| UX-009 | Owner request: remove the "Product Manager · AI-native" label above the home headline and under the About photo | Low | Removed. The home headline moved up into its place; the About profile card shows the name only |
| UX-010 | The background was empty in the middle of every page, with the network only at the left and right edges | Low | A new network spans the whole page: nodes on a jittered grid, nearest-neighbour links, and three slow data streams. The centre is dimmed to 42%, not cleared, plus a soft glow behind the headline. One drawing for every screen shape |
| SEC-011 | Owner request: remove sensitive data from repository files | Low | Scanned every tracked file for secrets, keys, IP addresses, emails, phone numbers, account IDs and DNS or certificate details: no secrets found. Removed photo metadata (EXIF and IPTC; no location) without re-encoding the image, and blanked identifying PDF metadata (Canva design IDs, an OS build number) without changing the PDF layout. Reworded two docs that stated the current DNS setup. New unit tests keep published images and PDFs metadata-clean. Not changed: the resume's contact details (owner decision, 2026-11-26) and git history |

## Fixed in 1.7.3 (2026-12-09)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| SEC-009 | Every response carried `Access-Control-Allow-Origin: *`, which Cloudflare Pages adds by default (found by an external urlscan.io scan). Any website's scripts could read the site's responses. No cookies or private data exist, so nothing sensitive was exposed, but nothing needs cross-origin reads either | Low | The middleware removes it from every page and edge response. For static files, `_headers` pins it to the site's own origin (Cloudflare documents overriding its defaults, not removing them). The local emulator ignores that override; production honours it (verified after the 1.7.3 deploy: static files send `https://jayantgoswami.com`, pages send no header). Unit, end-to-end, smoke and build-gate checks |
| SEC-008 (follow-up) | Code scanning alert #1 was re-checked for 1.7.3. The alert page needs a GitHub sign-in, so it was checked through the code: no URL check by substring and no unescaped host pattern remains, the workflows use least-privilege permissions with no untrusted code checkout, and CodeQL passed on 1.7.2. The owner confirms the alert shows *Fixed* | — | No code change |

## Fixed in 1.7.2 (2026-12-09)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| TEST-007 | After the 1.7.1 deploy the live suite failed 45 tests on the `pages.dev` deployment ([run 48366660023](https://github.com/jayant4202/portfolio/actions/runs/48366660023)). The SEC-008 change required a space or `/` after `…/cdn-cgi/rum`, but Chromium prints a quote and Firefox a full stop there, so known analytics noise (OPS-010) wasn't recognised. Caused by 1.7.1; local runs can't catch it because Cloudflare injects analytics only on its own hosts. Visitors weren't affected; the smoke test passed | Medium (test) | The match ends at any character that can't continue a path. Filters moved to `tests/live/console-filters.js` with unit tests built from each browser's exact messages and from look-alike hosts |
| TEST-008 | The mobile Safari "home page card is fully clickable" test failed on CI, twice in a row ([run 48366659949](https://github.com/jayant4202/portfolio/actions/runs/48366659949)); it passes locally. Smooth scrolling plus slow CI WebKit: the card's position was read mid-scroll and the click missed | Low (test) | The test waits for the card to stop moving, then for the navigation. Cards also lift on hover only with a mouse, so nothing moves under a finger |

## Fixed in 1.7.1 (2026-12-09)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| SEC-008 | GitHub code scanning alert #1: the live suite recognised Cloudflare analytics errors by checking whether the message text **contained** `cloudflareinsights.com/cdn-cgi/rum` ("incomplete URL substring sanitization"). Test code only, never shipped to visitors, but a substring match would also accept look-alike hosts | Medium | URLs are parsed and must match scheme, exact host and path; text matches use an anchored pattern with escaped dots. The new Page Shield filter (OPS-013) is written the same way |
| TEST-005 | The scheduled smoke test could pick a **preview** build of the commit (built with the Preview `SITE_URL`) instead of production, and failed the 4 canonical-host checks while production was correct ([run 48353606999](https://github.com/jayant4202/portfolio/actions/runs/48353606999)) | Low (test) | The workflow skips preview check runs (only they list a "Branch Preview URL"), and `/version.json` now records the build's `site`; the run fails with a clear message if it isn't `https://jayantgoswami.com` |
| TEST-006 | The smoke test could start while a new deployment still answered 404 for its pages (about a minute after `/version.json` showed the commit; [run 48357488443](https://github.com/jayant4202/portfolio/actions/runs/48357488443)) | Low (test) | Before testing, the workflow waits (up to 3 minutes) until `/`, a case study, security.txt and the three function-backed endpoints answer correctly three rounds in a row |
| OPS-013 | On jayantgoswami.com, iOS Safari cancels some Cloudflare Page Shield reports to `csp-reporting.cloudflare.com` under the site's COEP/CORP and logs a console error; no visible effect | Low (console) | The live suite tolerates exactly these errors, only on the custom domain, matched by exact host, and records each as an annotation. Page Shield stays on |
| UX-006 | Browser tabs showed a long title ("… \| AI-native Product Leader", or the page name first) and a generic "JG" icon | Low | Every tab reads "Jayant Goswami - Product Manager" with the profile photo as its icon: PNG 32/192 px, Apple touch icon, and `/favicon.ico` (16/32/48 px) for every browser and device. Also on the edge error page |
| UX-007 | The background illustration's labels ("PROBLEMS", "AI", "PRODUCTS") and symbols showed through behind headings and cards | Low | New background: a sparse neural-network graph on the page edges over a faint dot grid, with soft colour glows; the centre stays clear. A still version is used when the visitor prefers reduced motion |
| UX-008 | Cards differed in structure and spacing between pages; results sat in different places on each card | Low | One card system: type and organisation, title, summary, KPI strip, tags, call to action pinned to the bottom. Cards, panels, stats and tiles share one surface |

## Fixed in 1.7.0 (2026-12-09)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| OPS-012 | Cloudflare Pages' **production branch was still `main`** after the GitHub branch was renamed to `portfolio-main`, so pushes to `portfolio-main` built only previews and production stayed on 1.6.1 (built 2026-12-07). Merging 1.7.0 would not have reached jayantgoswami.com. Found while tracing TEST-005 | High | Owner: Pages project → Settings → Build → Branch control → Production branch = `portfolio-main`, before merging 1.7.0. Release steps now include checking this setting |
| OPS-009 | CI (`ci.yml`) and the post-deploy smoke test (`smoke.yml`) listened to pushes on `main`, but the default branch is `portfolio-main`, so neither ran on the last pushes (only the daily smoke run did) | Medium | Both now trigger on `portfolio-main`; the new `preview.yml` tests pull requests on their Cloudflare preview |
| OPS-010 | The first CI run of the live suite (PR preview) failed 89 tests: Cloudflare Web Analytics, registered for jayantgoswami.com only, still injects its beacon on every `pages.dev` deployment, and its endpoint rejects reports from those hosts (404, no CORS header), so every browser logged errors. On the real domain the endpoint answers 204. The post-merge run against the commit's `pages.dev` deployment would have failed the same way | Medium (test) | The live suite tolerates exactly the analytics request's errors, only on a `pages.dev` host and only when that request was rejected, and records an annotation |
| TEST-004 | Nothing tested the deployed site in real browsers: the smoke test is HTTP-only, and Playwright ran only against the local server, so edge-only problems (Cloudflare injections, cache, real headers) were invisible | Medium | Live browser suite after every deploy and on previews: 6 browser/device profiles plus a slow network, cross-site prototype checks |

## Fixed in 1.6.1 (2026-12-07)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| OPS-007 | The smoke test failed on the 1.6.0 push: five function-backed checks failed seconds after the new deployment first served the commit, then passed minutes later. Visitors weren't affected. The failures also didn't say which status code came back | Low | The workflow waits until the deployment's functions answer correctly three times in a row; each failed check is retried once after 5 seconds (a pass on retry is a warning); status checks name the codes received |

## Fixed in 1.6.0 (2026-12-07)

| ID | Issue | Severity | Fix |
|---|---|---|---|
| UX-002 | On phones without JavaScript, the menu links were hidden behind a button that couldn't open, so those visitors couldn't navigate | Medium | Without JavaScript the links show as a second header row and the button is hidden |
| UX-004 | When the site was down or slow, browsers got a bare text message with no way back | Medium | Browsers get a styled HTML error page (503, 504) with a link home and `noindex`; other clients still get plain text |
| SEC-003 | A removed page could still be served from Cloudflare's cache (the authoring template, seen live after 1.5.0) | Low | The middleware answers 404 for any path segment starting with `_`, whatever the cache holds |
| BUG-003 | The 404 page's own URL (`/404`) answered 200, a "soft 404" | Low | `/404` and `/404.html` answer 404 |
| A11Y-001 | Phone menu: Escape didn't return focus to the button, a tap outside didn't close it, and the button didn't say what it controls | Low | All three fixed (`aria-controls` added) |
| A11Y-002 | Work filters changed the list silently for screen-reader users | Low | A status message announces "Showing N of M" |
| UX-003 | Without JavaScript, the work filter buttons were shown but did nothing | Low | Hidden without JavaScript; every card is already visible |
| DEP-001 | `ws` memory-exhaustion bug (high, GHSA-37g9-w4hg-h9qr) in the local Cloudflare dev server (wrangler), plus a low `minimatch` advisory. Dev tools only, never shipped to visitors | Medium | `npm audit fix`: wrangler 4.171.1 with patched `ws`; no breaking changes. This also supersedes Dependabot PR #5, which can be closed |
| PERF-002 | Every page navigation waited for a full network round trip | Enhancement | Speculation rules: Chromium browsers prefetch a page when the visitor hovers or starts to tap a link. Downloads, PDFs, video, the API and new-tab links are never prefetched |

## Fixed earlier

| ID | Issue | Severity | Fixed in |
|---|---|---|---|
| BUG-001 | Pages rendered unstyled in Safari after the 1.4.0 deploy: `?v=` stamps plus integrity checks plus a year-long cache pinned a refused stylesheet | Critical | 1.4.1: content-hashed file names, immutable cache only for them, one-time self-healing reload |
| BUG-002 | Cloudflare Web Analytics was blocked by the CSP (`connect-src`) | Medium | 1.4.1 |
| SEO-002 | Canonicals, sitemap and links pointed at `.html` URLs that redirect, so Google reported duplicates and "Page with redirect" | High | 1.5.0: extensionless URLs everywhere, enforced by the build |
| SEC-001 | The case-study authoring template was publicly reachable, with a canonical to a page that doesn't exist | Low | 1.5.0 (not published) and 1.6.0 (SEC-003) |
| SEC-002 | Encryption layer: malformed tokens raised the wrong error type; decryption didn't require a purpose label; token version and key id weren't authenticated | Medium | 1.5.0 (no data affected: none stored) |
| PERF-001 | The theme script was the slowest render-blocking request (~0.47 s on mobile) | Medium | 1.5.0: inlined, allowed by its CSP hash |
| UX-001 | The header shifted when the theme picker appeared (CLS 0.001) | Low | 1.5.0: shown by CSS from first paint |
| SEO-001 | PDFs and the demo video were indexed under several `?v=` URLs ("Duplicate without user-selected canonical") | Medium | 1.4.2: clean URLs and a canonical `Link` header |
| OPS-001 | The GitHub smoke test failed every run: the domain's bot protection challenged CI runners | Medium | After 1.4.2: tests each deploy's own `pages.dev` address |
| OPS-002 | The smoke test was flaky and could hang for 15 minutes | Medium | After 1.4.1 |
| TEST-001 | The stylesheet-recovery test failed when its check landed mid-reload | Low | 1.5.0 |
| TEST-002 | WebKit video tests failed on Linux CI (no H.264 in Playwright's WebKit) | Low | 1.4.1: skipped on that engine; real Safari is unaffected |

## Release plan

| Release | Theme | Scope |
|---|---|---|
| **2.3.1** (this release) | Documents in one shared layout | DOC-003 |
| **2.3.0** | Ring Rosie goes live | None |
| **2.2.0** | SignalDesk goes live | None |
| **2.1.0** | Campaign Crafter goes live | None |
| **2.0.1** | Owner feedback on the redesign | UX-034, SEC-016 |
| **2.0.0** | Redesign | UX-017 to UX-033, A11Y-003 to A11Y-005 |
| **1.9.0** | Preview, layout, background, About, CI supply chain, docs | UX-011–015, SEC-012–013, DEP-002–003, DOC-001–002 |
| **1.8.1** | CI fix after 1.8.0 | TEST-009 |
| **1.8.0** | Polish, visibility and performance | UX-005, OBS-001, PERF-003, TEST-003, UX-009, UX-010, SEC-011 |
| **1.7.3** | External scan findings | SEC-009; SEC-010 accepted |
| **1.7.2** | CI fixes after 1.7.1; license | TEST-007, TEST-008 |
| **1.7.1** | Brand polish and post-deploy test reliability | SEC-008, TEST-005, TEST-006, OPS-013, UX-006, UX-007, UX-008; SEO-004 accepted |
| **1.7.0** | OAuth Atlas live; post-deploy browser testing | OPS-009, OPS-010, OPS-012, TEST-004; OPS-008 accepted |
| **1.6.1** | Smoke test reliability | OPS-007 |
| **1.6.0** | Experience, resilience, error handling | Everything under "Fixed in 1.6.0" |
| **3.0** | Hosted prototypes with accounts and free trials | OPS-003 decided; SEC-007 closed; trials per [ROADMAP.md](../product/ROADMAP.md) |
| Owner, any time | Dashboard and account settings | OPS-005, OPS-006, SEC-006, SEO-003 validation |

## Measured baseline (2026-12-05, PageSpeed Insights, home page)

| | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Mobile | 100 | 100 | 100 | 100 | 0.9 s | 0.001 → 0 (1.5.0) | 0 ms |
| Desktop | 100 | 100 | 100 | 100 | 0.2 s | 0 | 0 ms |

Real-visitor Core Web Vitals (Search Console → Core Web Vitals) need more traffic before Google
reports them; check there monthly.
