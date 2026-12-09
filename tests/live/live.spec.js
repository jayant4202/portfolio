import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";

// Post-deploy live suite (playwright.live.config.js). Runs against a real deployment in six browser
// and device profiles plus a throttled network, after every production deploy and on PR previews.
// What it guards: every page still renders and behaves the same in every browser, security headers
// and CSP hold, prototype links are safe and their targets are up, and the UI stays consistent.

// Pages under test: everything in the sitemap of the commit being tested, plus the 404 page.
const PAGES = [...readFileSync("public/sitemap.xml", "utf8").matchAll(/<loc>https:\/\/YOUR-DOMAIN\.com([^<]*)<\/loc>/g)]
  .map((m) => m[1] || "/");

const REQUIRED_HEADERS = ["strict-transport-security", "content-security-policy", "x-content-type-options",
  "x-frame-options", "referrer-policy", "permissions-policy", "cross-origin-opener-policy",
  "cross-origin-embedder-policy", "cross-origin-resource-policy"];

// On the custom domain, Cloudflare's edge injects a bot-detection snippet (Bot Fight Mode "JavaScript
// detections") as an inline script whose content changes on every request, so no CSP hash can allow
// it and the strict CSP blocks it. That block is expected and harmless (docs/ISSUES.md OPS-008). Only
// that one violation is tolerated, and only when the snippet is actually in the page; it is reported
// as an annotation. CI tests the pages.dev deployment, where nothing is injected.
async function edgeFiltered(page, errors, violations) {
  const injected = await page.evaluate(() => [...document.scripts].some((s) => s.textContent.includes("__CF$cv$params")));
  if (!injected) return { errors, violations };
  const e = errors.filter((t) => !/Executing inline script violates|Refused to execute a script because its hash|Content-Security-Policy: The page.s settings blocked an inline script/.test(t));
  const v = violations.filter((t) => !/^script-src(-elem)? inline$/.test(t));
  if (e.length !== errors.length || v.length !== violations.length) test.info().annotations.push({ type: "edge-injection", description: "Cloudflare bot-detection inline script blocked by CSP (expected, OPS-008)" });
  return { errors: e, violations: v };
}

// Cloudflare Web Analytics is registered for the custom domain only. Cloudflare still injects its beacon
// on every pages.dev deployment (the ones CI tests), and the analytics endpoint rejects reports from
// those hosts (404 without a CORS header), so each browser logs CORS/network errors. Visitors on the
// real domain are unaffected (the endpoint answers 204 there). These errors are tolerated only on a
// pages.dev host, only when the analytics request really was rejected, and only the messages that
// belong to that request; each tolerated case is recorded as an annotation (docs/ISSUES.md OPS-010).
const RUM_IN_TEXT = /\bhttps:\s?\/\/?cloudflareinsights\.com\/cdn-cgi\/rum(?:[/?#\s]|$)/;
function isRum(url) {
  try { const u = new URL(url); return u.protocol === "https:" && u.hostname === "cloudflareinsights.com" && u.pathname.startsWith("/cdn-cgi/rum"); }
  catch { return false; }
}
function analyticsFiltered(pageUrl, entries, rumRejected) {
  const onPreviewHost = /\.pages\.dev$/.test(new URL(pageUrl).hostname);
  // Messages name the URL in the text; WebKit sometimes prints it as "https: /cloudflareinsights.com/...".
  // Match scheme, exact host and path (never a bare substring: code scanning, SEC-008).
  const fromRum = (e) => RUM_IN_TEXT.test(e.text) || isRum(e.loc);
  // The browser's own error for the analytics request is evidence too (it can arrive before the network event).
  if (!onPreviewHost || !(rumRejected || entries.some(fromRum))) return entries.map((e) => e.text);
  const kept = entries.filter((e) => !(fromRum(e) ||
    (e.loc === "" && /^Origin https:\/\/[a-z0-9.-]+\.pages\.dev is not allowed by Access-Control-Allow-Origin/.test(e.text))));
  if (kept.length !== entries.length) test.info().annotations.push({ type: "analytics-on-pages-dev", description: "Cloudflare Web Analytics rejected a beacon from a pages.dev host (expected, OPS-010)" });
  return kept.map((e) => e.text);
}

// On jayantgoswami.com (not on pages.dev deployments), Cloudflare Page Shield's script monitor sends
// reports to csp-reporting.cloudflare.com. iOS Safari cancels some of them under the site's COEP/CORP and
// logs a console error, with no effect on the page (docs/ISSUES.md OPS-013). Only errors that name that
// exact host (URL in the message, or the message's source) are tolerated, only on the custom domain,
// and each tolerated case is recorded as an annotation.
const PAGE_SHIELD_HOST = "csp-reporting.cloudflare.com";
const PAGE_SHIELD_IN_TEXT = /\bhttps:\/\/csp-reporting\.cloudflare\.com(?:[/:?#\s]|$)/;
function onHost(url, host) {
  try { const u = new URL(url); return u.protocol === "https:" && u.hostname === host; } catch { return false; }
}
function pageShieldFiltered(pageUrl, entries) {
  let host = "";
  try { host = new URL(pageUrl).hostname; } catch { return entries; }
  if (host !== "jayantgoswami.com" && host !== "www.jayantgoswami.com") return entries;
  const kept = entries.filter((e) => !(PAGE_SHIELD_IN_TEXT.test(e.text) || onHost(e.loc, PAGE_SHIELD_HOST)));
  if (kept.length !== entries.length) test.info().annotations.push({ type: "page-shield-report", description: "Cloudflare Page Shield report cancelled by the browser (expected on the custom domain, OPS-013)" });
  return kept;
}

async function watch(page) {
  const entries = [];
  let rumRejected = false;
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    if (m.text().startsWith("Button failed to load, iconName")) return; // WebKit media-control noise
    // Report-only policies (Cloudflare Page Shield samples script activity this way) block nothing.
    if (m.text().startsWith("[Report Only]")) { test.info().annotations.push({ type: "report-only", description: m.text().slice(0, 160) }); return; }
    entries.push({ text: m.text(), loc: m.location().url || "" });
  });
  page.on("pageerror", (e) => entries.push({ text: String(e), loc: "" }));
  page.on("requestfailed", (r) => { if (isRum(r.url())) rumRejected = true; });
  page.on("response", (r) => { if (isRum(r.url()) && r.status() >= 400) rumRejected = true; });
  await page.addInitScript(() => {
    window.__violations = [];
    document.addEventListener("securitypolicyviolation", (e) => { if (e.disposition === "enforce") window.__violations.push(`${e.effectiveDirective} ${e.blockedURI}`); });
  });
  return {
    errors: () => analyticsFiltered(page.url(), pageShieldFiltered(page.url(), entries), rumRejected),
    violations: () => page.evaluate(() => window.__violations),
  };
}

test.describe("every page, every browser", () => {
  for (const path of PAGES) {
    test(`${path} renders cleanly`, async ({ page }) => {
      const w = await watch(page);
      const res = await page.goto(path, { waitUntil: "load" });
      expect(res.status(), "status").toBe(200);
      await expect(page.locator("main")).toBeVisible();
      await expect(page.locator(".site-header")).toBeVisible();
      await expect(page.locator(".site-footer")).toBeVisible();
      const { errors, violations } = await edgeFiltered(page, w.errors(), await w.violations());
      expect(violations, "CSP violations").toEqual([]);
      expect(errors, "console errors").toEqual([]);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, "horizontal overflow (px)").toBeLessThanOrEqual(1);
      // Stylesheet arrived intact (SRI) and applied: the body background comes from the CSS.
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(11, 15, 23)");
      // Every image a visitor can see loads, including lazy ones once scrolled into view. Images hidden
      // at this screen size (e.g. the alternate About photo) are not requested, by design.
      const broken = await page.evaluate(async () => {
        const visible = [...document.querySelectorAll("main img")].filter((i) => i.getClientRects().length > 0);
        for (const i of visible) {
          i.scrollIntoView({ block: "center" });
          // Poll rather than trust decode()/complete: Firefox reports a lazy image as complete before it
          // has started loading. Give each image up to 10 s once it is in view.
          for (let t = 0; t < 100 && !(i.complete && i.naturalWidth > 0); t++) await new Promise((r) => setTimeout(r, 100));
        }
        window.scrollTo(0, 0);
        return visible.filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.currentSrc || i.src);
      });
      expect(broken, "broken images").toEqual([]);
    });
  }

  test("header, navigation and footer are identical on every page", async ({ page }) => {
    let reference;
    for (const path of PAGES) {
      await page.goto(path);
      const shape = await page.evaluate(() => ({
        nav: [...document.querySelectorAll(".nav-links a")].map((a) => `${a.textContent.trim()} ${a.getAttribute("href")}`),
        footer: [...document.querySelectorAll(".site-footer a")].map((a) => a.getAttribute("href")),
        font: getComputedStyle(document.body).fontFamily,
        headerHeight: Math.round(document.querySelector(".site-header").getBoundingClientRect().height),
      }));
      if (!reference) reference = shape;
      expect(shape, path).toEqual(reference);
    }
  });

  test("unknown URLs get the custom 404 page", async ({ page }) => {
    const res = await page.goto("/live-suite-missing-page");
    expect(res.status()).toBe(404);
    await expect(page.locator("h1")).toBeVisible();
  });
});

test.describe("security (once per run)", () => {
  test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== "chromium", "header checks run once"));

  test("every page sends the full security header set and a strict CSP", async ({ request }) => {
    for (const path of PAGES) {
      const h = (await request.get(path)).headers();
      for (const name of REQUIRED_HEADERS) expect(h[name], `${path} ${name}`).toBeTruthy();
      expect(h["content-security-policy"], path).not.toMatch(/unsafe-inline|unsafe-eval/);
      expect(h["content-security-policy"], path).toContain("frame-ancestors 'none'");
      expect(h["set-cookie"], `${path} sets no cookies`).toBeUndefined();
      expect(h["x-request-id"], `${path} trace ID`).toMatch(/^[0-9a-f]{32}$/);
    }
  });

  test("private files are not served", async ({ request }) => {
    for (const path of ["/build.sh", "/README.md", "/package.json", "/.env", "/.git/config", "/functions/_middleware.js"]) {
      expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
    }
  });

  test("every outside link is on the allow-list and new tabs are opened safely", async ({ page }) => {
    const allowed = /^https:\/\/(www\.linkedin\.com\/in\/jayant-goswami\/|github\.com\/jayant4202(\/oauth-atlas)?|[a-z0-9-]+\.apps\.jayantgoswami\.com\/)/;
    const host = new URL(process.env.LIVE_BASE_URL).host;
    for (const path of PAGES) {
      await page.goto(path);
      for (const a of await page.locator("a[href^='http']").all()) {
        const href = await a.getAttribute("href");
        if (new URL(href).host === host || /jayantgoswami\.com\/?$/.test(new URL(href).origin)) continue;
        expect(href, `${path}: ${href}`).toMatch(allowed);
        if ((await a.getAttribute("target")) === "_blank") expect(await a.getAttribute("rel"), `${path}: ${href}`).toMatch(/noopener/);
      }
    }
  });

  test("no serious accessibility violations on any page", async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(path);
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const serious = r.violations.filter((v) => ["serious", "critical"].includes(v.impact)).map((v) => v.id);
      expect(serious, path).toEqual([]);
    }
  });
});

test.describe("hosted prototypes (cross-site)", () => {
  test("each prototype the site links to is up and secure", async ({ page, request }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium", "probed once per run");
    const targets = new Set();
    for (const path of ["/", "/demos", "/work"]) {
      await page.goto(path);
      for (const href of await page.locator('a[href*=".apps.jayantgoswami.com"]').evaluateAll((as) => as.map((a) => a.href))) targets.add(new URL(href).origin);
      for (const href of await page.locator('a[href^="/case-studies/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")))) {
        await page.goto(href);
        for (const h of await page.locator('a[href*=".apps.jayantgoswami.com"]').evaluateAll((as) => as.map((a) => a.href))) targets.add(new URL(h).origin);
        await page.goto(path);
      }
    }
    expect(targets.size, "prototype links found").toBeGreaterThan(0);
    for (const origin of targets) {
      const probe = process.env.PROTOTYPE_PROBE_URL && targets.size === 1 ? process.env.PROTOTYPE_PROBE_URL : origin;
      const res = await request.get(probe + "/");
      if (res.headers()["cf-mitigated"] === "challenge") {
        testInfo.annotations.push({ type: "warning", description: `${origin} challenged this machine as a bot; set PROTOTYPE_PROBE_URL` });
        continue;
      }
      expect(res.status(), origin).toBe(200);
      const h = res.headers();
      expect(h["strict-transport-security"], origin).toBeTruthy();
      expect(h["content-security-policy"], origin).toContain("frame-ancestors");
      expect(h["x-content-type-options"], origin).toBe("nosniff");
      expect(h["set-cookie"], `${origin} sets no cookies`).toBeUndefined();
    }
  });

  test("Try it live opens the prototype in a new tab without access to this page", async ({ page, context }, testInfo) => {
    test.skip(!/chromium|mobile-chrome/.test(testInfo.project.name), "new-tab behaviour checked in Chromium");
    await page.goto("/demos");
    const link = page.getByRole("link", { name: "Try it live ↗" }).first();
    const [popup] = await Promise.all([context.waitForEvent("page"), link.click()]);
    await popup.waitForLoadState("domcontentloaded").catch(() => {});
    expect(popup.url()).toMatch(/^https:\/\/oauth-atlas\.apps\.jayantgoswami\.com\//);
    // rel=noopener: the prototype can't reach back into the portfolio tab.
    expect(await popup.evaluate(() => window.opener)).toBeNull();
    await popup.close();
  });
});

test.describe("UI consistency", () => {
  test("cards in each grid line up and the prototype cards match", async ({ page }) => {
    await page.goto("/");
    for (const grid of await page.locator("main .grid").all()) {
      const boxes = (await grid.locator(":scope > article.card").evaluateAll((els) => els.map((e) => {
        const r = e.getBoundingClientRect(); return { y: Math.round(r.y + scrollY), h: Math.round(r.height), w: Math.round(r.width) };
      })));
      const rows = new Map();
      for (const b of boxes) rows.set(b.y, [...(rows.get(b.y) || []), b]);
      for (const row of rows.values()) {
        const heights = row.map((b) => b.h);
        expect(Math.max(...heights) - Math.min(...heights), "card heights in a row").toBeLessThanOrEqual(2);
        const widths = row.map((b) => b.w);
        expect(Math.max(...widths) - Math.min(...widths), "card widths in a row").toBeLessThanOrEqual(2);
      }
    }
  });

  test("light theme works on every page", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("theme", "light"));
    for (const path of PAGES) {
      await page.goto(path);
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(bg, path).not.toBe("rgb(11, 15, 23)");
    }
  });
});

test.describe("slow network @network", () => {
  test("home and demos are usable on a slow mobile connection @network", async ({ page, context }) => {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    // Roughly "Slow 3G": 400 ms latency, ~50 KB/s down, ~20 KB/s up.
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: 50 * 1024, uploadThroughput: 20 * 1024 });
    for (const path of ["/", "/demos", "/case-studies/oauth-atlas"]) {
      const start = Date.now();
      await page.goto(path, { waitUntil: "domcontentloaded", timeout: 45_000 });
      await expect(page.locator("h1")).toBeVisible({ timeout: 20_000 });
      const ms = Date.now() - start;
      expect(ms, `${path} heading visible (ms)`).toBeLessThan(20_000);
      // The demo video must not download on a slow connection until the visitor presses play.
      expect(await page.evaluate(() => performance.getEntriesByType("resource").some((r) => r.name.includes(".mp4")))).toBe(false);
    }
  });
});
