# Product roadmap and feature register

The living reference for **what the site does today** and **where it's going**. Update it in the
same commit as any change it describes. Version history lives in [CHANGELOG.md](../../CHANGELOG.md).

_Last reviewed: 2026-12-26 · Current version: 2.3.1 · Open issues and release plan: [ISSUES.md](../engineering/ISSUES.md) · Release notes: [VERSION-HISTORY.md](../engineering/VERSION-HISTORY.md)_

## 1. Feature register (what's live)

Status: ✅ live · 🧪 in progress · 💤 parked · ❌ removed

| Area | Feature | Status | Since | Where |
|---|---|---|---|---|
| Content | Home: intro, KPIs, featured work, recent assignments | ✅ | 1.0.0 | `public/index.html` |
| Content | Work: case studies and assignments with filters | ✅ | 1.0.0 | `public/work.html` |
| Content | Demos: CampaignCrafter video + summary | ✅ | 1.0.0 | `public/demos.html` |
| SEO | Link-preview image per case study, titled with its heading | ✅ | 1.12.0 | `scripts/make-og-image.mjs`, `assets/img/og/` |
| Legal | Proprietary licence and `/licence` page | ✅ | 1.12.0 | `LICENSE`, `public/licence.html` |
| SEO | Video watch page with VideoObject data and a video sitemap entry | ✅ | 1.11.0 | `public/videos/campaigncrafter-demo.html`, `sitemap.xml` |
| Content | Demos + home + case study: OAuth Atlas, the first hosted prototype (link-out) | ✅ | 1.7.0 | `demos.html`, `index.html`, `case-studies/oauth-atlas.html` |
| Content | Demos + home + case study: Lending Atlas, an AI assistant for teams building lending and payments products (link-out) | ✅ | 1.10.1 | `demos.html`, `index.html`, `case-studies/lending-atlas.html` |
| Content | Demos + case study: Campaign Crafter, a rebuilt working version of CampaignCrafter (link-out) | ✅ | 2.1.0 | `demos.html`, `case-studies/campaigncrafter.html` |
| Content | Demos: Ring Rosie, an AI agent that runs errands for an older parent (link-out) | ✅ | 2.3.0 | `demos.html` |
| Content | Demos: SignalDesk, which turns customer comments into product decisions (link-out) | ✅ | 2.2.0 | `demos.html` |
| Quality | Post-deploy live browser suite (6 profiles + slow network, cross-site prototype checks) and PR preview testing | ✅ | 1.7.0 | `tests/live/`, `smoke.yml`, `preview.yml` |
| Docs | One documentation layout for every project, checked in CI | ✅ | 2.3.1 | `docs/README.md`, `scripts/check-docs.mjs` |
| Docs | Prototype contract requires a theme picker (Dark default, Light, System) | ✅ | 2.3.0 | `docs/PROTOTYPES.md` |
| Docs | Version history and rollback plan for every release | ✅ | 1.7.0 | `docs/engineering/VERSION-HISTORY.md`, `docs/engineering/ROLLBACK.md` |
| Content | About: bio, experience timeline, education, skills, resume, hobbies | ✅ | 1.0.0 | `public/about.html` |
| UX | Theme picker (Dark default / Light / System) | ✅ | 1.2.0 | `theme.js`, `main.js` |
| UX | Result chips with trend arrows | ✅ | 1.1.0 | `style.css` (`.kpi`) |
| UX | Cricket-ground drawing in the Home and 404 heroes; flat, still background everywhere else | ✅ | 2.0.0 | `index.html`, `style.css` (`.ground`) |
| UX | Contact and Back to top buttons, reading progress | ✅ | 2.0.0 | `main.js`, `style.css` |
| UX | Copy link button | ❌ | 2.0.0 only | removed at the owner's request |
| UX | Shareable Work filters (`/work?show=…`) | ✅ | 2.0.0 | `main.js` |
| UX | Animated neural-network background and pointer glow | ❌ | 1.1.0–1.12.1 | removed |
| SEO | Link-preview image rendered from the site's own design; content-hashed URL | ✅ | 1.9.0 | `scripts/make-og-image.mjs` |
| Docs | Error guide: every status, fallback, build error, CI check and log event | ✅ | 1.9.0 | `docs/engineering/ERRORS.md` |
| UX | Media and photo fallbacks; works without JS | ✅ | 1.0.0 | `main.js` |
| Security | Strict CSP + Trusted Types, SRI, HSTS, COOP/COEP/CORP | ✅ | 1.2.0 | `_headers`, `lib/edge/` |
| Security | Build-time release gate | ✅ | 1.0.0 | `build.sh` |
| Security | security.txt, AI crawler policy | ✅ | 1.1.0 / 1.2.0 | `.well-known/`, `robots.txt` |
| Ops | Request tracing + structured logs | ✅ | 1.2.0 | `functions/_middleware.js` |
| Ops | CSP violation reporting | ✅ | 1.2.0 | `functions/api/report.js` |
| Ops | Cloudflare Web Analytics (cookieless) | ✅ | 1.2.1 | Cloudflare dashboard |
| Quality | Unit tests for edge code (Vitest) | ✅ | 1.3.0 | `tests/unit/` |
| Quality | Cross-browser end-to-end, accessibility and server-security tests (Playwright + axe) | ✅ | 1.3.0 | `tests/e2e/` |
| Quality | HTML validation, ShellCheck, Lighthouse budgets | ✅ | 1.3.0 | `package.json` scripts |
| Quality | CI on every push; post-deploy and daily smoke tests; Dependabot | ✅ | 1.3.0 | `.github/` |
| Quality | Pre-commit hook: secret scan + release gate | ✅ | 1.4.0 | `.githooks/pre-commit` |
| Docs | Mac setup guide | ✅ | 1.4.0 | `docs/engineering/SETUP.md` |
| SEO | Google Search Console verification | ✅ | 1.4.0 | `public/google8b0f2db1d47e57ef.html` |
| UX | GitHub + LinkedIn profile icons, top right (in the menu on phones since 2.0.0) | ✅ | 1.4.0 | page headers, `style.css` (`.social-links`) |
| UX | Photo favicon and one tab title ("Jayant Goswami - Product Manager") on every page, every browser | ✅ | 1.7.1 | `scripts/make-icons.mjs`, page `<head>`s, `/favicon.ico` |
| UX | One card system (company, title, one line, strongest figure; the whole card is a link) | ✅ | 1.7.1, 2.0.0 | `style.css` (Cards) |
| Security | PII layer: log redaction, pseudonymisation, AES-256-GCM encryption | ✅ | 1.4.0 | `lib/edge/pii.js` |
| Performance | AVIF/WebP photos, no hidden-image downloads, lazy video with poster, 1-year asset cache | ✅ | 1.4.0 | `scripts/optimize-images.mjs`, `_headers` |
| Ops | `/version.json` + push-triggered smoke test that waits for the deploy | ✅ | 1.4.0 | `build.sh`, `.github/workflows/smoke.yml` |
| Demo | Live AI spend categoriser | ❌ | 1.0.0–1.1.0 | removed |

### Content inventory

| Type | Item | Page |
|---|---|---|
| Case study | Credit Line on UPI and credit cards | `case-studies/credit-line-on-upi.html` |
| Case study | Change requests as a revenue line | `case-studies/change-request-platform.html` |
| Case study | CampaignCrafter AI agent | `case-studies/campaigncrafter.html` |
| Case study | OAuth Atlas multi-agent prototype | `case-studies/oauth-atlas.html` |
| Case study | Lending Atlas AI assistant prototype | `case-studies/lending-atlas.html` |
| Case study | RAG chatbot | `case-studies/rag-chatbot.html` |
| Highlight | Onboarding redesign | `work.html` (card only) |
| Assignment | KoreFi: Payout Auditor | `assignments/korefi-payout-auditor.html` |
| Assignment | Volopay: Invoice Rail | `assignments/volopay-invoice-rail.html` |
| Assignment | Ola Seat | `assignments/ola-seat.html` |
| Assignment | Kalaari: investment memo | `assignments/kalaari-investment-memo.html` |
| Assignment | AxionRay: AI support ROI | `assignments/axionray-support-ai.html` |
| Research | IFC in least-developed countries | `work.html` (card) |
| Demo | CampaignCrafter video, and Campaign Crafter live at `campaign-crafter.apps.jayantgoswami.com` | `demos.html` |
| Demo | Ring Rosie, live at `ring-rosie.apps.jayantgoswami.com` | `demos.html` |
| Demo | SignalDesk, live at `signaldesk.apps.jayantgoswami.com` | `demos.html` |
| Demo | OAuth Atlas, live at `oauth-atlas.apps.jayantgoswami.com` | `demos.html`, home |
| Demo | Lending Atlas, live at `lending-atlas.apps.jayantgoswami.com` | `demos.html`, home |

## 2. Roadmap

### Now (ongoing)

- **Content cadence:** add case studies and assignments as they're completed (template:
  `case-studies/_template.html`); fill the remaining `<!-- ADD: -->` notes (CampaignCrafter metrics).
- **After the redesign:** look at the site on a real iPhone and Android phone.
- **Owner actions:** close SEC-007 (account and DNS hardening) and turn on the pre-commit hook (OPS-006).

### Next (before 3.0)

| Type | Item | Why it matters |
|---|---|---|
| Enhancement | Visual-regression screenshots in CI (baselines generated by one CI run on Linux, then committed) | Take the baselines once 2.0.0 has settled; would also catch layering bugs like BUG-004 |
| Enhancement | Weekly digest of `js.error` warnings (needs a read-only Cloudflare API token as a GitHub secret, owner) | Visitor-side errors are logged but not yet reviewed on a schedule |
| Bug fix | OPS-011: Preview environment's `SITE_URL` | Preview builds should name the real domain, like production |
| Decision | OPS-003: bot protection versus prototypes' own API calls | Blocks the 3.0 trial design |
| Enhancement | Theme picker in Campaign Crafter | New prototypes get it by default, and OAuth Atlas and Lending Atlas already have theme support |
| Enhancement | New SignalDesk preview image on Demos, once 0.3.0 is live | The current image shows the light design; 0.3.0 opens dark |
| Enhancement | Case study and demo video for Ring Rosie | The card alone does not explain the product decisions behind it |
| Enhancement | Lending Atlas demo video on its Demos card, with its own watch page (pattern from 1.11.0) | A 60-second walkthrough shows citations and refusals without using a visitor's weekly question |

### Later: 3.0 hosted prototypes with accounts and free trials

Planned as 2.0 until the redesign took that number (a redesign is a major version; D18). Scope unchanged.

Metered trials as described below and in [PROTOTYPES.md](../PROTOTYPES.md).

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Link-preview caches show old content after a change | High | Low | Content-hashed image URL; LinkedIn Post Inspector forces a refresh |
| Search or visitors react badly to the new design | Low | Medium | Same addresses, titles and content; one-step rollback to 1.12.1; watch Search Console and Web Analytics for two weeks |
| Account takeover (Cloudflare, GitHub, registrar) | Low | High | SEC-007 owner actions, 2FA |
| A prototype is down while the portfolio links to it | Low | Medium | Deploy the prototype first; the live suite probes every linked prototype after each portfolio deploy and daily |
| A paid prototype runs up AI costs | Medium (from 3.0) | High | Spend caps that fail closed, per-visitor limits, provider hard limit (rule 5) |

### Shipped

```mermaid
xychart-beta
  title "Issues fixed per release"
  x-axis ["1.6.0", "1.6.1", "1.7.0", "1.7.1", "1.7.2", "1.7.3", "1.8.0", "1.8.1", "1.9.0", "1.10.0", "1.10.1", "1.10.2", "1.10.3", "1.11.0", "1.12.0", "1.12.1", "2.0.0", "2.0.1", "2.1.0", "2.2.0", "2.3.0", "2.3.1"]
  y-axis "Issues fixed" 0 --> 22
  bar [7, 1, 4, 7, 2, 2, 8, 1, 11, 0, 1, 0, 1, 1, 4, 2, 20, 2, 0, 0, 0, 1]
```

#### v2.3.1 (2026-12-26): documents in one shared layout

Product and engineering documents have their own folder and index in every project, checked in CI. The site is unchanged.

#### v2.3.0 (2026-12-26): Ring Rosie goes live

The fifth hosted prototype, with its own card on Demos. It has no case study, video or Home card yet.

#### v2.2.0 (2026-12-26): SignalDesk goes live

The fourth hosted prototype, with its own card on Demos. It has no case study or Home card yet.

#### v2.1.0 (2026-12-24): Campaign Crafter goes live

The third hosted prototype, linked from the CampaignCrafter card and case study that were already there.

#### v2.0.1 (2026-12-24): owner feedback on the redesign

About arranged as in 1.12.1, a shorter Home, matching buttons on Demos, no Copy link, and Back leaves a case study.

#### v2.0.0 (2026-12-24): a redesign

A new design on every page, shorter pages with one figure per card, and contact, copy link, progress and shareable
filters. Content and addresses unchanged; 18 audit issues and two found by CI fixed.

#### v1.12.1 (2026-12-24): code-scanning alert 2

The preview-image script no longer decodes text by hand, and a flaky card test has more time.

#### v1.12.0 (2026-12-21): proprietary licence, prototypes first on Home

The site and repository are all rights reserved, prototypes sit right after the KPIs on Home, each
case study has its own link preview, and the open code-scanning alert is fixed.

#### v1.11.0 (2026-12-21): a watch page for the demo video

The CampaignCrafter video has its own page, so Google can index it. The other Search Console
"not indexed" reports were reviewed and are expected (retired URLs).

#### v1.10.3 (2026-12-16): card arrows open their page

Owner-reported bug: the arrow at the bottom of a card did nothing on desktop. Fixed, with a test that
clicks every card's arrow in every browser.

#### v1.10.1 (2026-12-16): Lending Atlas repositioned

Lending Atlas is presented as an AI co-pilot for lending and payments teams, with impact framed as the
outcomes it's built for, a new screenshot and the one-question weekly limit.

#### v1.10.0 (2026-12-15): Lending Atlas goes live

The second hosted prototype: cards on Home and Demos, a case study on Work, and prototype regression
tests that now run for every prototype in one list.

#### v1.9.0 (2026-12-10): presentation and supply chain

A fresh link preview, a livelier background, a fuller Demos layout, new About entries, CI actions
pinned and verified, and one error guide for the whole site.

#### v1.8.0 (2026-12-10): polish, visibility and performance

The menu works even if the script fails, visitors' JavaScript errors reach the logs, CSS and JS are
minified, Lighthouse reports upload again, the background spans the whole page, the hero label is
gone, and repository files are clean of identifying metadata.

#### v1.7.1 (2026-12-09): brand polish and test reliability

Photo favicon and one tab title, neural-network background, one card system, the first code-scanning
alert fixed, and post-deploy tests that pick the production build and wait for it to be ready.

#### v1.3.0 (2026-11-24): testing and automation foundation

All of the items below shipped. See [TESTING.md](../engineering/TESTING.md). Remaining follow-ups:
- Turn on branch protection so CI blocks merges to `main` (needs the pull-request workflow).
- Add visual-regression screenshots once the design stabilises (baselines generated in CI).

| Item | Tool | Delivered |
|---|---|---|
| Local dev with real headers + Functions | `wrangler pages dev` (HTTPS) | `npm run dev` |
| Unit tests for edge code | Vitest (plain Node; the edge code uses only Web APIs) | 70 tests (114 as of 1.4.0) |
| End-to-end tests across browsers and viewports | Playwright | 143 tests × 5 browser/device projects (160 as of 1.4.0) |
| Accessibility | `@axe-core/playwright` | 0 serious/critical on every page |
| Performance / SEO budgets | Lighthouse CI | 100/100/100/100 baseline |
| HTML and link validation | html-validate; link crawl in Playwright + build gate | Valid on all pages |
| Secret and code scanning | gitleaks, Semgrep (CI); ShellCheck | ShellCheck clean; others run in CI |
| CI pipeline | GitHub Actions | `ci.yml` on every push / PR |
| Post-deploy smoke test | GitHub Actions + `scripts/smoke.sh` | 44 live checks after each deploy and daily |

### 3.0 design: hosted prototypes with free trials

The per-prototype hosting contract (what each prototype must do to go live) is in
[PROTOTYPES.md](../PROTOTYPES.md); the site is ready for the first one as of v1.5.0.

Goal: visitors can try prototypes built with Claude Code, with **4–5 free runs**, then a paid tier.

**Architecture (proposed)**
- Each prototype runs as its own **Cloudflare Worker** on a subdomain
  (`<name>.apps.jayantgoswami.com`), isolated from the portfolio. A compromised or expensive
  prototype can't affect the main site, and the portfolio's strict CSP stays intact.
- The portfolio links to prototypes, or embeds them only after relaxing `frame-src` for that exact
  subdomain. Embedding under COEP `require-corp` requires the prototype to send
  `Cross-Origin-Resource-Policy: cross-origin`.
- A shared **gateway Worker** handles identity, trials and billing for all prototypes, so each
  prototype contains only product logic.

**Trial metering**

| Concern | Approach |
|---|---|
| Who is the visitor? | Email magic link (or "Sign in with Google") → signed, HttpOnly, SameSite=Lax session cookie on `apps.` only |
| Bots and abuse | Cloudflare **Turnstile** on sign-up and first run; WAF rate-limiting rules |
| Counting runs | **Durable Object** per user, which gives an atomic counter with no double-spend race. Mirror events to **D1** for reporting |
| Limits | 5 free runs per account; per-IP and per-device soft caps to blunt multi-account farming |
| AI costs | API keys only as Worker **secrets**; a per-run token cap; a daily global spend ceiling that fails closed |
| Model calls | Through **Cloudflare AI Gateway**, for caching, rate limiting, cost analytics and logs |

**Paid tier**
- **Stripe Checkout** (hosted, so no card data touches the site) + webhooks into the gateway Worker,
  verified with the Stripe signing secret. Credit packs or a subscription, mapped to run quotas.
- Indian tax and compliance: GST registration thresholds, invoices, and RBI e-mandate rules for
  recurring charges. Validate before launch.
- Legal pages: Terms of Use, Refund Policy, an updated Privacy Policy (accounts, payments, AI
  providers), and cookie notice for the `apps.` subdomain.

**Security additions for v3.0**
- Secrets only in Worker secrets / `.dev.vars` (already git-ignored); never in the repo.
- Separate Cloudflare API tokens per environment, scoped to the minimum.
- Stripe webhook signature verification; idempotency keys on every charge-affecting write.
- Prompt-injection and output filtering for any prototype that takes user text.
- Per-prototype threat model added to SECURITY.md before launch.
- Persistent logs (Workers Logs / Logpush) once accounts and payments exist, for audit.

**Milestones**

| Version | Scope |
|---|---|
| 3.0 | Gateway Worker, magic-link auth, Turnstile, Durable Object trial counter, first prototype live with 5 free runs |
| 3.1 | Stripe Checkout + webhooks, credit packs, usage page for visitors |
| 3.2 | Prototype catalogue on Demos with live "runs left" badges; AI Gateway cost dashboards |

### Ideas backlog

- A "Now" page or writing section (notes on AI in payments).
- Case-study PDFs generated from the HTML for offline sharing.

## 3. Decision log

Decisions and their reasons now live in [DECISIONS.md](DECISIONS.md): numbered records for the
important ones, plus the full dated log that used to be here.
