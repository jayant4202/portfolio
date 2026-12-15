import { test, expect } from "@playwright/test";

// 1.9.0: refreshed link preview, layered animated background, Demos card layout, Work headline,
// and new About entries (experience, volunteering).

const desktop = (testInfo) => !testInfo.project.name.startsWith("mobile");

test("the link preview has the new title and a content-hashed image (UX-011)", async ({ page, request }) => {
  await page.goto("/");
  const title = await page.locator('meta[property="og:title"]').getAttribute("content");
  expect(title).toBe("Jayant Goswami — Product Manager");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(image).toMatch(/\/assets\/h\/og-image\.[0-9a-f]{12}\.jpg$/);
  const res = await request.get(new URL(image).pathname);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/jpeg");
});

test("the Work headline no longer says each card opens the write-up", async ({ page }) => {
  await page.goto("/work");
  await expect(page.locator(".page-head")).not.toContainText("Each card opens the full write-up");
});

test.describe("Demos cards (UX-012)", () => {
  test("Problem, Solution and Impact sit to the right of the media; links sit under the media", async ({ page }, testInfo) => {
    await page.goto("/demos");
    const cards = page.locator("article.demo-card");
    // Every demo card, however many there are (3 since 1.10.0), follows the layout.
    expect(await cards.count()).toBeGreaterThanOrEqual(2);
    for (const card of await cards.all()) {
      const media = await card.locator(".demo-media > :first-child").boundingBox();
      const links = await card.locator(".demo-links").boundingBox();
      const psi = await card.locator(".psi").boundingBox();
      expect(links.y).toBeGreaterThanOrEqual(media.y + media.height - 1);
      if (desktop(testInfo)) {
        expect(psi.x).toBeGreaterThanOrEqual(media.x + media.width - 1);
        expect(psi.y).toBeLessThan(media.y + media.height);
      } else {
        expect(psi.y).toBeGreaterThanOrEqual(links.y + links.height - 1);
      }
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("About page entries (UX-015)", () => {
  test("experience lists Growth Jockey and WakeInvestor in date order", async ({ page }) => {
    await page.goto("/about");
    const roles = await page.locator(".about-exp .timeline > li h3").allTextContents();
    expect(roles.slice(-2)).toEqual(["Associate · Growth Jockey", "Co-Founder · WakeInvestor"]);
  });

  test("volunteering appears below experience", async ({ page }, testInfo) => {
    await page.goto("/about");
    const vol = page.locator(".about-vol");
    await expect(vol.getByRole("heading", { name: "Volunteering & extracurriculars" })).toBeVisible();
    await expect(vol.locator("h3")).toHaveText("Volunteer · NSS BITS Pilani");
    const exp = await page.locator(".about-exp").boundingBox();
    const box = await vol.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(exp.y + exp.height - 1);
    if (desktop(testInfo)) expect(Math.abs(box.x - exp.x)).toBeLessThan(2);
  });
});

test.describe("background (UX-013)", () => {
  test("three decorative layers that never take clicks", async ({ page }, testInfo) => {
    await page.goto("/");
    const layers = await page.evaluate(() => ["::before", "::after"].map((p) => {
      const s = getComputedStyle(document.body, p);
      return { position: s.position, pointer: s.pointerEvents, z: s.zIndex, image: s.backgroundImage };
    }));
    expect(layers[0]).toMatchObject({ position: "fixed", pointer: "none", z: "-1" });
    expect(layers[0].image).toContain("ai-network");
    expect(layers[1]).toMatchObject({ position: "fixed", pointer: "none", z: "-2" });
    if (desktop(testInfo)) {
      await page.mouse.move(400, 300);
      const spot = page.locator(".bg-spot");
      await expect(spot).toHaveClass(/on/);
      expect(await spot.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
      await expect(spot).toHaveAttribute("aria-hidden", "true");
    } else {
      await expect(page.locator(".bg-spot")).toHaveCount(0);
    }
  });

  test("reduced motion gets the static network, no drift and no pointer glow", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", ignoreHTTPSErrors: true });
    const page = await context.newPage();
    await page.goto(test.info().project.use.baseURL + "/");
    const state = await page.evaluate(() => ({
      art: getComputedStyle(document.body, "::before").backgroundImage,
      drift: getComputedStyle(document.body, "::after").animationName,
      spots: document.querySelectorAll(".bg-spot").length,
    }));
    expect(state.art).toContain("ai-network-static");
    expect(state.drift).toBe("none");
    expect(state.spots).toBe(0);
    await context.close();
  });
});
