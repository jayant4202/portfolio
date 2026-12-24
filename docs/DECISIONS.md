# Decision records

Architecture and product decisions for jayantgoswami.com, written for the engineer who maintains the
site next. Each record says what was decided, the context that forced a choice, what we gave up, and
when to revisit. The format follows the prototype repositories (for example
[OAuth Atlas → DECISIONS.md](https://github.com/jayant4202/oauth-atlas/blob/oauth-atlas-main/docs/DECISIONS.md)), so
decisions read the same across every site the portfolio links to.

Records are never deleted. A reversed decision gets a new record that names the one it replaces.
How the decisions fit together is in [ARCHITECTURE.md](ARCHITECTURE.md); open consequences are tracked
in [ISSUES.md](ISSUES.md).

## Records

### D1. Static HTML on Cloudflare Pages, with Functions only for documents (1.0.0)
**Context:** About 15 content pages, one owner who isn't a full-time engineer, and a security bar set by
the PII work that will come with hosted trials.
**Decision:** Hand-written HTML, CSS and JS; no framework, no runtime dependencies. Pages Functions
middleware runs on documents only (`_routes.json` excludes `/assets/*` and `/favicon.ico`).
**Consequences:** No dependency supply chain in production and a trivially strict CSP. Shared markup
(header, footer, head) is duplicated across pages, which the build and the live suite keep consistent.
**Revisit when:** the page count makes duplicated markup a real maintenance cost (about 40 pages).

### D2. The build script is the release gate (1.0.0)
**Decision:** `build.sh` enforces the rules that matter (outbound-link allow-list, SRI, header parity,
extensionless canonicals, inline-script hash, no query-stamped assets) and fails the deploy otherwise.
**Why:** Documentation drifts; a failing build doesn't. Cloudflare runs the same script, so nothing
reaches production without passing it.

### D3. Strict CSP with Trusted Types; inline code only by hash (1.2.0, 1.5.0)
**Decision:** `script-src 'self'` plus the SHA-256 of the one inline script (theme, before first paint),
`require-trusted-types-for 'script'`, `frame-src 'none'`, COEP `require-corp`.
**Trade-off:** Cloudflare's per-request bot-detection script is blocked on the custom domain (OPS-008)
and some Page Shield reports are cancelled by iOS Safari (OPS-013). Both are harmless and tolerated by
the live suite by exact host only. Allowing them would need `unsafe-inline` or nonces.

### D4. Content-hashed asset filenames, never `?v=` (1.4.1)
**Context:** Pages ignores query strings; a deploy race plus SRI plus a year-long cache left Safari
unstyled (BUG-001).
**Decision:** Every CSS, JS and image file is served from `/assets/h/<name>.<hash>.<ext>`, immutable.
**Consequence:** Changing an image (for example the favicon) changes its URL, so browsers pick it up
on the next page load without a cache purge. `/favicon.ico` is the one icon at a fixed URL, with a
one-day cache.

### D5. Prototypes run on their own Workers and are linked, not embedded (1.5.0, 1.7.0)
**Decision:** Each prototype is a separate Worker at `<name>.apps.jayantgoswami.com` with its own
repository, releases and rollback ([PROTOTYPES.md](PROTOTYPES.md)). The portfolio links to it in a new
tab with `noopener noreferrer`.
**Why:** A prototype's failure, data or secrets can't affect the portfolio; no CSP or COEP exception is
needed. The live suite checks every linked prototype is up and secure after each portfolio deploy.

### D6. Post-deploy tests run against the deployment's own `pages.dev` address (1.4.2, 1.7.1)
**Context:** The domain's bot protection challenges CI runners, and the platform alias redirects to
the domain, so neither can be tested from CI directly.
**Decision:** Read the commit's Cloudflare Pages check run, **skip preview builds** (only they list a
"Branch Preview URL"), confirm `/version.json` reports the commit **and** `"site":"https://jayantgoswami.com"`,
then wait until pages and functions answer correctly three times in a row before testing.
**Consequence:** Domain-level dashboard settings are only covered by `npm run smoke` from the owner's Mac.

### D7. One tab title on every page; page names live in link previews and search snippets (1.7.1)
**Context:** The owner wants every browser tab to read only "Jayant Goswami - Product Manager", with the
profile photo as its icon, so the portfolio reads as one personal brand across open tabs.
**Decision:** `<title>` is identical on every page (including the edge error page). Page-specific
wording stays in `og:title`, `og:description` and `meta description`.
**Trade-off:** Search engines may show the same title for several pages and may rewrite them from the
headings. Accepted by the owner. **Revisit if** Search Console shows impressions or clicks dropping on
case-study pages; restoring per-page titles is a one-line change per page.

### D8. Icons generated from the profile photo master (1.7.1)
**Decision:** `scripts/make-icons.mjs` crops the 720 px master to head and shoulders and writes a
round 32 px and 192 px PNG, a 180 px opaque Apple touch icon and a 16/32/48 px `/favicon.ico`.
**Why:** At 16 to 32 px a whole portrait is a blur; a face crop stays recognisable. PNG plus ICO covers
every current browser, Windows and iOS; the old "JG" SVG is retired.

### D9. Decorative background as one generated SVG plus CSS glows (1.7.1)
**Decision:** `scripts/make-background.mjs` generates a sparse neural-network graph on the page edges
(`ai-network.svg`, about 3 KB compressed) with a still version for reduced motion. Colour glows are
CSS gradients. Both sit in one fixed `body::before` layer that never takes clicks.
**Why:** It reads as "AI product work" without competing with the text, costs no script and no extra
request on scroll, and the generator keeps it editable.

### D10. One card system across the site (1.7.1)
**Decision:** Every content card follows one order: type and organisation, title, one-line summary,
KPI strip, topic tags, call to action pinned to the bottom behind a hairline. Cards, panels, stats and
tiles share one surface (gradient, border, radius, shadow).
**Why:** Recruiters scan cards for outcome and context; a fixed order puts the result in the same
place on every card and keeps rows aligned. The live suite's card-alignment check guards it.

### D11. MIT for code, all rights reserved for content (1.7.2; superseded by D17)
**Context:** The repository is public, and it holds both reusable engineering (build gate, edge
middleware, test suites) and personal material (resume, photos, case studies, documents written for
named companies).
**Decision:** The code is MIT, the same as the prototype repositories. The content stays all rights
reserved: anyone may read, link and quote with attribution, but republishing, adapting or using it to
train models needs permission. The boundary is listed file by file in [LICENSE](../LICENSE).
**Why:** Sharing the engineering is useful and costs nothing; licensing a person's resume, photo and
client-facing work for reuse would be a mistake that can't be undone once copies exist.

### D12. Minify with esbuild at build time (1.8.0)
**Context:** CSS and JavaScript shipped with comments and whitespace (PERF-003).
**Decision:** `build.sh` minifies with esbuild, pinned as a dev dependency, before content hashing and
SRI. `theme.js` is left as written, because its CSP hash is computed from the source.
**Why:** a hand-written minifier risks breaking JavaScript. esbuild is one self-contained binary with
no runtime dependencies. The cost is that Cloudflare must install dependencies during the build
(OPS-004). The build fails clearly, and safely, if esbuild is missing.

### D13. A full-page background, dimmed in the centre (1.8.0)
**Context:** the 1.7.1 background kept the centre clear for text, which left the middle looking empty
(UX-010).
**Decision:** one network across the whole page, with nodes on a jittered grid linked to their nearest
neighbours, plus three data streams. A mask dims the centre to 42% instead of clearing it, and a soft
glow sits behind the headline.
**Why:** text contrast is unchanged (the graph is very faint behind text), the page reads as one
system, and one drawing fits every screen shape, so the portrait-screen workaround is gone.

### D14. A layered, animated background (1.9.0; replaces D13)
**Context:** the 1.8.0 background was readable but felt static (UX-013).
**Decision:** three decorative layers: drifting colour glows (`body::after`, CSS `transform`), the
neural network as an animated SVG (signals that travel links and rest, firing rings, turning hub
orbits, flowing data streams), and a pointer glow on desktop. The centre stays dimmed (40%).
**Why:** movement that reads as "a model at work" without distracting from text. Every moving part is
either GPU-composited or inside one image, so it costs no layout and no main-thread work per frame.
**Trade-off:** more motion than before. Reduced-motion visitors get a still image, touch devices get no
pointer glow, and print shows none of it.
**Revisit when:** Lighthouse or real-user metrics show a cost on low-end phones.

### D15. The link-preview image is rendered from HTML (1.9.0)
**Context:** the preview image was a hand-made PNG; it drifted from the site's wording (UX-011).
**Decision:** `scripts/make-og-image.mjs` renders it with Playwright's Chromium from a small HTML
template that uses the site's background, colours and headline. `npm run images` then compresses it.
The build gives it a content-hashed URL like every other image.
**Why:** one command regenerates it after any wording or design change, and a new URL makes apps
fetch the new picture. Rendering stays out of the deploy build, so deploys don't need a browser.

### D16. CI dependencies are pinned to exact, verified versions (1.9.0)
**Decision:** GitHub Actions are referenced by commit SHA (with the version in a comment), the Semgrep
container by digest, and the gitleaks binary is checked against its published SHA-256 before it runs.
Checkouts don't persist the job token. Dev tools in `package.json` are pinned exactly. Dependabot
proposes updates to all of them weekly.
**Why:** a tag can be moved to malicious code; a SHA or digest can't (SEC-013).
**Trade-off:** updates arrive as Dependabot pull requests rather than automatically.

### D17. Proprietary licence for the whole repository (1.12.0, replaces D11)
**Context:** The owner decided the portfolio should not be free to use or copy, matching Lending
Atlas's licence policy.
**Decision:** One proprietary licence covers code and content: view, link and quote short excerpts
with attribution; anything else needs a paid written licence. `package.json` says `UNLICENSED`, and
the site has a `/licence` page linked from every footer.
**Trade-off:** copies taken from versions before 1.12.0 keep the MIT grant those versions gave for the
code; a licence change can't be applied retroactively.

### D18. A redesign around one drawing, released as 2.0.0 (2.0.0, replaces D9, D13 and D14)
**Context:** three structurally different directions were built outside the repository with the site's real content and
scored by a reviewer that had not designed them: A, the cricket ground, 86; B 83; C 78. The owner chose A.
**Decision:** one visual anchor, the wicketkeeper's view of a ground, only in the Home and 404 heroes and inline in the HTML,
so it takes the theme's colours and needs no request. Everything else is flat colour and type. Pink (a night match's ball) or red
(a day match's) marks the main action; green figures mark an improvement.
**Numbering:** a redesign is a major version, so it takes 2.0.0. Hosted prototypes with accounts, planned as 2.0, become 3.0
(3.1 payments, 3.2 catalogue). Older entries that say "v2.0" mean that plan.
**Rejected:** liquid glass on the header and buttons. Contrast could be brought above AA, but page text showed through in Safari's and
Firefox's engines, so it was dropped.
**Trade-off:** the drawing adds about 2 KB compressed to Home.
**Revisit when:** visitors or Web Analytics suggest the hero delays people reaching the work.

### D19. Floating buttons become a solid bar on phones (2.0.0)
**Decision:** from 704 px the contact and Back to top buttons sit in the page margin, which is wide enough that they never cover content.
Below that they share a solid bar above the phone's home indicator.
**Why:** a phone has no free margin, so a round button would always cover text. The page reserves the bar's height at the end and when
focus scrolls an item into view.
**Trade-off:** about 60 px of phone height.

## Decision log (all dated decisions)
## Decision log (all dated decisions)

Moved here from ROADMAP.md in 1.7.1. Newest last.

| Date | Decision | Why |
|---|---|---|
| 2026-11-20 | Static HTML, no framework | Small content set; zero supply chain; strict CSP |
| 2026-11-21 | Removed the live AI demo | Removed API-key and abuse risk until trials can be metered properly (v2.0) |
| 2026-11-22 | Dark theme default | Brand preference |
| 2026-11-22 | Allow AI search, disallow AI training | Discoverability without donating content to training |
| 2026-11-24 | Allow Cloudflare Web Analytics in CSP | Cookieless visitor stats; Cloudflare is already the trusted host |
| 2026-11-24 | Test locally over HTTPS | WebKit applies `upgrade-insecure-requests` to localhost; HTTPS keeps the test CSP identical to production |
| 2026-11-24 | Drop `Content-Signal` from robots.txt | Non-standard; failed validators. Per-crawler rules + Cloudflare policy already enforce the training opt-out |
| 2026-11-24 | Vitest in plain Node, not the Workers pool | Edge code uses only Web-standard APIs; simpler and faster. Revisit when prototypes use KV/D1/Durable Objects |
| 2026-11-26 | Content-hashed asset filenames instead of `?v=` (v1.4.1) | Pages ignores query strings; with SRI and a long cache, a deploy race left a browser unstyled. Hashed names make each URL immutable by construction |
| 2026-11-26 | Build the PII encryption layer before any PII is stored | Retro-fitting encryption onto stored data is harder and riskier than starting encrypted; v2.0 trial accounts will need it |
| 2026-11-26 | Keep the resume's email/phone public | Owner decision: it is a resume meant for recruiters, so the contact details stay public. Encrypting a public download would be meaningless |
| 2026-11-26 | Allow `'self'` in `connect-src` | Cloudflare Web Analytics posts to `/cdn-cgi/rum` on the site's own origin |
| 2026-11-24 | Keep Bot Fight Mode's inline JS check blocked | Allowing it would need nonces plus a Trusted Types exception; Bot Fight Mode works without it |
| 2026-12-05 | Clean URLs plus canonical `Link` header for video and PDFs, no `?v=` | Each stamp created a URL Google treated as a duplicate. These files are linked from outside and indexed, so one stable URL beats cache-busting; a 1-day cache bounds staleness |
| 2026-12-05 | No Turnstile widget yet | The site has no forms or endpoints a human submits. Add it with the v2.0 trial sign-up, where it is already planned |
| 2026-12-05 | Extensionless canonical URLs, enforced by the build (v1.5.0) | Cloudflare serves `/work` and redirects `/work.html`; `.html` canonicals made Google report duplicates and redirects |
| 2026-12-05 | Inline the theme script, allowed by CSP hash | Removes the slowest render-blocking request; a hash allows only that exact script, unlike `unsafe-inline` |
| 2026-12-05 | Prototypes link out by default; embed only per exact host | Embedding needs `frame-src`, COEP/CORP changes on both sides; a link needs none |
| 2026-12-07 | Prefetch with speculation rules served by header, not inline | Instant navigation in Chromium browsers with no CSP exception; downloads and new-tab links excluded |
| 2026-12-07 | Publish the issues register, withholding details of open account/DNS weaknesses | Transparency without handing attackers a to-do list |
| 2026-12-07 | Smoke test waits for a new deployment's functions and retries a failed check once | A just-published deployment answered inconsistently for a few seconds (OPS-007); a check that fails twice still fails the run |
| 2026-12-09 | Pick the production build for post-deploy tests and record `site` in `version.json` (D6) | A preview build of the same commit failed the canonical-host checks while production was fine (TEST-005) |
| 2026-12-09 | Wait for pages, not only `/version.json`, before smoke testing (D6) | A new deployment returned 404 for pages for about a minute after reporting its commit (TEST-006) |
| 2026-12-09 | Tolerate Page Shield report errors on the custom domain by exact host (D3) | iOS Safari cancels them under COEP/CORP; no visible effect (OPS-013) |
| 2026-12-09 | One tab title and a photo favicon on every page (D7, D8) | Owner's brand decision; per-page wording kept in link previews |
| 2026-12-09 | Neural-network background and one card system (D9, D10) | A calmer, more professional look; the result sits in the same place on every card |
| 2026-12-09 | MIT for code, all rights reserved for content (D11) | Share the engineering without licensing personal and client-facing material |
| 2026-12-09 | Unit-test the live suite's console filters with real browser messages | A stricter matcher silently stopped recognising Chromium's and Firefox's wording (TEST-007) |
| 2026-12-10 | Minify CSS and JS with esbuild at build time (D12) | PERF-003; the build now needs dependencies installed |
| 2026-12-10 | Full-page background, centre dimmed not cleared (D13) | UX-010: the middle looked empty |
| 2026-12-10 | Remove the hero label on Home and About | Owner request (UX-009) |
| 2026-12-10 | Layered animated background with a pointer glow (D14, replaces D13) | UX-013: the background felt static |
| 2026-12-10 | Render the link-preview image from HTML (D15) | UX-011: the old image showed removed wording |
| 2026-12-10 | Pin CI actions, images and downloads to verified versions (D16) | SEC-013 |
| 2026-12-21 | Proprietary licence for code and content, matching Lending Atlas (D17, replaces D11) | Owner decision |
| 2026-12-10 | Count a browser error report as the site's own only with a same-origin `Origin` header | SEC-012: forged reports could raise warnings |
| 2026-12-24 | Redesign as 2.0.0; hosted prototypes renumbered to 3.0 (D18, D19) | Owner chose direction A; a redesign is a major version |
| 2026-12-24 | Links within a page replace the history entry (2.0.1) | Owner request: Back should return to the list. Trade-off: Back no longer steps through sections already visited |
| 2026-12-24 | Every "Try it live" on Demos is a filled button (2.0.1) | Owner request: consistency across prototypes over one filled button per page |
