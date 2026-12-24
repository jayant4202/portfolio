import { test, expect } from "@playwright/test";

// 1.9.0: refreshed link preview, Demos card layout, Work headline,
// and new About entries (experience, volunteering).

// From 62rem (992 px) the write-up sits beside the media; below that, under it.
const twoColumns = (page) => page.viewportSize().width >= 992;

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
  test("Problem, Solution and Impact sit to the right of the media; links sit under the media", async ({ page }) => {
    await page.goto("/demos");
    const cards = page.locator("article.demo-card");
    // Every demo card, however many there are (3 since 1.10.0), follows the layout.
    expect(await cards.count()).toBeGreaterThanOrEqual(2);
    for (const card of await cards.all()) {
      const media = await card.locator(".demo-media > :first-child").boundingBox();
      const links = await card.locator(".demo-links").boundingBox();
      const psi = await card.locator(".psi").boundingBox();
      expect(links.y).toBeGreaterThanOrEqual(media.y + media.height - 1);
      if (twoColumns(page)) {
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
    expect(roles.slice(-2)).toEqual(["Associate", "Co-Founder"]);
    const orgs = await page.locator(".about-exp .timeline > li .org").allTextContents();
    expect(orgs.slice(-2)).toEqual(["Growth Jockey", "WakeInvestor"]);
  });

  test("volunteering appears below experience", async ({ page }) => {
    await page.goto("/about");
    const vol = page.locator(".about-vol");
    await expect(vol.getByRole("heading", { name: "Volunteering & extracurriculars" })).toBeVisible();
    await expect(vol.locator("h3")).toHaveText("Volunteer");
    await expect(vol.locator(".org")).toHaveText("NSS BITS Pilani");
    const exp = await page.locator(".about-exp").boundingBox();
    const box = await vol.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(exp.y + exp.height - 1);
  });
});
