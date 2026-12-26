# Security

## Reporting a vulnerability

Please report security issues privately via a direct message on
[LinkedIn](https://www.linkedin.com/in/jayant-goswami/). Do not open a public issue. Expect an
acknowledgement within 3 working days and a fix or a reasoned decision within 14 days. This is a
personal site with no bug bounty, but valid reports are credited on request.

In scope: jayantgoswami.com and this repository. Out of scope: volumetric DoS, findings that need a
compromised device or browser, missing headers on third-party domains, and reports produced only by
automated scanners without a demonstrated impact.

The machine-readable contact is published at `/.well-known/security.txt` (RFC 9116).

## Known issues

Open and fixed issues, with severity, status and target release, are tracked in
[docs/engineering/ISSUES.md](docs/engineering/ISSUES.md). Open weaknesses in account or DNS configuration are listed there
without details until they're fixed.

## Threat model

The site has no accounts, forms, database, cookies or secrets, so the main risks are about integrity
and reputation, not data theft:

| Threat | Primary controls |
|---|---|
| Script injection / XSS | No inline code; CSP `script-src 'self'`; Trusted Types; no `innerHTML`; build bans inline handlers |
| Tampered or substituted assets | SRI on every script and stylesheet; content-fingerprinted URLs; CORP `same-origin` |
| Clickjacking, framing | `frame-ancestors 'none'`, `X-Frame-Options: DENY` |
| Cross-origin leaks (Spectre-class) | COOP `same-origin`, COEP `require-corp`, CORP `same-origin`, `Origin-Agent-Cluster` |
| Visitors redirected to a malicious site | Build-time outbound-link allow-list; no meta refresh; `form-action 'none'`; `rel="noopener"` enforced |
| A linked prototype abused to reach back into the portfolio tab (reverse tabnabbing) | Prototype links open in a new tab with `noopener noreferrer`; prototypes run on separate Workers and are linked, never embedded (`frame-src 'none'`); checked by `prototypes.spec.js` and the live suite (`window.opener` is null) |
| Malicious downloads | Build rejects PDFs with JavaScript, launch actions, embedded files, XFA or unsafe link schemes |
| Downgrade / MITM | HSTS (2 years, subdomains); `upgrade-insecure-requests`; Cloudflare-managed TLS |
| Supply-chain compromise | No runtime dependencies; one pinned build tool (esbuild); CI actions pinned to commit SHAs, the Semgrep image by digest, and the gitleaks binary verified by SHA-256 (SEC-013); dev tools pinned exactly; `npm audit` at zero; Dependabot weekly. The only third-party origin in the browser is Cloudflare Web Analytics |
| Abuse of the report endpoint | POST only, content-type allow-list, 16 KB cap, 20 reports per request, rate limiting, no storage; a report counts as the site's own only with a same-origin `Origin` header (SEC-012) |
| Secret leakage | No secrets exist; `.env`, key and certificate files are blocked from the output and git-ignored |
| Bots, scrapers, AI training crawlers | Cloudflare Bot Fight Mode, AI Labyrinth, AI crawler policy, `robots.txt` opt-out |
| Domain / email spoofing | DNSSEC, CAA, SPF/DMARC/null MX (see [docs/engineering/OPERATIONS.md](docs/engineering/OPERATIONS.md#cloudflare-configuration)) |

## Controls in detail

### Response headers

Defined in `public/_headers` for static responses, and mirrored in `lib/edge/security-headers.js`
for responses that pass through Pages Functions. Cloudflare does not apply `_headers` to Functions
responses, so the middleware adds any missing header. The build fails if the two copies differ.

| Header | Value (abridged) | Purpose |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'`; no inline script or style; scripts only from the site and `static.cloudflareinsights.com`; analytics beacons only to the site itself (`/cdn-cgi/rum`) and `cloudflareinsights.com`; `frame-src`, `worker-src`, `object-src`, `form-action` are `'none'`; `require-trusted-types-for 'script'`; `trusted-types 'none'` | Only the site's own files can run or load; DOM XSS sinks are locked |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | Forces HTTPS for 2 years |
| `Access-Control-Allow-Origin` | Removed from pages and edge responses; pinned to the site's own origin for static files | Other sites' scripts can't read responses (SEC-009). Cloudflare Pages adds `*` by default |
| `Cross-Origin-Opener-Policy` / `-Embedder-Policy` / `-Resource-Policy` | `same-origin` / `require-corp` / `same-origin` | Cross-origin isolation |
| `Permissions-Policy` | Every powerful feature disabled except fullscreen and autoplay for the site itself | Least privilege |
| `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Permitted-Cross-Domain-Policies`, `Origin-Agent-Cluster` | Standard hardening | Defence in depth for older browsers |
| `Reporting-Endpoints` + CSP `report-to` / `report-uri` | `/api/report` | Browsers report CSP violations, tagged with the page's trace ID |

PDFs under `/assets/docs/` and the resume drop the page CSP so the browser's built-in PDF viewer
works. The resume is served with `Content-Disposition: attachment`.

**Cached assets and header changes:** Cloudflare caches assets with the headers they had when first
cached. The build therefore includes `_headers` in every content hash (`/assets/h/<name>.<hash>.<ext>`),
so changing a header changes every asset URL and no stale headers survive a deploy.

The HSTS header carries `preload`, but the domain has deliberately not been submitted to the
browsers' preload list (SEC-006): inclusion is hard to reverse and commits every future subdomain
to HTTPS. Revisit once the domain setup is final.

### Edge code

`functions/_middleware.js` and `functions/api/report.js` hold no secrets, make no outbound network
calls (build-enforced), and log no IP addresses, query strings or bodies. The middleware fails open:
if anything inside it errors, the visitor is served straight from the asset store. Static assets
(`/assets/*`) bypass Functions entirely via `_routes.json`.

### Personal data (PII)

**Inventory (reviewed 2026-11-26):**

| Where | Personal data | Status |
|---|---|---|
| Pages, scripts, edge code, docs | Name, job history, LinkedIn and GitHub URLs (all public by design) | No email, phone or address anywhere in source |
| `public/assets/Jayant-Goswami-Resume.pdf` | Personal email and phone number | Public by design, kept public by the owner (decision 2026-11-26): it is a resume for recruiters |
| Assignment PDFs | None found | Scanned during the 1.4.0 review |
| Git history (all commits) | Commit author is GitHub's private `noreply` address | No spreadsheets, keys or env files ever committed |
| Request logs | None: no IPs, cookies, bodies or query strings | Plus automatic redaction (below) |
| Rate limiter (`/api/report`) | Visitor IP, used only as a counter key | IP is replaced by an HMAC pseudonym before use; raw IP never stored, even in memory |

**Protection layer: `lib/edge/pii.js`.**

| Tool | Guarantee | Used for |
|---|---|---|
| `redactPII` / `redactDeep` | Strips emails, phone numbers and IPv4/IPv6 addresses from text | Every log line (applied inside `log()`), as a last line of defence |
| `pseudonymize` | One-way HMAC-SHA-256 with a random per-isolate key; not reversible, not linkable across isolates | Rate-limit keys |
| `encryptPII` / `decryptPII` | AES-256-GCM authenticated encryption, random 96-bit IV per value; the token version, key id and purpose label are authenticated as associated data, so a token can't be re-labelled, downgraded or pointed at another key; versioned tokens `pii.v1.<kid>.<iv>.<ct>`; multi-key rotation; fails closed, and every malformed token is a `PIIDecryptError` | **Required for any PII that is stored**, starting with trial accounts in roadmap v2.0 |

The site stores no PII today, so no encryption key is configured yet. When a feature first needs
to store personal data:

1. Generate a key: `openssl rand -base64 32`
2. Store it as an encrypted Cloudflare secret, never in the repo:
   `npx wrangler pages secret put PII_KEYRING` with the value `{"current":"k1","keys":{"k1":"<key>"}}`
3. In code: `const kr = await loadKeyring(env); const token = await encryptPII(email, kr, "trial:email");`
   Store only `token`. To look records up by email, store `pseudonymize(email, <a separate HMAC key>)`
   alongside it.
4. **Rotate yearly or after any suspected exposure:** add `k2`, set `"current":"k2"`, redeploy.
   Old values stay readable. Re-encrypt them, then remove `k1`.

### Build-time gate

See the table in the [README](README.md#the-build-is-the-release-gate). Every rule there is a
security control: a change that violates one cannot be deployed.

### CI supply chain

Every third-party component CI runs is pinned to content that can't change under it (D16):
GitHub Actions by commit SHA, the Semgrep container by image digest, and the gitleaks download by its
published SHA-256, checked before it runs. Checkouts don't leave the job token on disk, and workflow
values reach shell commands as environment variables, never pasted into the script. Dependabot
proposes updates to every pin weekly; CI must pass before one is merged.

### Code scanning

GitHub code scanning analyses all JavaScript in the repository, including tests and workflow
helpers, alongside Semgrep and gitleaks in CI. Each alert is triaged into
[docs/engineering/ISSUES.md](docs/engineering/ISSUES.md) as a `SEC` item and fixed in the next release, even when only test
code is affected, so the alert list stays at zero and a new alert stands out. The first alert
(SEC-008, fixed in 1.7.1) was a URL check by substring in the live suite. URLs are now matched by
parsed scheme, exact host and path. Alert 1 (SEC-014, fixed in 1.12.0) was a regex that pulled an
inline `<script>` out of the HTML in a test; tests now read scripts from the browser's parsed page,
never with a regex over markup. Alert 2 (SEC-015, fixed in 1.12.1) was hand-written entity decoding in
the preview-image script that could unescape text twice; the browser's parser now does it.

### Published files

Photos are published without EXIF, XMP or IPTC metadata (location, camera, software), and PDFs
without local paths or tool identifiers in their metadata. `tests/unit/assets.test.js` enforces both;
`scripts/strip-metadata.mjs` removes photo metadata without re-encoding. Browser error reports
(OBS-001) carry no query strings, stack traces or cookies, and pass through the same size caps,
rate limits and personal-data redaction as CSP reports.

### External scans

After a release that changes headers, scan the live site with an external scanner (for example
urlscan.io, Mozilla Observatory or securityheaders.com) and triage every finding into
[docs/engineering/ISSUES.md](docs/engineering/ISSUES.md): fixed, accepted with a reason, or owner action. The 2026-12-09
urlscan.io scan led to SEC-009 (fixed in 1.7.3) and SEC-010 (accepted; scanner artefacts).

## Cloudflare account settings

These live in the Cloudflare dashboard, not in this repository. The checklist and click paths are
in [docs/engineering/OPERATIONS.md](docs/engineering/OPERATIONS.md#cloudflare-configuration). In short:

- **Bot Fight Mode:** on. JavaScript Detections injects an inline script, which this CSP blocks by
  design. Expect occasional `script-src-elem` reports from `/cdn-cgi/`. Bot Fight Mode still works
  without it.
- **AI Labyrinth:** on. **AI Crawler policy:** Search and Agents allowed; Training disallowed and
  blocked.
- **SSL/TLS:** Always Use HTTPS, minimum TLS 1.2, TLS 1.3 on.
- **DNS:** DNSSEC on, CAA records, and email anti-spoofing records.
- **Accounts:** hardware-key or app-based 2FA on Cloudflare, GitHub and the registrar.
