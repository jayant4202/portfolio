# jayantgoswami.com

Source for [jayantgoswami.com](https://jayantgoswami.com), the portfolio of Jayant Goswami, product manager.

The site is static HTML, CSS and vanilla JavaScript, served from Cloudflare Pages. A thin edge
middleware adds request tracing and keeps security headers in place. It has no framework, no runtime
dependencies, no cookies and no secrets; the only third-party script is Cloudflare's cookieless Web Analytics. Every design choice favours a small
attack surface and a build that fails before anything unsafe can ship.

| | |
|---|---|
| **Hosting** | Cloudflare Pages (static assets + Pages Functions middleware) |
| **Build** | `bash build.sh`, one script that minifies (esbuild), fingerprints and verifies the site; it is also the release gate |
| **Runtime JS** | About 300 lines, progressive enhancement only; the site works fully without it |
| **Security** | Strict CSP with Trusted Types, SRI, HSTS, COOP/COEP/CORP, an allow-listed outbound-link policy |
| **Observability** | W3C trace IDs per request, structured JSON logs, CSP violation reports linked to traces |

## At a glance

Lighthouse was measured on the 2.0.1 release build (7 pages); tests are from 2.3.0 (6 browser projects).

| KPI | Value | Trend |
|---|---|---|
| Lighthouse (performance, accessibility, best practices, SEO) | 100 / 100 / 100 / 100 on every audited page | Same as 1.12.1 |
| Automated tests per push | 691 (185 unit, 506 end-to-end) | ▲ from 487 in 1.9.0 |
| Post-deploy browser checks | 122 in 6 profiles plus a slow network | Unchanged |
| CSS + JS shipped (minified) | 27.9 KB, from 40.4 KB of source | ▼ 19% from 1.12.1 |
| Known dependency vulnerabilities | 0 | ▼ from 4 moderate (dev only) in 1.8.x |
| Open issues needing code | 0 (remaining items are owner actions or accepted) | |

```mermaid
xychart-beta
  title "Automated tests per release"
  x-axis ["1.7.0", "1.7.1", "1.7.2", "1.7.3", "1.8.0", "1.9.0", "2.0.0", "2.0.1", "2.1.0", "2.2.0", "2.3.0"]
  y-axis "Tests" 0 --> 700
  bar [359, 374, 389, 392, 451, 487, 659, 673, 679, 685, 691]
```

## Documentation


| Document | What it covers |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Components, request lifecycle, design decisions and trade-offs |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Decision records (D1 onwards: context, decision, trade-off, when to revisit) and the full dated decision log |
| [SECURITY.md](SECURITY.md) | Reporting a vulnerability, threat model, every control and why it exists |
| [docs/OBSERVABILITY.md](docs/OBSERVABILITY.md) | Trace model, log schema, how to read logs, correlating browser reports |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Deploy, release, required Cloudflare controls, smoke test, recurring tasks, incident runbooks |
| [docs/ERRORS.md](docs/ERRORS.md) | **Error guide:** what every status code, browser fallback, build error, CI check and log event means, and what to do |
| [docs/SETUP.md](docs/SETUP.md) | **Start here:** step-by-step Mac setup for development, testing, automation and maintenance, with links |
| [docs/TESTING.md](docs/TESTING.md) | Test layers, coverage trend, everyday commands, CI pipelines, results per release, adding tests |
| [docs/ISSUES.md](docs/ISSUES.md) | **Issues register:** every known bug, performance, accessibility, SEO, security and operations issue, with severity, status, fix and target release |
| [docs/PROTOTYPES.md](docs/PROTOTYPES.md) | Hosting contract for prototypes: where they run, required headers, secrets, limits, launch checklist, and the register of hosted prototypes with links to their own docs |
| [docs/SOURCES.md](docs/SOURCES.md) | Origin and licence of every image, icon, drawing, document and font |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Feature register, content inventory, now / next / later, risks, shipped releases |
| [docs/VERSION-HISTORY.md](docs/VERSION-HISTORY.md) | Release notes per version: why, what changed, quality evidence, known issues, rollback |
| [docs/ROLLBACK.md](docs/ROLLBACK.md) | Rollback plan: when to roll back, how, what it doesn't undo, verification |
| [CHANGELOG.md](CHANGELOG.md) | Versioned release history; every deploy is tagged `vX.Y.Z` |

## Repository layout

```
public/                     Everything served to visitors (copied to dist/ by the build)
  *.html                    Top-level pages: home, work, demos, about, privacy, licence, 404
  case-studies/             One page per case study (_template.html is the starting point; files starting with _ are never published)
  assignments/              One page per assignment; source PDFs live in assets/docs/
  assets/css/style.css      Single stylesheet; design tokens at the top, theme rules below
  assets/js/theme.js        Applies the saved theme before first paint (render-blocking by design)
  assets/js/main.js         All other behaviour; each feature isolated in its own error boundary
  assets/img|video|docs/    Media and downloadable documents
  _headers                  Security and caching headers for static responses
  _routes.json              Which paths run through Functions (static assets bypass them)
  robots.txt, sitemap.xml   Crawler policy, including AI-training opt-out
  .well-known/security.txt  RFC 9116 security contact
  favicon.ico               Tab icon for browsers that request it before reading the page (16/32/48 px)
functions/
  _middleware.js            Edge middleware: tracing, header baseline, host canonicalisation, fail-open
  api/report.js             POST /api/report: receives CSP violation reports
lib/edge/                   Shared edge modules (kept outside functions/ so they never become routes)
  security-headers.js       Header baseline, which must match public/_headers (build-enforced)
  trace.js                  Trace context, sanitisation helpers, structured logger
  pii.js                    PII redaction, pseudonymisation and AES-256-GCM encryption layer
build.sh                    Build + release gate (see below)
scripts/optimize-images.mjs Regenerates all photo sizes/formats (`npm run images`)
scripts/make-icons.mjs      Browser-tab and home-screen icons from the profile photo (also `npm run images`)
scripts/make-og-image.mjs   Renders the link-preview image from HTML (`npm run og-image`, then `npm run images`)
scripts/strip-metadata.mjs  Removes EXIF/XMP/IPTC from photos without re-encoding
assets-src/                 Image sources that are not published (social preview, video poster)
.githooks/pre-commit        Blocks commits containing secrets or failing the release gate
scripts/smoke.sh            Live-site smoke test (run after every deploy and daily by CI)
tests/unit/                 Vitest unit tests for the edge code
tests/e2e/                  Playwright end-to-end, accessibility and server-security tests (local server); identity.spec.js guards the tab title and icons
tests/live/                 Post-deploy live suite: the deployed site in 6 browser/device profiles + slow network
.github/                    CI, PR preview tests, post-deploy smoke + live suite, Dependabot
LICENSE                     Proprietary: all rights reserved (code and content)
package.json                Dev tooling only (tests, linters, local server); nothing ships to visitors
docs/                       Engineering documentation
```

## Local development

Requirements: Node.js 22 (`.nvmrc`), plus bash and openssl. Step-by-step setup: [docs/SETUP.md](docs/SETUP.md).

```bash
npm ci && npx playwright install   # once
npm run dev                        # https://localhost:8788, served exactly as Cloudflare does
npm run check                      # lint + unit + end-to-end tests; run before every push
```

`npm run dev` uses `wrangler pages dev`, so `_headers`, `_routes.json` and the edge middleware all
apply locally. The site itself still has zero runtime dependencies: `build.sh` needs only bash and
openssl.

## The build is the release gate

`build.sh` copies `public/` to `dist/` and injects the real domain. It copies every CSS, JS and image
file to a **content-hashed filename** (`/assets/h/style.<hash>.css`) and points every page at it. The
hash also covers `_headers`, so header changes reach Cloudflare-cached files too. Video and PDFs keep
one clean URL (with a canonical `Link` header) so search engines index a single copy. It adds Subresource Integrity hashes to every stylesheet and
script. It then **refuses to produce output** if any of these checks fail:

| Check | Prevents |
|---|---|
| `SITE_URL` is a valid https origin (warns if it's a `*.pages.dev` address) | Canonical URLs and the sitemap pointing at the wrong host |
| Every outbound URL is on the allow-list | Links or redirects to unexpected sites |
| No `javascript:`/`data:` links, meta refresh, inline styles or handlers | Script injection, CSP breakage |
| `target="_blank"` always has `rel="noopener"` | Reverse tabnabbing |
| Structural tags are balanced on every page | Silent layout breakage |
| Every internal link and asset exists | 404s |
| Every stylesheet and script carries an SRI hash | Running tampered assets |
| PDFs are real PDFs with no JavaScript, launch actions, embedded files or unsafe links | Malicious downloads |
| Edge header baseline matches `_headers` exactly | Pages served without protections via Functions |
| `_routes.json` is valid; edge code makes no outbound `fetch` | Cost blow-ups, data exfiltration |
| No file over 25 MB; no `.env`, keys, scripts or Markdown in the output | Deploy failures, secret leaks |

A failed build deploys nothing, so the last good version stays live.

## Making changes

- **Content:** edit the HTML in `public/`. To add a case study, copy `case-studies/_template.html`,
  add a card to `work.html` (and update the filter counts), and add the URL to `sitemap.xml`.
  `<!-- ADD: ... -->` comments mark details still to be filled in.
- **Resume:** replace `public/assets/Jayant-Goswami-Resume.pdf` and keep the name.
- **Photo:** replace `public/assets/img/jayant-goswami.jpg` (720×720 master), then run `npm run images`.
  It regenerates every size and format (AVIF, WebP, JPEG, avatar). Commit the outputs.
  The social preview image and video poster sources live in `assets-src/`.
- **Profile icons (top right):** each is one `<a class="icon-btn social-link">` inside
  `.social-links` in the page header, with a text link in the phone menu (`.nav-mobile-only`). To add a profile, copy both, change
  the `href`, `aria-label` and icon on every page, add the URL to `ALLOWED_EXTERNAL` in `build.sh`, and record the icon in
  [docs/SOURCES.md](docs/SOURCES.md).
- **Cards:** company, title, one line and the strongest figure. Everything else goes on the project's page.
- **Result chips:** the class sets the meaning, not the arrow. Green means good, red means bad:
  `kpi good up`, `kpi good down` (a reduction that's good, such as time saved), `kpi bad up|down`,
  `kpi neutral`. Always include the visually hidden text for screen readers:

  ```html
  <span class="kpi good down"><span class="kpi-arrow" aria-hidden="true">▼</span>30%<span class="visually-hidden"> decrease (an improvement)</span></span>
  ```
- **Copy style:** Title Case for tags and skills ("API Integrations"); sentence case for headings
  and buttons.
- **Headers:** change `public/_headers` and `lib/edge/security-headers.js` together. The build
  fails if they differ.
- **New outbound link:** add it to `ALLOWED_EXTERNAL` in `build.sh` deliberately; the build rejects
  anything else.

Record every change under **Unreleased** in [CHANGELOG.md](CHANGELOG.md) and keep
[docs/ROADMAP.md](docs/ROADMAP.md) in step.

Deploys: push to `portfolio-main`, and Cloudflare Pages builds and publishes in about a minute. See
[docs/OPERATIONS.md](docs/OPERATIONS.md) for settings, rollback and recurring maintenance.

## License

**Proprietary, all rights reserved.** The code and the content are not free to use or copy. You may
view the site and this repository, link to it, and quote short excerpts with attribution. Copying,
modifying, redistributing, hosting or any other use needs a paid written licence, the same policy as
[Lending Atlas](https://github.com/jayant4202/lending-atlas). Full terms: [LICENSE](LICENSE); summary on
the site at [/licence](https://jayantgoswami.com/licence). Versions before 1.12.0 offered the code under
MIT; that grant applies only to copies taken from those versions.
