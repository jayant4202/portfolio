import { test, expect } from "@playwright/test";

// Hosted prototypes (v1.7.0: OAuth Atlas). Regression tests for how the portfolio presents and links
// to a prototype on every page that features it. The prototype itself runs on its own Worker and is
// tested by its own repository and by the post-deploy live suite (tests/live/).
const LIVE = "https://oauth-atlas.apps.jayantgoswami.com/";
const REPO = "https://github.com/jayant4202/oauth-atlas";

async function expectSafeNewTab(link, href) {
  await expect(link).toHaveAttribute("href", href);
  await expect(link).toHaveAttribute("target", "_blank");
  const rel = (await link.getAttribute("rel")) || "";
  expect(rel).toContain("noopener");
  expect(rel).toContain("noreferrer");
}

test.describe("OAuth Atlas on the portfolio", () => {
  test("home page: prototype section shows OAuth Atlas and CampaignCrafter side by side", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("section", { hasText: "See a prototype" });
    const cards = section.locator("article.card");
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0).locator("h3 a")).toHaveAttribute("href", "/demos#oa-h");
    await expect(cards.nth(0)).toContainText("OAuth Atlas");
    await expect(cards.nth(1)).toContainText("CampaignCrafter");
    await expect(section.locator("a.section-link")).toHaveAttribute("href", "/demos");

    // Consistent cards: on wide screens both sit on one row with the same height; on phones they stack.
    const [a, b] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()];
    if (page.viewportSize().width > 720) {
      expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(a.height - b.height)).toBeLessThanOrEqual(1);
    } else {
      expect(b.y).toBeGreaterThan(a.y + a.height - 1);
      expect(Math.abs(a.width - b.width)).toBeLessThanOrEqual(1);
    }
  });

  test("home page card is fully clickable and goes to the demo", async ({ page }) => {
    await page.goto("/");
    const card = page.locator("section", { hasText: "See a prototype" }).locator("article.card").first();
    // The title link is stretched over the whole card, so a click anywhere on it (here: the summary) navigates.
    // The site scrolls smoothly, so wait until the card has stopped moving before reading its position
    // (on slow CI WebKit the box was read mid-scroll and the click missed the card), then wait for the
    // navigation the click starts.
    await card.scrollIntoViewIfNeeded();
    const summary = card.locator("p").first();
    let box = await summary.boundingBox();
    await expect.poll(async () => {
      const prev = box; box = await summary.boundingBox();
      return prev.y === box.y && prev.x === box.x;
    }, { intervals: [100, 100, 200, 400] }).toBe(true);
    await Promise.all([
      page.waitForURL(/\/demos#oa-h$/),
      page.mouse.click(box.x + box.width / 2, box.y + box.height / 2),
    ]);
    await expect(page).toHaveURL(/\/demos#oa-h$/);
    await expect(page.locator("#oa-h")).toBeVisible();
  });

  test("demos page: OAuth Atlas card follows the CampaignCrafter structure", async ({ page }) => {
    await page.goto("/demos");
    const cards = page.locator("article.demo-card");
    await expect(cards).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      const card = cards.nth(i);
      await expect(card.locator(".card-top .tag.type")).toBeVisible();
      await expect(card.locator("h2.demo-title")).toBeVisible();
      await expect(card.locator(".psi dt")).toHaveText(["Problem", "Solution", "Impact"]);
      await expect(card.locator(".demo-links a").first()).toBeVisible();
    }
    const oa = cards.first();
    await expect(oa.locator("h2")).toContainText("OAuth Atlas");
    await expectSafeNewTab(oa.getByRole("link", { name: "Try it live ↗" }), LIVE);
    await expectSafeNewTab(oa.locator("a.demo-shot"), LIVE);
    await expect(oa.getByRole("link", { name: /Read the full case study/ })).toHaveAttribute("href", "/case-studies/oauth-atlas");

    const img = oa.locator("a.demo-shot img");
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveAttribute("alt", /OAuth Atlas/);
    await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth)).toBe(1280);
    // Media in both cards is the same width, so the page reads as one consistent list.
    const shot = await oa.locator("a.demo-shot").boundingBox();
    const video = await cards.nth(1).locator("video").boundingBox();
    expect(Math.abs(shot.width - video.width)).toBeLessThanOrEqual(1);
  });

  test("work page: OAuth Atlas case study is listed and the filter counts match", async ({ page }) => {
    await page.goto("/work");
    const card = page.locator('[data-kind="case-study"]', { hasText: "OAuth Atlas" });
    await expect(card).toHaveCount(1);
    await expect(card.locator("h3 a")).toHaveAttribute("href", "/case-studies/oauth-atlas");
    const caseStudies = await page.locator('[data-kind="case-study"]').count();
    const all = caseStudies + (await page.locator('[data-kind="assignment"]').count());
    await expect(page.locator('[data-filter="case-study"] .count')).toHaveText(String(caseStudies));
    await expect(page.locator('[data-filter="all"] .count')).toHaveText(String(all));
  });

  test("case study page: content, links and image", async ({ page }) => {
    await page.goto("/case-studies/oauth-atlas");
    await expect(page.locator("h1")).toContainText("OAuth Atlas");
    await expect(page.locator(".nav-links a[aria-current=page]")).toHaveText("Work");
    for (const h of ["The problem", "How I approached it", "The solution", "Results", "What I learned"]) {
      await expect(page.getByRole("heading", { level: 2, name: h })).toBeVisible();
    }
    await expectSafeNewTab(page.getByRole("link", { name: "Try it live ↗" }), LIVE);
    await expectSafeNewTab(page.getByRole("link", { name: "Source on GitHub ↗" }), REPO);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/case-studies\/oauth-atlas$/);
    const img = page.locator("a.case-shot img");
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth)).toBe(1280);
  });

  test("sitemap lists the case study", async ({ request }) => {
    expect(await (await request.get("/sitemap.xml")).text()).toContain("/case-studies/oauth-atlas</loc>");
  });

  test("every link to a hosted prototype opens safely in a new tab", async ({ page }) => {
    for (const path of ["/", "/demos", "/work", "/case-studies/oauth-atlas"]) {
      await page.goto(path);
      const links = page.locator('a[href*=".apps.jayantgoswami.com"]');
      for (let i = 0; i < (await links.count()); i++) {
        const link = links.nth(i);
        expect(await link.getAttribute("href"), path).toMatch(/^https:\/\/[a-z0-9-]+\.apps\.jayantgoswami\.com\//);
        expect(await link.getAttribute("target"), path).toBe("_blank");
        expect(await link.getAttribute("rel"), path).toMatch(/noopener/);
      }
    }
  });
});
