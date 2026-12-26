# Operations

## Deploy

Merge or push to `portfolio-main` (the production branch). Cloudflare Pages runs `bash build.sh` and
publishes `dist/` along with `functions/`. A failed build publishes nothing. Releases that change what
visitors see go through a release branch and pull request first (see **Release** below).

| Pages setting | Value |
|---|---|
| Build command | `bash build.sh` |
| Build output directory | `dist` |
| Root directory | *(repository root)* |
| Environment variable (Production) | `SITE_URL` = `https://jayantgoswami.com` (no trailing slash) |
| Environment variable `SKIP_DEPENDENCY_INSTALL` | **Leave unset** (and delete it if it exists). Since 1.8.0 the build minifies CSS and JavaScript with esbuild, a dev dependency, so Cloudflare must install dependencies. If it is set, the build fails with "esbuild is missing" and the previous version stays live (OPS-004) |
| Settings → Runtime → Fail open / closed | **Fail open** (static pages keep serving if the Functions quota is ever exhausted) |
| Custom domains | `jayantgoswami.com` and `www.jayantgoswami.com` (the middleware 301s `www` to the apex) |

`SITE_URL` drives canonical URLs, the sitemap, Open Graph tags, `security.txt` and the host redirect.
The build warns if it's a `*.pages.dev` address. After changing it, trigger a redeploy
(Deployments → latest → Retry deployment).

### Verify a deploy

```bash
curl -sI https://jayantgoswami.com/ | grep -iE 'content-security|strict-transport|x-request-id|server-timing'
curl -s  https://jayantgoswami.com/.well-known/security.txt
curl -s  https://jayantgoswami.com/ | grep -o '<link rel="canonical"[^>]*>'
curl -sI https://www.jayantgoswami.com/ | grep -i location    # expect 301 → https://jayantgoswami.com/
```

Then check [securityheaders.com](https://securityheaders.com) (target A+) and
[Mozilla Observatory](https://developer.mozilla.org/en-US/observatory).

## Release

0. Once per project, and after any branch rename: Pages → Settings → Build → Branch control → **Production branch** must be `portfolio-main` (OPS-012).
1. Branch: `release/vX.Y.Z-<topic>` from `portfolio-main`; run `npm run check` and `npm run lighthouse`.
2. In GitHub Desktop: commit, **Publish branch**, **Create Pull Request**. CI runs; Cloudflare builds a
   preview (Settings → Builds → Branch control must allow preview branches, and the **Preview**
   environment needs `SITE_URL` = `https://jayantgoswami.com`, like Production); `preview.yml` runs
   the smoke test and the live suite against it.
3. Merge when green. Cloudflare deploys; `smoke.yml` runs the smoke test and the live suite on production.
4. Tag `vX.Y.Z` on the merge commit; record the post-deploy results in TESTING.md.

## Rollback

The full procedure is in [ROLLBACK.md](ROLLBACK.md), and each release's plan is in
[VERSION-HISTORY.md](VERSION-HISTORY.md). Quick version: Workers & Pages → project → **Deployments** →
the last good deployment → **⋯ → Rollback to this deployment** (instant, no rebuild). Then revert the
offending commit on `portfolio-main` so the next push doesn't redeploy it.

## Testing

See [TESTING.md](TESTING.md): run `npm run check` before pushing; CI repeats it on every push. Errors and what they mean: [ERRORS.md](ERRORS.md).

## Cloudflare configuration

Some protections live in the Cloudflare dashboard rather than in code. This repository is public, so
it records **which** controls must be in place, not their exact values or how they interact with the
test setup. The owner keeps the values in the dashboard and reviews them monthly
(Security Center → Security Insights).

| Area | Required state | Why |
|---|---|---|
| Bot protection | On, with the AI crawler policy matching `robots.txt` (search and agents allowed, training disallowed) | Blocks scrapers and abusive automation |
| HTTPS | Always Use HTTPS, minimum TLS 1.2, TLS 1.3 on, Automatic HTTPS Rewrites on. Cloudflare's own HSTS setting **off** (the header comes from `_headers`; two sources conflict) | Encrypted transport everywhere |
| HSTS preload | Header includes `preload`. Submit at hstspreload.org only when every current and future subdomain will always be HTTPS; it takes months to undo | Browsers refuse plain HTTP even on the first visit |
| DNS | DNSSEC on; certificate-authority (CAA) records limited to Cloudflare's issuers; email anti-spoofing records while the domain sends no mail | Prevents DNS spoofing, rogue certificates and spoofed email |
| security.txt | If Cloudflare's Security.txt feature is used, enter the same values as `public/.well-known/security.txt` and renew both together | One contact point for researchers |
| Accounts | Hardware-key or authenticator-app 2FA on Cloudflare, GitHub and the registrar; backup codes stored offline | Account takeover is the main remaining risk for a static site |
| GitHub | Secret scanning, push protection, Dependabot alerts and code scanning on (Settings → Code security) | Catches leaked secrets and vulnerable dependencies |
| Turnstile | Not needed until the site has forms; planned for the v3.0 trial sign-up ([ROADMAP.md](../product/ROADMAP.md)) | Bot protection on the first paid action |

## Smoke test

`.github/workflows/smoke.yml` runs after every push to `portfolio-main`, daily at 08:47 IST, and on
demand (Actions → Production smoke test → Run workflow):

1. **Find the deployment.** Reads Cloudflare's check runs for the commit and picks the production
   build (not a preview build of the same commit, TEST-005). A failed production build fails here.
2. **Confirm it's the right build.** The deployment's `/version.json` must report the pushed commit
   and `"site":"https://jayantgoswami.com"`. It then waits (up to three minutes) until pages and
   functions answer correctly three rounds in a row, because a new deployment can report its commit
   before it is live everywhere (OPS-007, TEST-006).
3. **HTTP checks** (`scripts/smoke.sh`) against the deployment's own address, which serves the same
   build, headers and functions as production and is marked `noindex`. Canonical links, the sitemap
   and security.txt must still name the real domain. A failed check is retried once; passing only on
   the retry shows as a yellow warning.
4. **TLS, certificate and HTTP→HTTPS checks** against the domain itself.
5. **Live browser suite** (`tests/live/`) in real browsers.

Dashboard rules that only affect the domain (for example a WAF rule) are outside what CI can see:
run `npm run smoke` from your own machine after changing one. After a rollback in Cloudflare, the
daily run still tests the latest `portfolio-main` commit, not the rolled-back version.

`curl -s https://jayantgoswami.com/version.json` answers "what's live?" at any time.

## Recurring tasks

| When | Task |
|---|---|
| Every November | Renew `Expires` in `public/.well-known/security.txt` (and in Cloudflare's Security.txt if used) |
| Quarterly | Re-run securityheaders.com / Observatory; review Security → Events and a sample of CSP reports |
| On each resume update | Replace the PDF and keep the filename; the build re-scans it |
| On each wording or design change to the home hero | `npm run og-image`, then `npm run images`; check the result in `public/assets/img/og-image.jpg`. If `og-image-source.png` changed only by rendering noise, restore it so the live image keeps its URL. To refresh LinkedIn's cached preview, use its Post Inspector |
| On each photo update | Replace the master JPEG, run `npm run images` (photos, link preview and the tab icons), check the face crop in `scripts/make-icons.mjs` still fits, commit the outputs |
| Yearly (if PII is stored) | Rotate `PII_KEYRING` (SECURITY.md → Personal data) |
| Yearly | Review the `robots.txt` AI crawler list against Cloudflare's AI crawler directory |
| Monthly | Search Console → Pages and Videos: compare against [Search Console reports](#search-console-reports); act only on rows that aren't listed as expected |
| On each new or renamed case study | `npm run og-image` (writes its preview to `public/assets/img/og/<slug>.jpg` and updates the page's `og:image`); commit both |
| On each new demo video | Give it a watch page under `public/videos/` (copy `campaigncrafter-demo.html`), with VideoObject data and a `<video:video>` sitemap entry |

## Search Console reports

Which "not indexed" reports are expected, and which need work. Reviewed 2026-12-21 against the
Search Console exports for Pages and Videos.

| Report | URLs | Expected? | Why, and what to do |
|---|---|---|---|
| Page with redirect | Old `.html` addresses (`/work.html` and so on) | **Yes** | They 308 to the clean URL, which is the indexed one. Nothing on the site or in the sitemap links them (the build fails if anything does). Google drops them over time; no action |
| Duplicate without user-selected canonical | Old `?v=` PDF links (before 1.4.2) | **Yes, transitional** | Every `?v=` URL now answers with a canonical `Link` header to the clean PDF. After a recrawl they move to "Alternate page with proper canonical tag" |
| Alternate page with proper canonical tag | Old `?v=` resume links | **Yes, final state** | Google followed the canonical header and indexes the clean URL instead |
| Crawled - currently not indexed | Old `?v=` video links | **Yes** | Video files aren't indexed as pages; the video is indexed through its watch page |
| Video isn't on a watch page | The demo video, found on `/demos` | Fixed in 1.11.0 (SEO-005) | The video now has a watch page, `/videos/campaigncrafter-demo`. `/demos` may stay in this report because it still embeds the player; that's expected. Use **Validate fix** for the watch page only |

Owner steps after a release that changes URLs: Sitemaps → resubmit `sitemap.xml`; URL Inspection →
the new URL → Request indexing.

## Incident runbooks

**Site down or 5xx:** check [Cloudflare Status](https://www.cloudflarestatus.com). Stream logs and
filter `level == "error"`. `outcome: "error"` means both the origin and the fallback failed, which
is a platform issue. A spike in `fallback` means the middleware path is unhealthy. Roll back to
the last good deployment.

**Unexpected CSP violations from the site's own origin:** a recent change likely added inline code
or an unsafe DOM write. Roll back, then fix the code (don't loosen the CSP).

**Unknown external origin in CSP reports across many visitors:** treat it as a possible compromise.
Roll back to a known-good deployment, rotate the Cloudflare and GitHub credentials, and review
recent commits and the GitHub audit log.

**Defacement or unexpected content:** roll back immediately, then check GitHub for unauthorised
commits and Cloudflare for unknown deployments or API tokens.

**Functions quota exhausted:** with fail-open configured, pages keep serving without tracing. Check
Security → Events for a flood and add a rate-limiting rule.
