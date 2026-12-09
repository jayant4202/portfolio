# Version history

Release notes for people who visit, run or decide on jayantgoswami.com. Each version explains **why**
it shipped, **what changed for visitors**, what changed for the owner, the quality evidence behind it,
what was still open, and **how to roll it back**.

[CHANGELOG.md](../CHANGELOG.md) is the terse, line-per-change record that engineers scan; this document
is its narrative companion. Both are updated in the same commit as every release, together with
[TESTING.md](TESTING.md) (results), [ISSUES.md](ISSUES.md) and [ROADMAP.md](ROADMAP.md). The standing
rollback procedure is [ROLLBACK.md](ROLLBACK.md).

**Versioning:** semantic versioning adapted for a website (see the CHANGELOG header). Each release is
tagged `vX.Y.Z` on the deployed commit; production reports its commit at `/version.json`.

## Release index

| Version | Date | Theme | Type | Rollback to |
|---|---|---|---|---|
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

Versions before 1.7.0 are described in the [CHANGELOG](../CHANGELOG.md). Each can be restored the same way:
Cloudflare Pages → Deployments → that version's deployment → **Rollback to this deployment**
([ROLLBACK.md](ROLLBACK.md) §2). No version before 1.7.0 links to anything that deploys separately.

---

## 1.7.0 — OAuth Atlas goes live, and every deploy is tested in real browsers

**Why this release.** OAuth Atlas is the first prototype hosted on its own Worker under
`*.apps.jayantgoswami.com`, following [PROTOTYPES.md](PROTOTYPES.md), and it's being submitted for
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
