# Version history

Release notes for people who visit, run or decide on jayantgoswami.com. Each version explains **why**
it shipped, **what changed for visitors**, what changed for the owner, the quality evidence behind it,
what was still open, and **how to roll it back**.

[CHANGELOG.md](../../CHANGELOG.md) is the terse, line-per-change record that engineers scan; this document
is its narrative companion. Both are updated in the same commit as every release, together with
[TESTING.md](TESTING.md) (results), [ISSUES.md](ISSUES.md) and [ROADMAP.md](../product/ROADMAP.md). The standing
rollback procedure is [ROLLBACK.md](ROLLBACK.md).

**Versioning:** semantic versioning adapted for a website (see the CHANGELOG header). Each release is
tagged `vX.Y.Z` on the deployed commit; production reports its commit at `/version.json`.

## Release index

| Version | Date | Theme | Type | Rollback to |
|---|---|---|---|---|
| [2.3.1](#231--documents-in-one-shared-layout) | 2026-12-26 | Documents in one shared layout | Patch | 2.3.0 |
| [2.3.0](#230--ring-rosie-goes-live) | 2026-12-26 | Ring Rosie goes live | Minor | 2.2.0 |
| [2.2.0](#220--signaldesk-goes-live) | 2026-12-26 | SignalDesk goes live | Minor | 2.1.0 |
| [2.1.0](#210--campaign-crafter-goes-live) | 2026-12-24 | Campaign Crafter goes live | Minor | 2.0.1 |
| [2.0.1](#201--owner-feedback-on-the-redesign) | 2026-12-24 | Owner feedback on the redesign | Patch | 2.0.0 |
| [2.0.0](#200--a-redesign) | 2026-12-24 | A redesign | Major | 1.12.1 |
| [1.12.1](#1121--code-scanning-alert-2) | 2026-12-24 | Code-scanning alert 2 | Patch | 1.12.0 |
| [1.12.0](#1120--proprietary-licence-prototypes-first-on-home) | 2026-12-21 | Proprietary licence; prototypes first on Home; per-page previews | Minor | 1.11.0 |
| [1.11.0](#1110--a-watch-page-for-the-demo-video) | 2026-12-21 | A watch page for the demo video | Minor | 1.10.3 |
| [1.10.3](#1103--card-arrows-open-their-page) | 2026-12-16 | Card arrows open their page | Patch | 1.10.2 |
| 1.10.2 | 2026-12-16 | Docs: Lending Atlas 1.2.0 in PROTOTYPES.md | Patch | 1.10.1 |
| [1.10.1](#1101--lending-atlas-repositioned) | 2026-12-16 | Lending Atlas repositioned as an AI co-pilot | Patch | 1.10.0 |
| [1.10.0](#1100--lending-atlas-goes-live) | 2026-12-15 | Lending Atlas goes live | Minor | 1.9.0 |
| [1.9.0](#190--presentation-and-supply-chain) | 2026-12-10 | Presentation and supply chain | Minor | 1.8.1 |
| [1.8.1](#181--ci-build-gate-installs-dependencies) | 2026-12-10 | CI build gate installs dependencies | Patch | 1.8.0 |
| [1.8.0](#180--polish-visibility-and-performance) | 2026-12-10 | Polish, visibility and performance | Minor | 1.7.3 |
| [1.7.3](#173--findings-from-an-external-security-scan) | 2026-12-09 | Findings from an external security scan | Patch | 1.7.2 |
| [1.7.2](#172--ci-fixes-after-171-and-a-license) | 2026-12-09 | CI fixes after 1.7.1; license | Patch | 1.7.1 |
| [1.7.1](#171--one-identity-in-every-tab-a-calmer-background-and-one-card-system) | 2026-12-09 | One identity in every tab, a calmer background, one card system; reliable post-deploy tests | Patch | 1.7.0 |
| [1.7.0](#170--oauth-atlas-goes-live-and-every-deploy-is-tested-in-real-browsers) | 2026-12-09 | OAuth Atlas goes live; every deploy tested in real browsers | Minor | 1.6.1 |
| 1.6.1 | 2026-12-07 | Smoke test reliability | Patch | 1.6.0 |
| 1.6.0 | 2026-12-07 | Experience, resilience and error handling; issues register | Minor | 1.5.0 |
| 1.5.0 | 2026-12-05 | Google indexing, faster first paint, hardened encryption, prototype readiness | Minor | 1.4.2 |
| 1.4.2 | 2026-12-05 | One URL each for PDFs and the demo video | Patch | 1.4.1 |
| 1.4.1 | 2026-11-26 | Hotfix: unstyled render after 1.4.0 | Patch | 1.4.0 |
| 1.4.0 | 2026-11-26 | Profile icons, PII protection, speed, image loading | Minor | 1.3.0 |
| 1.3.0 | 2026-11-24 | Testing and automation foundation | Minor | 1.2.1 |
| 1.2.1 | 2026-11-24 | Security sanity pass | Patch | 1.2.0 |
| 1.2.0 | 2026-11-22 | Theme picker, edge tracing, CSP reporting, hardened headers | Minor | 1.1.0 |
| 1.1.0 | 2026-11-21 | Profile photo, result chips, animated background, CampaignCrafter case study | Minor | 1.0.0 |
| 1.0.0 | 2026-11-20 | First launch on Cloudflare Pages | Major | — |

Versions before 1.7.0 are described in the [CHANGELOG](../../CHANGELOG.md). Each can be restored the same way:
Cloudflare Pages → Deployments → that version's deployment → **Rollback to this deployment**
([ROLLBACK.md](ROLLBACK.md) §2). No version before 1.7.0 links to anything that deploys separately.

---

## 2.3.1 — Documents in one shared layout

**Why this release.** The six repositories kept the same documents in different places. They now share one layout: product and engineering
folders, each with an index.

**What changed for visitors.** Nothing.

**What changed for the owner.** Start at [docs/README.md](../README.md). [PROTOTYPES.md](../PROTOTYPES.md) kept its address and now includes
the documentation standard. `npm run check:docs` fails if a link breaks, a document is missing from its index, a record is out of order or a
release has no rollback plan.

**Optimisation (rule 17).** The README's 15-row document table became a short pointer to the index, so the list is kept once.

**Release order.** Push OAuth Atlas 1.4.2 first: the contract links to its new addresses.

**Quality.** See [TESTING.md → v2.3.1](TESTING.md#v231-2026-12-26).

**Rollback.** Return to **2.3.0** (Pages → Deployments → Rollback). Visitors see no difference. No data, secrets or settings change.

---

## 2.3.0 — Ring Rosie goes live

**Why this release.** Ring Rosie is live, and visitors need a way to find it.

**What changed for visitors**
- **Demos** opens with a Ring Rosie card: problem, solution, impact, "Try it live" and the source.
- The card says that it uses word rules, not an AI model, that calls, orders and payments are simulated, and that no real family has tested it.
- The card's one figure is sourced: 77% of US adults 65 and older have never used a chatbot ([Pew Research Center](https://www.pewresearch.org/chart/majority-of-americans-50-and-older-dont-use-chatbots/), survey of February 2026).
- **Privacy** explains when Ring Rosie uses the microphone and that the browser turns speech into text.

**What changed for the owner.** The smoke test and live suite now check a fifth prototype. No new settings: its probe address has a
default, and `RING_ROSIE_PROBE_URL` can override it. The prototype contract now requires a theme picker.

**Release order.** Ring Rosie 0.4.0 first, then this release: the card was tested against 0.4.0, which adds the theme picker.

**Optimisation (rule 17).** No new script or style; one new image (34 KB, loaded only when scrolled near). The copied card test became
one test that takes a list.

**Known gaps.** Ring Rosie has no case study, video or Home card yet.

**Quality.** See [TESTING.md → v2.3.0](TESTING.md#v230-2026-12-26).

**Rollback.** Return to **2.2.0** (Pages → Deployments → Rollback). The card disappears and Ring Rosie keeps running at its own
address. If only the prototype is broken, roll that back instead, from its own repository. No data, secrets or settings change.

---

## 2.2.0 — SignalDesk goes live

**Why this release.** SignalDesk is live, and visitors need a way to find it.

**What changed for visitors**
- **Demos** opens with a SignalDesk card: problem, solution, impact, "Try it live" and the source.
- The card says that it uses word rules, not an AI model, and that plans and checkout are simulated.
- **Privacy** explains that pasted comments stay in the browser and which anonymous counts are sent.

**What changed for the owner.** The smoke test and live suite now check a fourth prototype. No new settings: its probe address has a
default, and `SIGNALDESK_PROBE_URL` can override it.

**Tested against** SignalDesk 0.2.0.

**Optimisation (rule 17).** No new script or style; minified CSS + JS stays at 27,947 bytes. One new image (45 KB, loaded only when
scrolled near). Three copied image steps became one loop.

**Known gaps.** SignalDesk has no case study, video or Home card yet.

**Quality.** See [TESTING.md → v2.2.0](TESTING.md#v220-2026-12-26).

**Rollback.** Return to **2.1.0** (Pages → Deployments → Rollback). The card disappears and SignalDesk keeps running at its own
address. If only the prototype is broken, roll that back instead, from its own repository. No data, secrets or settings change.

---

## 2.1.0 — Campaign Crafter goes live

**Why this release.** The CampaignCrafter case study only had a video. Visitors can now use a working version.

**What changed for visitors**
- **Demos and the case study** have a "Try it live" button that opens Campaign Crafter in a new tab. The video stays.
- The text says which is which: the 65% result belongs to the original proof of concept; the live version is a rebuild that
  writes from templates, with no AI model.
- **Privacy** explains that the prototype sets no cookies and doesn't store briefs.

**What changed for the owner.** The smoke test and live suite now check a third prototype. No new settings: its probe address has a
default, and `CAMPAIGN_CRAFTER_PROBE_URL` can override it.

**Tested against** Campaign Crafter 0.1.1.

**Optimisation (rule 17).** No new script, style or image; minified CSS + JS stays at 27,947 bytes. The existing card and case study
were reused instead of adding a fourth card to Home.

**Quality.** See [TESTING.md → v2.1.0](TESTING.md#v210-2026-12-24).

**Rollback.** Return to **2.0.1** (Pages → Deployments → Rollback). The links disappear and Campaign Crafter keeps running at its own
address. If only the prototype is broken, roll that back instead, from its own repository. No data, secrets or settings change.

---

## 2.0.1 — Owner feedback on the redesign

**Why this release.** The owner used 2.0.0 on the live site and asked for five changes.

**What changed for visitors**
- **About:** Education and Skills are below the photo, and Volunteering is below Experience, as in 1.12.1. On phones they come
  before Experience, also as in 1.12.1.
- **Home** is shorter: it goes from assignments to the closing message. Experience and hobbies are on About.
- **Demos:** both live prototypes have the same pink "Try it live" button, without the "Independent" label.
- **Back works as expected.** Jumping to a section of a case study no longer adds a step to the browser's history.
- **Copy link** is gone from every page.

**What changed for the owner.** Nothing to do. The minimum TLS version was raised to 1.2 in Cloudflare; the main site and both
prototypes were checked and refuse 1.0 and 1.1.

**Known limitation.** Without JavaScript, section links still add a history step; that is the browser's own behaviour.

**Optimisation (rule 17).** Minified CSS + JS 28,389 → 27,947 bytes; the copy-link script and three unused layouts are gone.

**Quality.** See [TESTING.md → v2.0.1](TESTING.md#v201-2026-12-24).

**Rollback.** Return to **2.0.0** (Pages → Deployments → Rollback). Copy link, the Home sections and the old About order come back.
No data, secrets or addresses change. The TLS setting is in Cloudflare and stays as it is.

---

## 2.0.0 — A redesign

**Why this release.** The site had grown one section at a time: Home was over seven phone screens long, repeated projects
and figures, and ran a moving picture behind every paragraph. A recruiter should know who this is in a few seconds.

**What changed for visitors**
- **A new look with one idea:** the wicketkeeper's view of a cricket ground, at night in the dark theme and by day in the light one.
- **Shorter, clearer pages.** Cards carry one line and one figure. Home lists each project once, then Experience and hobbies.
- **Easier to use:** a contact button, Back to top, a reading progress bar, Copy link, shareable Work filters, targets of
  at least 44 px, and a phone menu that works by keyboard.
- **Same content.** Case studies, figures, addresses and downloads are unchanged. Intros are one sentence, and Lending Atlas
  is an "assistant" everywhere.

**What changed for the owner**
- One stylesheet to edit, with its scales and both themes at the top. Text sizes follow the visitor's browser setting.
- `npm run og-image` now reads the drawing from Home and the colours from the stylesheet, so previews can't drift.
- Hosted prototypes with accounts move from 2.0 to **3.0** on the roadmap (proposed; D18).

**Known limitations**
- Checked in browser engines and emulated devices, not on a physical phone or tablet, or with a screen reader.
- The GitHub and LinkedIn icons are the same drawings as before, kept by owner decision; they have not been compared with the
  companies' official downloads (LIC-002).
- TEST-011 (an intermittent WebKit test fault) appeared once in CI and passed on retry; its cause remains.

**Optimisation (rule 17).** Minified CSS + JS **34.4 → 28.4 KB (−17%)**; 8.1 KB compressed, from 9.3. Two animated pictures
(58 KB of source) are gone. Phone length at 375 px: Home −18%, Work −33%. Home's transfer grew from 26 to 117 KB because it now
shows three prototype screenshots; they load lazily, and phones don't show them. Lighthouse stays at 100 in all four categories.

**Quality.** See [TESTING.md → v2.0.0](TESTING.md#v200-2026-12-24).

**Rollback.** Return to **1.12.1** (Pages → Deployments → Rollback). The whole old design comes back at once; nothing is half
applied, because the build names every file by its content. Side effects: the new controls disappear, and shared
`/work?show=…` links still open Work, unfiltered. Apps that cached the new link previews may show them until they refresh.
No data, secrets, headers, DNS or dashboard settings change. The hosted prototypes are not affected.

---

## 1.12.1 — Code-scanning alert 2

**Why this release.** GitHub code scanning opened a second alert after 1.12.0, and the owner asked for a
fix.

**What changed for visitors.** Nothing.

**What changed for the owner**
- `npm run og-image` reads each case study's heading with the browser's HTML parser instead of
  hand-written decoding that could unescape text twice (SEC-015). Its output is byte-identical.
- The card-arrow test no longer risks a timeout on slow CI WebKit (TEST-010).

**Known limitation.** The alert page needs a GitHub sign-in, so the cause was identified from the code
added in 1.12.0. Confirm that alert 2 closes after the push.

**Still open.** Playwright's WebKit occasionally loses a page after a link click, failing a random phone
Safari test (TEST-011). The site is fine; CI retries once.

**Optimisation (rule 17).** One helper and one regex removed. Shipped CSS + JS unchanged.

**Quality.** See [TESTING.md → v1.12.1](TESTING.md#v1121-2026-12-24).

**Rollback.** Return to **1.12.0** (Pages → Deployments → Rollback). The site is identical; only the
script and test differ, and reverting them reopens the alert. No data, secrets or dashboard settings
change.

---

## 1.12.0 — Proprietary licence, prototypes first on Home

**Why this release.** Owner requests: close the open code-scanning alert, make the site and repository
not free to use or copy (as Lending Atlas), deliver the planned roadmap items, act on Cloudflare's
Security Insights report, and show prototypes earlier on Home.

**What changed for visitors**
- Home shows **See a prototype** right after the KPIs.
- A **Licence** link in every footer opens `/licence`: all rights reserved; copying or reuse needs a
  paid written licence.
- Sharing a case study shows a preview image with that case study's title, not the generic one.

**What changed for the owner**
- `LICENSE` is proprietary for the whole repository (decision D17 replaces D11). GitHub will show the
  repository's licence as "Other" instead of MIT.
- Code-scanning alert 1 is fixed in the test it came from (SEC-014); it closes when CodeQL next runs on
  the default branch.
- Cloudflare Security Insights items are owner actions in the dashboard (tracked under SEC-007; steps
  were given privately).

**Not shipped from the roadmap, and why**
- Visual-regression screenshots: baselines must be produced on CI's Linux browsers, not this Mac, or
  every run fails on font rendering. Needs one CI run to generate them; planned next.
- Weekly digest of `js.error` warnings: needs a read-only Cloudflare API token as a GitHub secret,
  which only the owner can create.
- OPS-011 (Preview `SITE_URL`) and OPS-003 (bot protection): dashboard settings and an owner decision.
- Lending Atlas demo video: recording it uses live AI questions (a paid run); waiting for approval.

**Optimisation (rule 17).** One generator now makes every preview image; no new runtime code.
Shipped CSS + JS unchanged except the footer link (no new JavaScript). The six preview images total
296 KB and are only fetched by link-preview bots.

**Quality.** See [TESTING.md → v1.12.0](TESTING.md#v1120-2026-12-21).

**Rollback.** Return to **1.11.0** (Pages → Deployments → Rollback). The site loses the `/licence`
page and footer link, the per-page preview images and the new Home order. Rolling back the site does
**not** roll back the licence in GitHub: the `LICENSE` file changes only with a commit, so revert that
file separately if needed. No data, secrets or dashboard settings change.

---

## 1.11.0 — A watch page for the demo video

**Why this release.** The owner shared Search Console exports listing five "not indexed" reports and
asked which need fixing. One did: Google won't index the CampaignCrafter video because, on `/demos`,
it's one card among several. Google indexes a video only on a page where it is the main content.

**What changed for visitors**
- A new page, **/videos/campaigncrafter-demo**: the 2-minute video at the top, a short description of
  what it shows, and links to the case study and the other demos.
- The CampaignCrafter card on Home now opens this page. Demos and the case study link to it too.

**What changed for search engines**
- VideoObject structured data on the watch page, and a `<video:video>` entry for it in the sitemap.
- Link previews of the page use the video's poster and declare the video (`og:video`).

**Reviewed, no change (expected states).** "Page with redirect" (12 old `.html` URLs, each 308 to the
clean URL), "Duplicate without user-selected canonical" (10 old `?v=` PDF links), "Alternate page with
proper canonical tag" (2 old `?v=` resume links) and "Crawled - currently not indexed" (2 old `?v=`
video links). Every one was checked live: it redirects or carries a canonical `Link` header to the
clean URL, and nothing on the site links it. See OPERATIONS.md → Search Console reports.

**Owner steps after deploy.** Search Console → Sitemaps → resubmit `sitemap.xml`; URL Inspection →
`/videos/campaigncrafter-demo` → Request indexing; Videos → "Video isn't on a watch page" → Validate
fix. Expect `/demos` to stay listed there, since it still embeds the player.

**Optimisation (rule 17).** No new JavaScript and two small CSS rules (shipped CSS + JS 34.4 KB
minified). The video stays one file at one URL; the watch page reuses it with
`preload="none"`, so nothing downloads until play.

**Quality.** See [TESTING.md → v1.11.0](TESTING.md#v1110-2026-12-21).

**Rollback.** Return to **1.10.3** (Pages → Deployments → Rollback). The watch page then answers 404
and the sitemap loses its video entry; Google drops the video from its index on the next crawl, and
the Home card goes back to linking Demos. No data, secrets or dashboard settings change. If you roll
back, remove the page in Search Console → Removals only if it was indexed and you want it gone sooner.

---

## 1.10.3 — Card arrows open their page

**Why this release.** The owner reported that clicking the arrow at the bottom of a Home prototype card
did not open Demos.

**What changed for visitors**
- The arrow on every linked card (Home and Work, desktop) now opens the card's page, like the rest of
  the card. Phones and keyboard users were never affected.

**Root cause.** A card is clickable because its title link is stretched over the whole card. The arrow
moves 4 px on hover with a CSS transform, and a transformed element is painted above positioned
siblings, so the arrow sat on top of the stretched link and swallowed the click. The full-card tests
clicked the summary text, never the arrow, so the gap wasn't caught.

**Fix.** The call to action is decoration (`aria-hidden`), so it ignores the pointer
(`.card-cta { pointer-events: none; }`); hover styling still applies through the card. New
`cards.spec.js` checks every linked card's arrow on Home and Work in all five browser projects, and was
confirmed to fail without the fix.

**1.10.2 (recorded here).** The commit titled v1.10.2 changed only PROTOTYPES.md (Lending Atlas 1.2.0).
It had no CHANGELOG entry; one is added now.

**Optimisation (rule 17).** One CSS rule, no JavaScript; shipped CSS + JS size unchanged within
rounding. The lockfile's version field, stale since 1.9.0, now matches `package.json`.

**Quality.** See [TESTING.md → v1.10.3](TESTING.md#v1103-2026-12-16).

**Rollback.** Return to **1.10.2** (Pages → Deployments → Rollback). The arrow becomes unclickable on
desktop again; nothing else changes. No data, secrets, dashboard settings or linked prototypes are
involved.

---

## 1.10.1 — Lending Atlas repositioned

**Why this release.** Lending Atlas 1.1.0 was redesigned. The owner asked for the portfolio to describe
it better: a clearer name than "RAG chatbot", impact framed as what it will do for a team rather than
test numbers, no note about live generation, and the new one-question limit.

**What changed for visitors**
- Lending Atlas is presented as **an AI co-pilot for teams building lending and payments products** on
  Home, Demos, Work and its case study, with an `AI Co-pilot` tag.
- The case study's **Expected results** section lists the outcomes it's built for, labelled as targets
  to measure with real users. A new screenshot shows the redesigned home page.
- Demos and Privacy say **one free question per visitor per week**.

**What changed for the owner**
- PROTOTYPES.md links follow Lending Atlas's new `docs/product/` and `docs/engineering/` folders.

**Release order (linked systems).** Push **Lending Atlas 1.1.0 first** (its docs move breaks the old
links, and the new copy describes 1.1.0 behaviour), then this portfolio release.

**Optimisation (rule 17).** Copy-only release: shipped CSS + JS unchanged (34.3 KB minified). The
preview image is 42 KB (was 45 KB).

**Quality.** See [TESTING.md → v1.10.1](TESTING.md#v1101-2026-12-16).

**Rollback.** Return to **1.10.0** (Pages → Deployments → Rollback). The old wording, image and "one
session" copy come back, and the Lending Atlas doc links in PROTOTYPES.md point to paths that no longer
exist (docs only; nothing visitor-facing breaks). No data, secrets or dashboard settings change.
Rolling back Lending Atlas to 1.0.x does not require rolling this back, but the "one question" copy
would then be inaccurate (1.0.x allowed 10).

---

## 1.10.0 — Lending Atlas goes live

**Why this release.** The owner asked for a second hosted prototype, Lending Atlas: a RAG assistant
for PMs, engineers, analysts and operations teams in Indian lending and payments. It needed a case
study on Work, a card on Demos and on the home page, and both sites had to keep passing their tests.

**What changed for visitors**
- **Demos:** a new first card for Lending Atlas, with a screenshot of a real cited answer, Problem /
  Solution / Impact, **Try it live ↗** (opens in a new tab) and the case study.
- **Home:** "See a prototype" now shows three cards: Lending Atlas, OAuth Atlas and CampaignCrafter.
- **Work:** a Lending Atlas case study (`/case-studies/lending-atlas`); the filters read 13 / 7 / 6.

**What changed for the owner**
- **Tests:** the prototype regression spec is now a list. Every check (cards, links open safely in a
  new tab, case-study structure, image, sitemap) runs for each prototype.
- **Live suite and CI:** each prototype can be probed on its own `workers.dev` address
  (`PROTOTYPE_PROBE_URLS`), so Bot Fight Mode on the custom domains doesn't fail the cross-site checks.
- **Register:** [PROTOTYPES.md](../PROTOTYPES.md) §6 lists Lending Atlas 1.0.0 and links its product and
  engineering docs.

**Release order (linked systems).** Deploy **Lending Atlas first** and check
`https://lending-atlas.apps.jayantgoswami.com/api/health/live`, then push this portfolio release. The
portfolio's live suite opens the prototype and fails if it isn't up yet.

**Optimisation (rule 17).** Shipped CSS + JS unchanged (34.3 KB minified): the new cards reuse the
existing card system. The home section dropped its special two-column rule for the standard grid. The
prototype spec gained coverage for a second prototype with fewer hand-written assertions (one list
drives all checks). New image: 45 KB WebP, lazy-loaded below the fold.

**Quality.** See [TESTING.md → v1.10.0](TESTING.md#v1100-2026-12-15).

**Rollback.** Two independent sides:
- **Portfolio only** (the cards or case study are wrong): return to **1.9.0** (Pages → Deployments →
  Rollback). The Lending Atlas cards, case study and sitemap entry disappear; Lending Atlas itself keeps
  running at its own address. No data, secrets or dashboard settings change in this release.
  CI workflow changes live in the repository; revert `.github/workflows/smoke.yml` and `preview.yml`
  only if you also remove the prototype.
- **Prototype only** (Lending Atlas is broken): roll back or disable it in its own repository
  ([its ROLLBACK.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/engineering/ROLLBACK.md)).
  The portfolio needs no change, but its live suite will report the prototype down until it is back,
  so if it will stay down, roll the portfolio back to 1.9.0 too.

---

## 1.9.0 — Presentation and supply chain

**Why this release.** Owner requests from 2026-12-10: a stale link preview, a background that felt
static, unused space on the Demos cards, new About entries, a line to remove on Work, a security pass
over the code and CI, and one clear, non-redundant set of documents.

**What changed for visitors**
- **Link preview:** sharing the site now shows the current headline on the site's own background,
  without the removed "Product Manager · AI-native" line (UX-011). Apps that cache previews per link
  update on their own schedule.
- **Background:** colour glows drift slowly, signals travel through the network, nodes fire, and on
  desktop a soft glow follows the pointer (UX-013). Reduced-motion settings get a still image.
- **Demos:** each card uses the full width: the screenshot or video with its buttons directly below,
  and Problem / Solution / Impact alongside (UX-012).
- **About:** two more roles (Growth Jockey, WakeInvestor) and a Volunteering & extracurriculars
  section (UX-015). **Work:** a shorter introduction (UX-014).

**What changed for the owner**
- **CI supply chain:** every action, image and downloaded tool CI runs is pinned and verified
  (SEC-013, D16). Dependabot's update PRs now change commit SHAs rather than tags.
- **Dependencies:** `npm audit` reports 0 vulnerabilities (DEP-002); the open Dependabot update was
  applied (DEP-003), so its pull request can be closed.
- **Logs:** a forged error report can no longer raise a warning (SEC-012).
- **Docs:** a new [error guide](ERRORS.md); duplicate setup, rollback and testing text replaced by
  links; DNS values and test-infrastructure details removed from public docs (DOC-002); charts of
  tests and issues per release.
- **New command:** `npm run og-image` re-renders the link preview (then `npm run images`).

**Optimisation (rule 17).** Same Lighthouse scores (100 everywhere) and blocking time (0 ms) with a
richer background, because the new motion runs on the GPU or inside one image. Shipped CSS + JS
grew by about 2 KB minified (32.2 KB to 34.3 KB) (layout, background and pointer glow). The animated SVG grew from 22 KB to
38 KB (under 4 KB compressed) and is cached for a year.

**Decisions.** D14 (layered background, replaces D13), D15 (preview image rendered from HTML), D16
(pinned CI dependencies). See [DECISIONS.md](../product/DECISIONS.md).

**Quality.** See [TESTING.md → v1.9.0](TESTING.md#v190-2026-12-10).

**Rollback.** Return to **1.8.1** (Pages → Deployments → Rollback). The old preview image, background,
Demos layout and About page come back; nothing is lost. No data, secrets or dashboard settings change
in this release. CI pins live in the repository, so a Cloudflare rollback doesn't touch them; to undo
those, revert the workflow files. Link previews already re-fetched by apps keep the new image until
they refresh again.

---

## 1.8.1 — CI build gate installs dependencies

**Why this release.** After the 1.8.0 push, one CI job ("Build gate and static checks") failed.
That job ran the build without installing dependencies, and 1.8.0's build needs esbuild. The site
itself was fine: Cloudflare installs dependencies, so 1.8.0 deployed, and its smoke test and
post-deploy browser suite passed.

**What changed.** The job installs dependencies (`npm ci`) before building. No site changes.

**What we learned.** When the build gains a dependency, check every place that runs it: CI jobs,
the pre-commit hook and Cloudflare. A clean-copy build (no `node_modules`) is now part of the check
for build changes.

**Rollback.** Not needed for the site (it's unchanged). To undo, revert `.github/workflows/ci.yml`;
the build gate would fail again.

---

## 1.8.0 — Polish, visibility and performance

**Why this release.** It completes the planned 1.8.0 scope and four owner requests:
- **Planned:** the menu survives a failed script (UX-005), visitors' errors become visible
  (OBS-001), minified assets (PERF-003) and working Lighthouse artifacts (TEST-003).
- **Owner requests:** remove the hero label, fill the empty middle of the background, scrub
  sensitive data from the repository, and fix errors and optimise performance.

**What changed for visitors**
- **Home:** the headline is now the first thing on the page; the label above it is gone. The About
  card shows the name under the photo, without the label.
- **Background:** the network spans the whole page, dimmed behind text so it stays readable.
- **Speed:** slightly faster first load, with about 13 KB less CSS and JavaScript (about 2 KB
  compressed).
- **Resilience:** if the main script is ever blocked, phone visitors still get the menu links.

**What changed for the owner**
- **Error logs:** `js.error` events in Cloudflare's logs show real visitors' script errors, each
  tied to the page view's trace ID.
- **Build:** now needs esbuild, so `SKIP_DEPENDENCY_INSTALL` must stay unset (OPS-004).
- **Lighthouse reports** are attached to every CI run again.
- **Repository scan:** no secrets. Photo and PDF metadata were removed, and two docs reworded.
  New tests keep it that way.

**Decisions.** [DECISIONS.md](../product/DECISIONS.md):
- **D12:** minify with esbuild rather than a hand-written minifier.
- **D13:** a full-page background, with the centre dimmed but not cleared.

**Quality.** See [TESTING.md → v1.8.0](TESTING.md#v180-2026-12-10).

**Rollback.** Return to **1.7.3** (Pages → Deployments → Rollback). The label and the edge-only
background come back, and error reports stop; nothing else is lost. No data, secrets or dashboard
settings change in this release. If the 1.8.0 build fails because `SKIP_DEPENDENCY_INSTALL` is set,
no rollback is needed: 1.7.3 stays live. Delete the variable and retry the deployment.

---

## 1.7.3 — Findings from an external security scan

**Why this release.** An external scan of jayantgoswami.com (urlscan.io) rated the site not
malicious, but showed that every response carried `Access-Control-Allow-Origin: *`. Cloudflare Pages
adds that header by default. It lets any website's scripts read the site's responses. The site has
no cookies or private data, so nothing sensitive was exposed, but nothing needs that permission.

**What changed for visitors.** Nothing visible.

**What changed for the owner**
- **Pages, `version.json` and `security.txt`:** the edge middleware removes the header.
- **Static files:** `_headers` replaces `*` with the site's own origin. Cloudflare documents
  overriding its default headers but not removing them. If it ever sent both values, browsers would
  reject the header, so it fails closed.
- **Checks:** the build gate fails if the two places drift apart. The production smoke test checks
  pages strictly, and reports what static files actually send.
- **Other scan findings** were triaged (SEC-010) as scanner artefacts or already-tracked owner items.
- **Code scanning alert #1** re-checked: no matching code remains.

**Known limit.** The local Cloudflare emulator adds its `*` to static files regardless of `_headers`,
so the static-file override can only be confirmed in production. The first smoke run after this
deploy records the result.

**Quality.** See [TESTING.md → v1.7.3](TESTING.md#v173-2026-12-09).

**Rollback.** Return to **1.7.2** (Pages → Deployments → Rollback). Every response goes back to
sending `Access-Control-Allow-Origin: *`. No data, secrets or dashboard settings are involved.

---

## 1.7.2 — CI fixes after 1.7.1, and a license

**Why this release.** 1.7.1 deployed correctly and its smoke test passed, but two test jobs failed on
the push, so the release wasn't verified end to end. Both failures were in the tests, not the site:
1. The post-deploy live suite stopped recognising a known, harmless analytics error. That was a
   regression introduced by 1.7.1's own code-scanning fix (TEST-007).
2. A mobile Safari test clicked a card while the page was still scrolling smoothly (TEST-008).

The repository also had no license, so its terms of reuse were unclear.

**What changed for visitors.** On phones and tablets, a card no longer shifts after it's tapped: the
hover lift now applies only with a mouse. Nothing else changes.

**What changed for the owner**
- The live suite's console filters are now a small module with unit tests built from the exact
  messages Chromium, Firefox and WebKit print, plus look-alike hosts that must never be hidden. A
  future change that breaks them fails in seconds on every push, instead of after a deploy.
- **[LICENSE](../../LICENSE)**: MIT for the code; all rights reserved for the resume, photos, documents,
  case-study text and personal details ([DECISIONS.md](../product/DECISIONS.md) D11).

**What we learned.** A security hardening change to test code (SEC-008) was checked only against
synthetic messages, and the local live run can't see Cloudflare's analytics injection, which only
happens on Cloudflare's hosts. Matchers for third-party console output are now tested against
recorded real messages.

**Quality.** See [TESTING.md → v1.7.2](TESTING.md#v172-2026-12-09).

**Rollback.** Return to **1.7.1** (Pages → Deployments → Rollback). The site would be unchanged apart
from the hover behaviour on touch screens; the post-deploy live suite would fail again (TEST-007).

---

## 1.7.1 — One identity in every tab, a calmer background, and one card system

**Why this release.** With OAuth Atlas live, recruiters and reviewers now open the portfolio alongside
a prototype, a resume and LinkedIn. In a row of tabs the site showed a long title and a generic "JG"
icon, so it didn't read as one person's brand. The old background illustration's labels showed through
behind headings, and cards on different pages put their results in different places. The post-deploy
tests also had three known reliability gaps (TEST-005, TEST-006, OPS-013), and GitHub code scanning
raised its first alert. This patch fixes all of them without changing URLs, content or security headers.

**What changed for visitors**
- **Every browser tab reads "Jayant Goswami - Product Manager" with the profile photo as its icon**, on
  every page, in Chrome, Edge, Firefox and Safari, on Windows, macOS, Android and iOS (home-screen
  bookmarks use the photo too). Tab strips truncate long titles, so narrow tabs show "Jayant Goswami".
  Link previews on LinkedIn, WhatsApp and search results keep their page-specific titles and descriptions.
- **New background:** a quiet neural-network graph along the edges of the page with slow signal pulses,
  over a faint dot grid and soft green, blue and violet light. The reading area stays clear. Visitors
  who prefer reduced motion get a still version.
- **One card design everywhere:** every card shows its type and organisation, the title, a one-line
  summary, the results in a small KPI panel, the topics, then the call to action at the bottom. Cards
  in a row line up, and a thin accent line brightens when you hover. Stats, panels and the Demos page's
  Problem / Solution / Impact tiles use the same surface, in dark and light themes.

**What changed for the owner**
- **Icons and background are generated, not hand-made:** `npm run images` also rebuilds the icons from
  the profile photo (`scripts/make-icons.mjs`); `npm run background` rebuilds the background
  (`scripts/make-background.mjs`). Replacing the photo updates the tab icon on the next deploy.
- **Post-deploy tests test the right build, once it's ready.** The smoke workflow skips preview builds
  of the same commit and checks `/version.json`'s new `site` field (TEST-005). It waits until pages and
  functions answer correctly three rounds in a row before testing (TEST-006). The live suite tolerates
  Page Shield's cancelled reports on the custom domain only, matched by exact host (OPS-013).
- **Code scanning alert #1 closed** (SEC-008): test code matched a URL by substring; it now parses URLs.
- **Documentation:** new [DECISIONS.md](../product/DECISIONS.md) (numbered decision records, same format as the
  prototype repositories; the decision log moved there from ROADMAP.md). [PROTOTYPES.md](../PROTOTYPES.md)
  §6 is a register of hosted prototypes that links to OAuth Atlas's own architecture, verification,
  testing and rollback documents rather than copying them.

**Decision for the owner to know about (SEO-004, accepted).** One title on every page means Google may
show the same title for several pages in search results; it often builds titles from page headings
anyway. Page-specific `og:title` and descriptions are kept. If Search Console shows clicks dropping on
case-study pages, restoring per-page titles is a one-line change per page ([DECISIONS.md](../product/DECISIONS.md) D7).

**Security and privacy.** No new requests, hosts, scripts or headers. The icons and background are
same-origin images allowed by the existing CSP (`img-src 'self'`). `/favicon.ico` bypasses the edge
functions like other static files. Tested against OAuth Atlas 1.3.1.

**Quality.** Unit 135/135; end-to-end 239 passed, 0 failed across 5 browser projects (including the new
tab-identity tests); live suite against the release build 122 passed, 0 failed in 6 profiles plus a slow
network; build gate and HTML validation pass. Details: [TESTING.md → v1.7.1](TESTING.md#v171-2026-12-09).

**Known issues at release.** OPS-003 and OPS-011 (owner decisions), OPS-008 (accepted), SEO-004
(accepted), and the 1.8.0 scope: UX-005, OBS-001, PERF-003, TEST-003.

**Rollback.** Return to **1.7.0** (Pages → Deployments → the 1.7.0 production deployment → Rollback),
then revert the 1.7.1 commit on `portfolio-main` in GitHub Desktop. Effects: old titles, "JG" icon,
old background and card styles return; browsers may keep showing the photo icon for a few days
because they cache favicons. The scheduled smoke test would again risk testing a preview build
(TEST-005). OAuth Atlas is unaffected.

---

## 1.7.0 — OAuth Atlas goes live, and every deploy is tested in real browsers

**Why this release.** OAuth Atlas is the first prototype hosted on its own Worker under
`*.apps.jayantgoswami.com`, following [PROTOTYPES.md](../PROTOTYPES.md), and it's being submitted for
review. Visitors need to find it from the home page, the Work tab and the Demos tab, read how it was
built, and try it. Linking a second site raises the bar on testing: a change to either site must not
break the other, and the deployed sites (not only the local build) must work in every browser, on every
device and on slow networks.

**What changed for visitors**
- **Work → OAuth Atlas case study** ([/case-studies/oauth-atlas](https://jayantgoswami.com/case-studies/oauth-atlas)):
  problem, approach (maker–checker agents, enforced evidence labels, humans in charge of irreversible
  steps, bounded cost), solution with a screenshot, results and lessons, plus *Try it live* and the
  source on GitHub. The Work filter now counts 12 items (6 case studies).
- **Demos → OAuth Atlas card**, structured like CampaignCrafter's: type, organisation, title, media
  (a screenshot that opens the live prototype), Problem / Solution / Impact, *Try it live ↗* and the
  case study.
- **Home → See a prototype** now shows OAuth Atlas and CampaignCrafter side by side (stacked on phones),
  with an *All demos* link.
- Links to the prototype open in a new tab with `noopener noreferrer`, so it can't reach back into
  the portfolio tab.

**What changed for the owner**
- **Live browser suite after every deploy** (`tests/live/`, `npm run test:live`): every page in
  Chromium, Firefox, WebKit, iPad, Pixel 7 and iPhone 14, plus a throttled slow-mobile network. It
  checks rendering, console and CSP errors, overflow, identical header and footer, light theme, card
  alignment, security headers, private files, the outbound-link allow-list, axe, and that every linked
  prototype is up with secure headers. It runs after the smoke test in `smoke.yml`, and against pull
  request previews in the new `preview.yml`.
- **Fixed: production deploys had stopped.** Cloudflare's production branch was still `main` after the GitHub
  branch was renamed to `portfolio-main`, so pushes only built previews (OPS-012). The owner set it to
  `portfolio-main` in the dashboard before this release; the release steps now check it.
- **Fixed: CI and the smoke test stopped running on pushes** after the default branch became
  `portfolio-main`, because both workflows still listened to `main` (OPS-009). Both now listen to
  `portfolio-main`.
- **Release branch and preview testing:** this release was prepared on `release/v1.7.0-oauth-atlas`; a
  pull request runs CI and, if Cloudflare builds a preview of the branch, the smoke test and the live
  suite against that preview before anything reaches production.
- **[ROLLBACK.md](ROLLBACK.md)** and this version history are new; from now on every release documents
  its rollback.
- Build allow-list: `https://github.com/jayant4202/oauth-atlas` added (the case study links to the
  source). Prototype hosts on `*.apps.jayantgoswami.com` were already allowed.
- New image `oauth-atlas-preview.webp` (42 KB), generated by `npm run images` from
  `assets-src/oauth-atlas-source.png`.
- No header, CSP, Functions or dependency changes.

**Security and privacy.** No new third-party requests: the screenshot is a local image, and the
prototype is only linked (not embedded), so `frame-src 'none'` and COEP stay as they are. The live
suite found that on the custom domain Cloudflare injects a per-request bot-detection script that the
strict CSP blocks; this already happened before this release, has no visible effect and is accepted
(OPS-008). OAuth Atlas sets no cookies and collects only what its own privacy disclosure states.

**Quality.** Unit 135/135; end-to-end 224 passed, 0 failed across 5 browser projects (35 new
OAuth Atlas regression runs); HTML valid; Lighthouse 100 in every category on all 6 audited pages,
including the new case study, CLS 0; live suite 122 passed, 0 failed against the release build in 6
profiles plus a slow network; against current production it passes every existing page and fails only
on the content this release adds, as expected. Details: [TESTING.md → v1.7.0](TESTING.md#v170-2026-12-09).

**Known issues at release.** OPS-003 (Bot Fight Mode may challenge some visitors of the prototype; owner
decision), OPS-008 (accepted), OPS-011 (Preview environment `SITE_URL`, owner action), and the open items carried to 1.8.0 (UX-005, OBS-001, PERF-003,
TEST-003).

**Rollback.** Return to **1.6.1** (Pages → Deployments → the 1.6.1 production deployment → Rollback),
then revert the 1.7.0 merge commit on `portfolio-main` in GitHub Desktop. Effects: the case study,
demo card and home card disappear and `/case-studies/oauth-atlas` returns 404; the workflow trigger fix
stays only until the revert is pushed, and the revert brings back OPS-009 (re-apply the trigger change in
the fix release). Dashboard changes made for this release (production branch `portfolio-main`, Preview `SITE_URL`) are not undone by a rollback and should stay. OAuth Atlas itself keeps running; roll it back separately only if it's the problem
([ROLLBACK.md](ROLLBACK.md) §4).
