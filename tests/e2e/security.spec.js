import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { allPages } from "./helpers.js";

// HTTP-level security checks against `wrangler pages dev`, which applies _headers, _routes.json and
// the Functions middleware as Cloudflare does. These run once (Chromium project) — they test the
// server, not the browser.
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "server checks run once");
});

const expected = {};
{
  const lines = readFileSync("public/_headers", "utf8").split("\n");
  for (const line of lines.slice(lines.indexOf("/*") + 1)) {
    if (!line.startsWith("  ")) break;
    if (line.startsWith("  Access-Control-Allow-Origin:")) continue; // tested separately (SEC-009)
    const i = line.indexOf(": ");
    expected[line.slice(2, i).toLowerCase()] = line.slice(i + 2);
  }
}

test("pages carry every security header and trace headers", async ({ request }) => {
  for (const path of ["/", "/work", "/about", "/demos", "/privacy", "/this-is-a-404", "/robots.txt", "/.well-known/security.txt"]) {
    const res = await request.get(path, { maxRedirects: 0 });
    const h = res.headers();
    for (const [name, value] of Object.entries(expected)) {
      if (name === "reporting-endpoints") {
        expect(h[name], `${path} ${name}`).toMatch(/^csp="\/api\/report\?trace=[0-9a-f]{32}"$/);
      } else {
        expect(h[name], `${path} ${name}`).toBe(value);
      }
    }
    expect(h["x-request-id"], `${path} x-request-id`).toMatch(/^[0-9a-f]{32}$/);
    expect(h["server-timing"], `${path} server-timing`).toContain(`trace;desc="${h["x-request-id"]}"`);
  }
});

test("static assets get security headers but bypass the middleware", async ({ request }) => {
  const res = await request.get("/assets/css/style.css");
  expect(res.ok()).toBe(true);
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  expect(res.headers()["cross-origin-resource-policy"]).toBe("same-origin");
  expect(res.headers()["x-request-id"]).toBeUndefined();
});

test("PDFs drop the page CSP; the resume downloads as an attachment", async ({ request }) => {
  const res = await request.get("/assets/Jayant-Goswami-Resume.pdf");
  expect(res.headers()["content-security-policy"]).toBeUndefined();
  expect(res.headers()["content-disposition"]).toContain("attachment");
});

test("non-read methods on pages are refused", async ({ request }) => {
  for (const method of ["POST", "PUT", "DELETE", "PATCH"]) {
    const res = await request.fetch("/", { method });
    expect(res.status(), method).toBe(405);
  }
});

test("the trace ID from a caller's traceparent is continued", async ({ request }) => {
  const res = await request.get("/", { headers: { traceparent: "00-0123456789abcdef0123456789abcdef-0123456789abcdef-01" } });
  expect(res.headers()["x-request-id"]).toBe("0123456789abcdef0123456789abcdef");
});

test("/security.txt redirects to the RFC 9116 location", async ({ request }) => {
  const res = await request.get("/security.txt", { maxRedirects: 0 });
  expect(res.status()).toBe(301);
  expect(res.headers()["location"]).toBe("/.well-known/security.txt");
});

test("security.txt is valid and not expired", async ({ request }) => {
  const body = await (await request.get("/.well-known/security.txt")).text();
  expect(body).toMatch(/^Contact: https:\/\//m);
  const expires = new Date(body.match(/^Expires: (.+)$/m)[1]);
  const days = (expires - Date.now()) / 86_400_000;
  expect(days, "days until Expires").toBeGreaterThan(30);
  expect(days, "Expires must be under a year away").toBeLessThanOrEqual(366);
});

test("CSP report endpoint accepts valid reports and rejects abuse", async ({ request }) => {
  const ok = await request.post("/api/report?trace=0123456789abcdef0123456789abcdef", {
    headers: { "content-type": "application/reports+json" },
    data: JSON.stringify([{ type: "csp-violation", body: { effectiveDirective: "img-src", blockedURL: "inline" } }]),
  });
  expect(ok.status()).toBe(204);
  expect(await ok.body()).toHaveLength(0);
  expect((await request.post("/api/report", { headers: { "content-type": "text/plain" }, data: Buffer.from("x") })).status()).toBe(415);
  expect((await request.post("/api/report", { headers: { "content-type": "application/json" }, data: Buffer.from("{bad") })).status()).toBe(400);
  expect((await request.post("/api/report", { headers: { "content-type": "application/json" }, data: Buffer.from("a".repeat(20_000)) })).status()).toBe(413);
  expect((await request.get("/api/report")).status()).toBe(405);
});

// `_headers` and `_routes.json` are not listed: the local emulator handles them differently from
// Cloudflare (production returns 404 for both, which scripts/smoke.sh checks against the live site).
test("source, config and docs are never served", async ({ request }) => {
  for (const path of ["/build.sh", "/README.md", "/SECURITY.md", "/package.json", "/functions/_middleware.js",
    "/lib/edge/trace.js", "/.env", "/docs/engineering/OPERATIONS.md", "/tests/unit/report.test.js"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test("robots.txt keeps search open and opts out of AI training", async ({ request }) => {
  const body = await (await request.get("/robots.txt")).text();
  expect(body).toMatch(/User-agent: \*\nAllow: \/\n/);
  expect(body, "non-standard directives fail robots.txt validators").not.toContain("Content-Signal");
  expect(body).toContain("User-agent: GPTBot");
  expect(body).toMatch(/^Sitemap: https?:\/\//m);
});

test("Google Search Console verification file answers 200 at its exact URL (no redirect)", async ({ request }) => {
  const res = await request.get("/google8b0f2db1d47e57ef.html", { maxRedirects: 0 });
  expect(res.status()).toBe(200);
  expect(await res.text()).toBe("google-site-verification: google8b0f2db1d47e57ef.html");
});

test("pages load CSS, JS and images only from content-hashed URLs, cached for a year", async ({ request }) => {
  const html = await (await request.get("/about.html")).text();
  const refs = [...html.matchAll(/(?:href|src|srcset)="(\/assets\/[^"]+)"/g)].flatMap((m) => m[1].split(",").map((s) => s.trim().split(" ")[0]));
  const local = refs.filter((r) => /\.(css|js|avif|webp|jpg|png|svg)$/.test(r));
  expect(local.length).toBeGreaterThan(5);
  for (const url of local) {
    expect(url, "must be content-hashed").toMatch(/^\/assets\/h\/[^/]+\.[0-9a-f]{12}\.[a-z0-9]+$/);
    expect((await request.head(url)).headers()["cache-control"], url).toBe("public, max-age=31536000, immutable");
  }
});

test("original asset paths, video and PDFs keep a 1-day cache", async ({ request }) => {
  for (const url of ["/assets/css/style.css", "/assets/img/og-image.jpg", "/assets/video/campaigncrafter-demo.mp4", "/assets/Jayant-Goswami-Resume.pdf"]) {
    expect((await request.head(url)).headers()["cache-control"], url).toBe("public, max-age=86400");
  }
});

test("video and PDFs name one canonical URL, so old ?v= links don't count as duplicates", async ({ request }) => {
  for (const path of ["/assets/video/campaigncrafter-demo.mp4", "/assets/docs/Jayant-Goswami-KoreFi-Payout-Auditor.pdf", "/assets/Jayant-Goswami-Resume.pdf"]) {
    const link = (await request.head(path + "?v=123")).headers()["link"] || "";
    expect(link, path).not.toContain("YOUR-DOMAIN");
    expect(link.endsWith(`${path}>; rel="canonical"`) && /^<https?:\/\/[^/]+\//.test(link), `${path}: ${link}`).toBe(true);
  }
});

test("pages link to video and PDFs by their clean URL", async ({ page }) => {
  for (const url of ["/demos.html", "/assignments/korefi-payout-auditor.html", "/"]) {
    await page.goto(url);
    const links = await page.locator("a[href*='.pdf'], video[src], video source").evaluateAll((els) => els.map((e) => e.getAttribute("href") || e.getAttribute("src")));
    for (const href of links) expect(href, url).not.toContain("?");
  }
});

test("a hashed URL that doesn't exist yet is a 404 that is never cached", async ({ request }) => {
  const res = await request.get("/assets/h/style.000000000000.css");
  expect(res.status()).toBe(404);
  expect(res.headers()["cache-control"] || "").not.toContain("immutable");
});

test("version.json identifies the deployed build", async ({ request }) => {
  const v = await (await request.get("/version.json")).json();
  expect(v.commit).toMatch(/^([0-9a-f]{7,40}|local|unknown)$/);
  expect(Date.parse(v.built_at)).not.toBeNaN();
  expect(v.site, "the SITE_URL the build was made for (TEST-005)").toMatch(/^https?:\/\/[a-z0-9.:-]+$/);
});

test("pages are served at extensionless URLs and name those as canonical (no redirecting canonicals)", async ({ request }) => {
  for (const path of allPages()) {
    const clean = path.replace(/\.html$/, "").replace(/\/index$/, "/");
    const res = await request.get(clean, { maxRedirects: 0 });
    expect(res.status(), clean).toBe(200);
    const html = await res.text();
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] || "";
    expect(new URL(canonical).pathname, clean).toBe(clean);
    expect(html, `${clean} links to a .html URL`).not.toMatch(/href="\/[^"]*\.html[#"]/);
  }
});

test("the sitemap lists only extensionless URLs", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs.length).toBeGreaterThan(10);
  for (const loc of locs) expect(loc).not.toMatch(/\.html$/);
});

test("authoring templates are not published", async ({ request }) => {
  for (const path of ["/case-studies/_template", "/case-studies/_template.html"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test("the theme script is inline and allowed only by its CSP hash", async ({ page }) => {
  const res = await page.goto("/");
  const csp = res.headers()["content-security-policy"];
  // Read scripts from the parsed page, not with a regex over the HTML (CodeQL js/bad-tag-filter):
  // the browser's parser handles case, attributes and whitespace in tags that a regex would miss.
  const scripts = await page.locator("script").evaluateAll((els) =>
    els.map((s) => ({ src: s.getAttribute("src"), type: s.getAttribute("type"), text: s.textContent })));
  expect(scripts.some((s) => s.src && s.src.includes("/theme."))).toBe(false);
  // Every executable inline script must be the theme script, allowed by its exact hash.
  const inline = scripts.filter((s) => !s.src && (!s.type || /javascript|module/i.test(s.type)));
  expect(inline).toHaveLength(1);
  expect(inline[0].text).toContain('setAttribute("data-theme"');
  const hash = createHash("sha256").update(inline[0].text).digest("base64");
  expect(csp).toContain(`'sha256-${hash}'`);
  expect(csp).not.toMatch(/unsafe-inline/);
});

test("the 404 page's own URL answers 404, not 200", async ({ request }) => {
  for (const path of ["/404", "/404.html"]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(404);
    expect(await res.text(), path).toContain("<title>");
  }
});

test("pages announce prefetch rules, served with the type browsers require", async ({ request }) => {
  expect((await request.get("/work")).headers()["speculation-rules"]).toBe('"/speculation-rules.json"');
  const rules = await request.get("/speculation-rules.json");
  expect(rules.status()).toBe(200);
  expect(rules.headers()["content-type"]).toBe("application/speculationrules+json");
  const json = await rules.json();
  expect(json.prefetch[0].eagerness).toBe("moderate");
  expect(JSON.stringify(json)).toContain("/assets/*"); // never prefetch downloads
});

test("pages and edge responses never invite cross-origin reads (SEC-009)", async ({ request }) => {
  // These pass through the middleware, which removes the platform's "Access-Control-Allow-Origin: *".
  for (const path of ["/", "/work", "/demos", "/version.json", "/.well-known/security.txt", "/this-is-a-404"]) {
    const res = await request.get(path, { headers: { Origin: "https://evil.example" } });
    expect(res.headers()["access-control-allow-origin"], path).toBeUndefined();
  }
});

test("static files pin CORS to the site's own origin in _headers (SEC-009)", async () => {
  // Static files bypass the middleware. The local emulator adds its "*" default after _headers, so this
  // checks the deployed rule; scripts/smoke.sh reports what production actually sends.
  const rules = readFileSync("dist/_headers", "utf8");
  expect(rules).toMatch(/^\/\*\n(?:  .*\n)*  Access-Control-Allow-Origin: https?:\/\/[a-z0-9.:-]+\n/m);
  expect(rules).not.toMatch(/Access-Control-Allow-Origin: \*/);
});
