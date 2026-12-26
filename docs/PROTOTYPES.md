# Hosting a prototype on jayantgoswami.com

The contract between the portfolio and any prototype built for it. Give this file to the Claude Code
session that builds the prototype. The longer-term plan (accounts, free-trial metering, payments) is
in [ROADMAP.md → hosted prototypes](product/ROADMAP.md); this file covers what has to be true for **one
prototype** to go live safely.

**Live prototypes:** OAuth Atlas, Lending Atlas, Campaign Crafter, SignalDesk and Ring Rosie, listed in the [register](#6-hosted-prototypes-register).
All are shown by link-out (§3). The portfolio's live suite probes them after every deploy.

## 1. Where it runs

| Piece | Where | Why |
|---|---|---|
| Portfolio (this repo, static) | `jayantgoswami.com`, Cloudflare Pages | Unchanged. Links to the prototype; never runs its code |
| Prototype | `<name>.apps.jayantgoswami.com`, its own **Cloudflare Worker** | Isolated: its bugs, costs and secrets can't reach the portfolio, and the portfolio's strict CSP stays intact |
| Prototype source | Its own folder `prototypes/<name>/` in this repo, with its own `wrangler.jsonc` (or its own repo) | Deployed separately from the portfolio, so a prototype deploy can never break the site |

Names are lowercase letters, digits and hyphens (`campaign-crafter`). The portfolio already allows
links to `https://<name>.apps.jayantgoswami.com` (build allow-list and the prototype viewer in
`main.js`). Any other host still fails the build.

## 2. Requirements for the prototype

**Security headers.** Send at least these on every response:

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Cross-Origin-Opener-Policy: same-origin
```

Tighten the CSP to what the prototype actually loads. `lib/edge/security-headers.js` is the
portfolio's full set, a good starting point.

**Secrets.** API keys (Anthropic, OpenAI and so on) live only in Worker secrets
(`wrangler secret put`), or in `.dev.vars` locally, which is git-ignored. Never put them in the
repository, the front-end, or logs. The browser talks to the Worker; the Worker talks to the model.

**Cost and abuse limits, from day one, even before accounts exist:**
- A per-request cap on input size and model output tokens.
- A daily spend ceiling that **fails closed**: when it's reached, the prototype says "come back
  tomorrow" instead of calling the model.
- Rate limiting per visitor. Pseudonymise IPs with `pseudonymize()` from `lib/edge/pii.js`; never
  store raw IPs.
- Cloudflare **Turnstile** on the first action that costs money.

**Personal data.** If the prototype stores anything personal (emails for a trial, for example),
encrypt it with `encryptPII()` from `lib/edge/pii.js`, using its own purpose label such as
`"<name>:email"` and a `PII_KEYRING` secret on that Worker. See SECURITY.md → "Personal data" for key
generation and rotation. Log through `log()` from `lib/edge/trace.js`, which redacts PII.

**User-entered text.** Treat everything a visitor types as untrusted: cap its length, and never let
model output run as code or HTML (insert it as text, not `innerHTML`). Write a short threat model in
SECURITY.md before launch.

**Theme picker, by default.** Every prototype opens dark and offers Dark, Light and System, like the portfolio:
- One icon button in the header opens a menu with the three choices. It works from the keyboard and its label names the current theme.
- The choice is saved in `localStorage` under `theme` and applied before the page is drawn, so the wrong theme never flashes. Each prototype has its own address, so it doesn't share the portfolio's choice.
- Colours are CSS variables: dark in `:root`, light in `:root[data-theme=light]`, and the same light values for `system` when the device prefers light. Printed pages always use light.
- Contrast passes axe in both themes, on every screen.

Copy `public/theme.js` from [SignalDesk](https://github.com/jayant4202/signaldesk) (since 0.3.0), with the picker's markup, styles and tests (`tests/e2e/theme.spec.mjs`). It has no dependencies and works with `script-src 'self'`.

**Cookies.** If the prototype needs a session, set the cookie on its own host only (no `Domain=`
attribute), with `Secure; HttpOnly; SameSite=Lax`. The portfolio sets no cookies and must stay that way.

**Analytics.** Use Cloudflare Web Analytics, which is cookieless, like the portfolio. If the prototype
collects anything else, update `public/privacy.html` before launch.

## 3. How the portfolio shows it

**Default: link out.** Add a card to `public/demos.html` with a normal link that opens in a new tab:

```html
<a class="btn btn-primary" href="https://<name>.apps.jayantgoswami.com/" target="_blank" rel="noopener noreferrer">Try it ↗</a>
```

This needs no header changes and works in every browser.

**Optional: embed.** No page embeds a prototype, and the unused viewer was removed in 2.0.0, so embedding needs a
sandboxed viewer built first. It also needs three changes, because the portfolio is strictly
isolated (COEP `require-corp`, `frame-src 'none'`):

1. In the portfolio: add the exact host to `frame-src`, replacing `'none'`, in **both**
   `public/_headers` and `lib/edge/security-headers.js`. The build checks they match. Use the exact
   host (`https://<name>.apps.jayantgoswami.com`), not a wildcard.
2. In the prototype: send `Cross-Origin-Embedder-Policy: require-corp` and
   `Cross-Origin-Resource-Policy: same-site`. Without them, browsers refuse to show it inside the
   portfolio.
3. In the prototype: replace `frame-ancestors 'none'` with
   `frame-ancestors https://jayantgoswami.com`.

## 4. Cloudflare setup (you, in the dashboard)

1. Deploy the Worker (`npx wrangler deploy` from `prototypes/<name>/`).
2. Workers & Pages → the Worker → Settings → Domains & Routes → **Add custom domain** →
   `<name>.apps.jayantgoswami.com`. Cloudflare creates the DNS record and certificate.
3. **Bot Fight Mode applies to the whole domain, including prototypes.** It can challenge the
   prototype's own API calls, which a script can't solve, so some visitors (cloud browsers,
   corporate VPNs) would see a broken prototype. Before the first prototype launches, either turn
   Bot Fight Mode off and rely on Turnstile plus rate limits, or test the prototype from a VPN or
   cloud machine first.
4. Add the prototype's secrets: `npx wrangler secret put ANTHROPIC_API_KEY` (and `PII_KEYRING` if needed).

## 5. Launch checklist

- [ ] Security headers present (`curl -sI https://<name>.apps.jayantgoswami.com/`)
- [ ] No secret in the repository or the front-end bundle (the pre-commit hook runs gitleaks)
- [ ] Spend ceiling and rate limits tested: hit them on purpose and check it fails closed
- [ ] Turnstile on the first paid action
- [ ] PII encrypted, or none stored; privacy page updated if anything new is collected
- [ ] Threat model added to SECURITY.md
- [ ] Theme picker: dark by default, light and system work, the choice survives a reload, axe passes in both themes
- [ ] Card added to `public/demos.html`; `bash build.sh` passes
- [ ] CHANGELOG.md and ROADMAP.md updated
- [ ] Documents follow the [documentation standard](#7-documentation-standard); `npm run check:docs` passes
- [ ] Tried from a phone, and from a VPN or cloud machine (Bot Fight Mode check)
- [ ] Regression tests for its cards added to `tests/e2e/prototypes.spec.js`; the live suite finds and probes its links
- [ ] Rollback plan for both sites in VERSION-HISTORY (portfolio and prototype)

## 6. Hosted prototypes register

The single place to see what runs under `*.apps.jayantgoswami.com`, who owns it, and where its own
documentation lives. Each prototype's repository is the source of truth for its architecture, data,
testing and rollback. This register links there rather than copying it, so the two can't drift.
Update this table in the same commit as any portfolio change that adds, removes or re-links a prototype.

| Prototype | Live | Version on the portfolio | Repository | Shown on | Checks after each portfolio deploy |
|---|---|---|---|---|---|
| **Ring Rosie**: an AI agent that runs errands for an older parent while the family approves the spending by text; word rules, no AI model; simulated calls, orders and payments | [ring-rosie.apps.jayantgoswami.com](https://ring-rosie.apps.jayantgoswami.com/) | 0.4.0 (2026-12-26), linked since portfolio 2.3.0 | [jayant4202/ring-rosie](https://github.com/jayant4202/ring-rosie) | Demos | Live suite: up, secure headers, no cookie (probed through its `workers.dev` address); its own smoke workflow checks the deployed commit daily |
| **SignalDesk**: groups pasted customer comments into themes and records a decision on each; word rules, no AI model; simulated plans | [signaldesk.apps.jayantgoswami.com](https://signaldesk.apps.jayantgoswami.com/) | 0.2.0 (2026-12-26), linked since portfolio 2.2.0 | [jayant4202/signaldesk](https://github.com/jayant4202/signaldesk) | Demos | Live suite: up, secure headers, no cookie (probed through its `workers.dev` address); its own smoke workflow checks the deployed commit daily |
| **Campaign Crafter**: turns a short brand brief into a month of checked social posts; a rebuild of the CampaignCrafter proof of concept, with no AI model | [campaign-crafter.apps.jayantgoswami.com](https://campaign-crafter.apps.jayantgoswami.com/) | 0.1.1 (2026-12-24), linked since portfolio 2.1.0 | [jayant4202/campaign-crafter](https://github.com/jayant4202/campaign-crafter) | Demos → CampaignCrafter card, Work → case study | Live suite: up, secure headers, no cookie (probed through its `workers.dev` address); its own smoke workflow checks the deployed commit daily |
| **Lending Atlas**: AI assistant for teams building lending and payments products, with every point quoted from RBI text and cited to its paragraph (curated layer plus a full-text corpus of RBI directions and notifications since 1.2.0); chats with follow-ups | [lending-atlas.apps.jayantgoswami.com](https://lending-atlas.apps.jayantgoswami.com/) | 1.2.0 (2026-12-16), linked since portfolio 1.10.0 | [jayant4202/lending-atlas](https://github.com/jayant4202/lending-atlas) | Home → See a prototype, Work → case study, Demos | Live suite: up, secure headers, no cookie on `/`, opens without `window.opener` (probed through its `workers.dev` address); its own smoke workflow checks the deployed commit daily |
| **OAuth Atlas**: maker–checker agents that research what it takes to ship an OAuth app | [oauth-atlas.apps.jayantgoswami.com](https://oauth-atlas.apps.jayantgoswami.com/) | 1.3.1 (2026-12-09), linked since portfolio 1.7.0 | [jayant4202/oauth-atlas](https://github.com/jayant4202/oauth-atlas) | Home → See a prototype, Work → case study, Demos | Live suite: up, secure headers, opens without `window.opener` (probed through its `workers.dev` address because of Bot Fight Mode) |

### OAuth Atlas: where to read more

| You need | Read (in the OAuth Atlas repository) | Audience |
|---|---|---|
| What it is, quick start, limits | [README](https://github.com/jayant4202/oauth-atlas#readme) | Everyone |
| Why it's built this way | [DECISIONS.md](https://github.com/jayant4202/oauth-atlas/blob/oauth-atlas-main/docs/product/DECISIONS.md) (maker–checker, evidence labels, no account automation) | Engineering, product |
| Components, data flow, failure modes | [ARCHITECTURE.md](https://github.com/jayant4202/oauth-atlas/blob/oauth-atlas-main/docs/engineering/ARCHITECTURE.md), [DATA-DICTIONARY.md](https://github.com/jayant4202/oauth-atlas/blob/oauth-atlas-main/docs/engineering/DATA-DICTIONARY.md) | Engineering |
| Evidence that the guides are right | [VERIFICATION.md](https://github.com/jayant4202/oauth-atlas/blob/oauth-atlas-main/docs/engineering/VERIFICATION.md) | Product, QA, reviewers |
| Test strategy, case catalogue and results | [TESTING.md](https://github.com/jayant4202/oauth-atlas/blob/oauth-atlas-main/docs/engineering/TESTING.md) | QA |
| Deploy, incidents, kill switches, rollback | [OPERATIONS.md](https://github.com/jayant4202/oauth-atlas/blob/oauth-atlas-main/docs/engineering/OPERATIONS.md), [ROLLBACK.md](https://github.com/jayant4202/oauth-atlas/blob/oauth-atlas-main/docs/engineering/ROLLBACK.md) | Operations |
| Releases and what's next | [VERSION-HISTORY.md](https://github.com/jayant4202/oauth-atlas/blob/oauth-atlas-main/docs/engineering/VERSION-HISTORY.md), [ROADMAP.md](https://github.com/jayant4202/oauth-atlas/blob/oauth-atlas-main/docs/product/ROADMAP.md) | Product |

### Lending Atlas: where to read more

| You need | Read (in the Lending Atlas repository) | Audience |
|---|---|---|
| What it is, quick start, limits | [README](https://github.com/jayant4202/lending-atlas#readme) | Everyone |
| Product: journeys, PRDs, evaluation, metrics, KB governance | [docs/product/](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/product/README.md) | Product |
| Engineering: services, agentic workflow, retrieval, security layers, errors, test evidence | [docs/engineering/](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/engineering/README.md) | Engineering |
| Why it's built this way | [DECISIONS.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/product/DECISIONS.md) (extractive by default, no-guess gate, weekly pass) | Engineering, product |
| Components, data, configuration | [ARCHITECTURE.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/engineering/ARCHITECTURE.md), [DATA-DICTIONARY.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/engineering/DATA-DICTIONARY.md), [SETUP.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/engineering/SETUP.md) | Engineering |
| Evidence that the knowledge base is right | [VERIFICATION.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/engineering/VERIFICATION.md), [KNOWLEDGE-BASE.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/product/KNOWLEDGE-BASE.md) | Product, QA, reviewers |
| Test strategy, case catalogue and results | [TESTING.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/engineering/TESTING.md) | QA |
| Deploy, incidents, kill switches, rollback | [OPERATIONS.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/engineering/OPERATIONS.md), [ROLLBACK.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/engineering/ROLLBACK.md) | Operations |
| Releases and what's next | [VERSION-HISTORY.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/engineering/VERSION-HISTORY.md), [ROADMAP.md](https://github.com/jayant4202/lending-atlas/blob/lending-atlas-main/docs/product/ROADMAP.md) | Product |

### Campaign Crafter: where to read more

Start with its [README](https://github.com/jayant4202/campaign-crafter#readme). Architecture, testing, operations, rollback and roadmap are in
[docs/](https://github.com/jayant4202/campaign-crafter/tree/campaign-crafter-main/docs); the threat model is in
[SECURITY.md](https://github.com/jayant4202/campaign-crafter/blob/campaign-crafter-main/SECURITY.md).

### SignalDesk: where to read more

Start with its [README](https://github.com/jayant4202/signaldesk#readme). Architecture, data dictionary, testing, operations, rollback and roadmap are in
[docs/](https://github.com/jayant4202/signaldesk/tree/signaldesk-main/docs); the threat model is in
[SECURITY.md](https://github.com/jayant4202/signaldesk/blob/signaldesk-main/SECURITY.md).

### Ring Rosie: where to read more

Start with its [README](https://github.com/jayant4202/ring-rosie#readme). Architecture, testing, operations, rollback and roadmap are in
[docs/](https://github.com/jayant4202/ring-rosie/tree/ring-rosie-main/docs); the threat model is in
[SECURITY.md](https://github.com/jayant4202/ring-rosie/blob/ring-rosie-main/SECURITY.md).

**Release coupling.** The two sites release independently. A portfolio release that changes how a
prototype is presented (cards, links, screenshot, case study) records the prototype version it was
tested against in this table and in [VERSION-HISTORY.md](engineering/VERSION-HISTORY.md). A prototype release
needs no portfolio release unless its URL, name or headline result changes. Then update the case
study, the demo card and this table together. Rolling back one site never requires rolling back the
other ([ROLLBACK.md](engineering/ROLLBACK.md) §4).

## 7. Documentation standard

Every project keeps the same documents in the same place, written for a product manager and an engineer.

| Place | Documents |
|---|---|
| Repository root | README, CHANGELOG, SECURITY, SOURCES, LICENSE, and PRIVACY when visitors can enter anything |
| `docs/README.md` | The way in: what is where, and what to read in a hurry |
| `docs/product/` | README (index and principles), ROADMAP, DECISIONS, and others as needed, such as user journeys |
| `docs/engineering/` | README (index), ARCHITECTURE, SETUP, OPERATIONS, OBSERVABILITY, ROLLBACK, TESTING, ISSUES, VERSION-HISTORY, DATA-DICTIONARY when data is stored, and others as needed |

- **One home for each fact.** Other documents link to it.
- **Short and plain.** Lead with the answer, use a table for lists of facts, and explain why before how.
- **Records run newest first** and are not rewritten. Reference pages describe the current version only.
- **Every release** updates CHANGELOG, VERSION-HISTORY (with rollback), TESTING, ROADMAP and ISSUES.
- **Checked, not trusted.** Copy `scripts/check-docs.mjs` from this repository, add `"check:docs": "node scripts/check-docs.mjs"` and run it in CI.
