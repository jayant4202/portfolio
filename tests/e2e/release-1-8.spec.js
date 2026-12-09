import { test, expect } from "@playwright/test";

// 1.8.0: menu fallback when main.js fails (UX-005), browser error reports (OBS-001), minified assets
// (PERF-003), and the hero without the eyebrow label.

test.describe("if main.js fails to load (UX-005)", () => {
  test.beforeEach(async ({ page }) => {
    await page.route(/\/assets\/h\/main\.[0-9a-f]+\.js$/, (r) => r.abort());
  });

  test("on a phone the menu links are shown instead of a dead button", async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "phone layout only");
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-menu", "fallback");
    await expect(page.locator("[data-menu-toggle]")).toBeHidden();
    for (const name of ["Work", "Demos", "About"]) await expect(page.locator(".nav-links a", { hasText: name }).first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("controls that need the script are hidden; work cards still show", async ({ page }) => {
    await page.goto("/work");
    await expect(page.locator("html")).toHaveAttribute("data-js", "off");
    await expect(page.locator("[data-theme-picker]")).toBeHidden();
    await expect(page.locator(".filters")).toBeHidden();
    await expect(page.locator('[data-kind="case-study"]').first()).toBeVisible();
  });
});

test("when main.js loads, the menu is set up and nothing falls back", async ({ page }, testInfo) => {
  await page.goto("/");
  await page.waitForLoadState("load");
  await expect(page.locator("html")).toHaveAttribute("data-js", "on");
  await expect(page.locator("html")).toHaveAttribute("data-menu", "ready");
  if (testInfo.project.name.startsWith("mobile")) await expect(page.locator("[data-menu-toggle]")).toBeVisible();
});

test.describe("browser error reports (OBS-001)", () => {
  test("an error in the site's own script is reported once, with the trace ID and no query string", async ({ page }) => {
    const reports = [];
    await page.route("**/api/report**", async (route) => {
      reports.push({ url: route.request().url(), body: route.request().postDataJSON() });
      await route.fulfill({ status: 204 });
    });
    await page.goto("/work?utm=x");
    await page.evaluate(() => {
      const own = location.origin + "/assets/h/main.0123456789ab.js";
      for (let i = 0; i < 2; i++) window.dispatchEvent(new ErrorEvent("error", { message: "TypeError: boom", filename: own, lineno: 3, colno: 9 }));
      window.dispatchEvent(new ErrorEvent("error", { message: "Script error.", filename: "" }));
      window.dispatchEvent(new ErrorEvent("error", { message: "ext", filename: "chrome-extension://abc/x.js" }));
    });
    await expect.poll(() => reports.length).toBe(1);
    await page.waitForTimeout(300);
    expect(reports).toHaveLength(1); // duplicates, cross-origin and extension errors are not sent
    const { url, body } = reports[0];
    expect(url).toMatch(/\/api\/report\?trace=[0-9a-f]{32}$/);
    expect(body).toMatchObject({ type: "js-error", body: { kind: "error", message: "TypeError: boom", line: 3, column: 9 } });
    expect(body.body.page).toMatch(/\/work$/);
  });

  test("at most three reports per page view", async ({ page }) => {
    let count = 0;
    await page.route("**/api/report**", (route) => { count++; return route.fulfill({ status: 204 }); });
    await page.goto("/");
    await page.evaluate(() => {
      for (let i = 0; i < 10; i++) window.dispatchEvent(new ErrorEvent("error", { message: "e" + i, filename: location.origin + "/x.js", lineno: i }));
    });
    await page.waitForTimeout(500);
    expect(count).toBe(3);
  });

  test("the endpoint accepts a real report", async ({ request }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium", "server check runs once");
    const res = await request.post("/api/report", {
      headers: { "Content-Type": "application/json" },
      data: { type: "js-error", body: { kind: "error", message: "e2e check", page: "/", line: 1, column: 1 } },
    });
    expect(res.status()).toBe(204);
  });
});

test("stylesheet and main script are served minified (PERF-003)", async ({ page, request }) => {
  await page.goto("/");
  const css = await page.locator('link[rel="stylesheet"]').getAttribute("href");
  const js = await page.locator("script[src]").first().getAttribute("src");
  for (const path of [css, js]) {
    const body = await (await request.get(path)).text();
    expect(body, path).not.toMatch(/\/\*[\s\S]*?\*\//); // no comments
    expect(body.split("\n").length, path).toBeLessThan(5);
  }
});

test("the home hero starts with the headline; no eyebrow label on home or about", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.locator(".hero-copy > *").first()).toHaveJSProperty("tagName", "H1");
  await expect(page.getByText("Product Manager · AI-native", { exact: true })).toHaveCount(0);
  await page.goto("/about");
  await expect(page.getByText("Product Manager · AI-native", { exact: true })).toHaveCount(0);
  // The profile card (photo and name) is hidden on phones by design; on wider screens the name remains.
  if (!testInfo.project.name.startsWith("mobile")) await expect(page.locator(".profile-name")).toBeVisible();
});
