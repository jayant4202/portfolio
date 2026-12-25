# Rollback plan

Every release has a rollback plan. This document is the standing procedure; each version's entry in
[VERSION-HISTORY.md](VERSION-HISTORY.md) adds a **Rollback** section that names the version to return
to and anything the rollback does *not* undo. Both are updated in the same commit as the release.

The portfolio is static (Cloudflare Pages) with small edge Functions and no database, so a rollback is
fast and complete for everything except dashboard settings and hosted prototypes, which deploy
separately (§4).

## 1. When to roll back

| Signal | Where you see it | Decision |
|---|---|---|
| Smoke test fails on a core check (pages, headers, TLS, redirects, private files) | GitHub → Actions → *Production smoke test* → job *smoke* | Roll back unless the failure is the test, not the site |
| Live browser suite fails on a page or browser that passed before | Same workflow → job *Live browser suite (post-deploy)* | Roll back if visitors are affected; otherwise fix forward within the day |
| Site unstyled, broken or blank in a browser | Visitor report, your own check | Roll back |
| Security regression (missing header, weaker CSP, unexpected outbound link) | Smoke test, live suite, securityheaders.com | Roll back |
| A linked prototype is down or broken | Live suite → *hosted prototypes*; the prototype's own smoke test | Roll back **the prototype** in its own repo (its ROLLBACK.md). If it can't be fixed quickly, roll back the portfolio to hide its cards |

Target: a decision within 15 minutes of a failed check and the site restored within 5 minutes of it.

## 2. Roll back the site

**Fastest, no rebuild (about 1 minute):** Cloudflare dashboard → **Workers & Pages → the portfolio
project → Deployments** → the last good production deployment → **⋯ → Rollback to this deployment**.
Pages, headers, Functions and assets all return to that build at once.

**Make it stick:** Cloudflare redeploys whatever is on `portfolio-main` at the next push, so revert the
release there too. In GitHub Desktop: **History → right-click the release commit (or the merge commit of
its pull request) → Revert changes in commit → Push origin**.

**A release that hasn't been merged yet** (still on its branch or pull request) needs no rollback: close
the pull request or keep fixing on the branch. Production never saw it.

**Current release (2.1.0):** return to **2.0.1** to remove the Campaign Crafter links, or to **1.12.1** to undo the whole redesign. No data or settings change either way.
Details: [VERSION-HISTORY.md](VERSION-HISTORY.md#201--owner-feedback-on-the-redesign).

## 3. What a rollback does not undo

- **Dashboard settings** (custom domains, Bot Fight Mode, Web Analytics, environment variables such as
  `SITE_URL`, build settings, cache rules) aren't part of a deployment. Reverse them by hand; every change
  to them is recorded in [OPERATIONS.md](OPERATIONS.md).
- **Cloudflare's cache** can hold an old copy of a page for up to a day. Content-hashed assets make this
  safe; if a page must change at once, use **Caching → Purge Everything**.
- **Search engines** keep pages they've already indexed; a removed page drops out after its 404 is seen.

## 4. Hosted prototypes

Prototypes such as OAuth Atlas run on their own Workers and are released from their own repositories.
Rolling back the portfolio doesn't roll back a prototype, and the reverse is also true.

| Situation | What to do |
|---|---|
| The prototype is broken, the portfolio is fine | Roll back the prototype (`oauth-atlas/docs/ROLLBACK.md`) |
| The prototype must be taken offline | Use the prototype's kill switch or roll it back; if it will be down for long, roll back the portfolio release that links to it, or remove its cards in a patch release |
| The portfolio release is broken, the prototype is fine | Roll back the portfolio only |

## 5. Verify the rollback

1. `curl -s https://jayantgoswami.com/version.json` shows the commit you rolled back to.
2. GitHub → Actions → *Production smoke test* → **Run workflow** (runs the smoke test and the live suite).
3. Open the home page, a case study and the demos page on a phone and on a desktop browser.

## 6. Record it

- [ISSUES.md](ISSUES.md): the incident (what failed, impact, time to restore, root cause when known).
- [VERSION-HISTORY.md](VERSION-HISTORY.md): mark the version **Rolled back** in the release index.
- [CHANGELOG.md](../CHANGELOG.md): note the rollback under *Unreleased*; the fix ships as the next patch.
