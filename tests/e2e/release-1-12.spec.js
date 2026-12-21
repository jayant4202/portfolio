import { test, expect } from "@playwright/test";
import { allPages } from "./helpers.js";

const once = (testInfo) => test.skip(testInfo.project.name !== "chromium", "content check, browser-independent");

test("Home shows the prototypes right after the KPIs, before case studies and assignments (UX-016)", async ({ page }) => {
  await page.goto("/");
  const order = await page.locator("main section").evaluateAll((sections) => sections.map((s) => {
    if (s.querySelector(".stats")) return "kpis";
    return s.querySelector("h2")?.textContent.trim() ?? "";
  }));
  const at = (name) => order.indexOf(name);
  expect(at("kpis")).toBeGreaterThanOrEqual(0);
  expect(at("See a prototype")).toBe(at("kpis") + 1);
  expect(at("Featured case studies")).toBe(at("See a prototype") + 1);
  expect(at("Recent assignments")).toBe(at("Featured case studies") + 1);
});

test("the licence page states the work is proprietary and every page links to it (LIC-001)", async ({ page, request }, testInfo) => {
  once(testInfo);
  await page.goto("/licence");
  await expect(page.locator("h1")).toHaveText("Licence");
  await expect(page.locator("main")).toContainText("All rights reserved");
  await expect(page.locator("main")).toContainText("paid");
  await expect(page.locator("main")).not.toContainText("MIT License");
  for (const path of allPages()) {
    const html = await (await request.get(path)).text();
    expect(html, path).toContain('href="/licence"');
  }
});

test("every case study shares its own preview image, titled after the page (roadmap: per-page Open Graph images)", async ({ page, request }, testInfo) => {
  once(testInfo);
  const studies = allPages().filter((p) => p.startsWith("/case-studies/"));
  expect(studies.length).toBeGreaterThan(0);
  const seen = new Set();
  for (const path of studies) {
    await page.goto(path);
    const image = await page.locator('meta[property="og:image"]').getAttribute("content");
    const slug = path.replace(/^\/case-studies\//, "").replace(/\.html$/, "");
    expect(new URL(image).pathname, path).toMatch(new RegExp(`^/assets/h/${slug}\\.[0-9a-f]{12}\\.jpg$`));
    expect(seen.has(image), `${path} reuses another page's image`).toBe(false);
    seen.add(image);
    const res = await request.get(new URL(image).pathname);
    expect(res.status(), image).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/jpeg");
    const h1 = (await page.locator("h1").textContent()).trim();
    await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", `Case study: ${h1}`);
  }
});
