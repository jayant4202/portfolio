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

See [TESTING.md](TESTING.md). In short: run `npm run check` before pushing; GitHub Actions runs
the same suite on every push, and `smoke.yml` checks the live site after each deploy.

After deploying, use a **preview deployment** (any non-`main` branch) to confirm headers and
Functions behaviour on real Cloudflare infrastructure. Preview hosts are automatically `noindex`.

## Cloudflare configuration

Dashboard settings that complement the code. Paths are as of November 2026; Cloudflare reorganises
menus periodically.

### Bots and AI crawlers (Security → Settings, filter "Bot traffic")

| Setting | Value | Notes |
|---|---|---|
| Bot Fight Mode | **On** | Can't be bypassed with WAF skip rules. Its JavaScript Detections inline script is blocked by our CSP, which is expected and harmless |
| AI Labyrinth | **On** | Serves decoy pages to crawlers that ignore `robots.txt`. It never blocks or challenges real visitors |
| AI Crawler and Agent access policies | Search: **Allow** · Agents: **Allow** · Training: **Disallow** (+ Bot Preference Sync) | Matches `robots.txt`: be findable in AI search, not used for model training |

### Security.txt (Security → Settings, filter "Web application exploits")

The site already serves `/.well-known/security.txt` from the repository, which is version-controlled
and fingerprinted into the build. Cloudflare's insight checks its own dashboard feature. To clear it,
enter the same values there: Contact = the LinkedIn URL, Expires = the date in the file, Preferred
languages = `en`, Canonical = `https://jayantgoswami.com/.well-known/security.txt`. Keep both in sync
when renewing.

### SSL/TLS

- Edge Certificates: **Always Use HTTPS** on, **Minimum TLS version 1.2**, **TLS 1.3** on,
  **Automatic HTTPS Rewrites** on.
- HSTS preload: the header includes `preload`. To join browsers' built-in HTTPS list, submit the
  domain at https://hstspreload.org. It applies to **every** subdomain (including future prototypes)
  and takes months to undo, so submit only once you're sure everything will always be HTTPS.
- Leave Cloudflare's HSTS setting off: the header comes from `_headers`, and two sources would
  conflict.

### DNS (DNS → Records / Settings)

| Record | Value | Why |
|---|---|---|
| DNSSEC | **Enable**, then add the DS record at the registrar (automatic if the registrar is Cloudflare) | Prevents DNS spoofing |
| `CAA` `jayantgoswami.com` | `0 issue "letsencrypt.org"`, `0 issue "pki.goog"`, `0 issue "ssl.com"`, `0 iodef "mailto:…"` optional | Only Cloudflare's certificate authorities may issue certificates |
| `TXT` `jayantgoswami.com` | `v=spf1 -all` | **Only if no email is sent from this domain:** blocks spoofed mail |
| `TXT` `_dmarc` | `v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s` | Same condition |
| `MX` `jayantgoswami.com` | `0 .` (null MX) | Same condition |

If you later set up email on the domain, replace the SPF, DMARC and MX records with your provider's.

### Accounts

Use 2FA (security key or authenticator app) on Cloudflare, GitHub and the domain registrar. On
Cloudflare: profile icon → **Profile → Authentication → Two-Factor Authentication**; save the backup
codes somewhere offline. Review Security Center → Security Insights monthly.

### Turnstile

Not needed yet: the site has no forms. The "No Turnstile enabled" insight can be archived (Security
Center → Security Insights → the insight → Archive). Turnstile is planned for the v2.0 trial
sign-up; see [ROADMAP.md](ROADMAP.md). Enable
GitHub's secret scanning and Dependabot alerts on the repository (Settings → Code security).

## Smoke test and bot protection

`.github/workflows/smoke.yml` runs `scripts/smoke.sh` after every push to `portfolio-main`, daily at
08:47 IST, and on demand (Actions → Production smoke test → Run workflow). Each failed check appears as
an annotation on the run. The live browser suite runs after it.

**Why it doesn't test jayantgoswami.com directly.** Cloudflare Bot Fight Mode challenges GitHub's
runners as bots (confirmed 2026-12-05), and on the free plan it can't be bypassed with WAF skip
rules. `portfolio-jg.pages.dev` redirects to the domain, so it can't be used either. So the workflow:

1. Reads the commit's **Cloudflare Pages** check runs (posted by Cloudflare's GitHub app) and picks the
   **production** build. A commit merged from a release branch also has a preview build, and only
   preview check runs list a "Branch Preview URL" (TEST-005). The link ends in
   `/pages/view/<project>/<deployment id>`. If the production build failed, the run fails here.
2. Derives that deployment's own address, `https://<first 8 characters of the id>.portfolio-jg.pages.dev`,
   and confirms its `/version.json` reports the commit **and** `"site":"https://jayantgoswami.com"`
   (a preview build reports the Preview `SITE_URL` and fails with a clear message). It is the same
   build, headers and functions as production, but `pages.dev` isn't in your Cloudflare zone, so Bot
   Fight Mode doesn't apply. The middleware marks it `noindex`, so search engines ignore it.
   It then waits (up to three minutes) until `/`, a case study, security.txt and the three
   function-backed endpoints answer correctly three rounds in a row. A new deployment can report its
   commit before its functions (seconds, OPS-007) and its pages (about a minute, TEST-006) are live
   everywhere.
3. Runs the HTTP checks against it with `SITE_HOST=jayantgoswami.com`, so canonical links, the
   sitemap and security.txt must still name the real domain. A check that fails is retried
   once after 5 seconds; passing only on the retry shows as a yellow warning. Status checks print the
   codes received, for example `POST / → 405 (got 502, then 502)`.
4. Runs TLS, certificate and http→https checks against jayantgoswami.com. If Cloudflare challenges
   one of these, it shows as a yellow warning, not a failure.

What it can't see: domain-level dashboard settings reached over HTTP (for example a WAF rule that
breaks pages). For those, run `npm run smoke` from your Mac, which tests the domain itself. The
daily run tests the latest `portfolio-main` commit's deployment, so after a rollback in Cloudflare it
tests `portfolio-main`, not the rolled-back version.

If the project is renamed in Cloudflare, nothing needs changing: the name comes from the check run.

`version.json` also answers "what's live?" at any time:
`curl -s https://jayantgoswami.com/version.json`

## Recurring tasks

| When | Task |
|---|---|
| Every November | Renew `Expires` in `public/.well-known/security.txt` (and in Cloudflare's Security.txt if used) |
| Quarterly | Re-run securityheaders.com / Observatory; review Security → Events and a sample of CSP reports |
| On each resume update | Replace the PDF and keep the filename; the build re-scans it |
| On each photo update | Replace the master JPEG, run `npm run images` (photos, link preview and the tab icons), check the face crop in `scripts/make-icons.mjs` still fits, commit the outputs |
| Yearly (if PII is stored) | Rotate `PII_KEYRING` (SECURITY.md → Personal data) |
| Yearly | Review the `robots.txt` AI crawler list against Cloudflare's AI crawler directory |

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
Security → Events for a bot flood and tighten bot settings or add a rate-limiting rule.
