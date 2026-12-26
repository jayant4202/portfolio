import { test, expect } from "@playwright/test";

// Hosted prototypes (v1.7.0: OAuth Atlas; v1.10.0: Lending Atlas). Regression tests for how the
// portfolio presents and links to each prototype on every page that features it. The prototypes run
// on their own Workers and are tested by their own repositories and by the post-deploy live suite
// (tests/live/). To add a prototype, add it to PROTOTYPES (newest first, matching page order).
const PROTOTYPES = [
  { name: "Lending Atlas", slug: "lending-atlas", anchor: "la-h" },
  { name: "OAuth Atlas", slug: "oauth-atlas", anchor: "oa-h" },
].map((p) => ({ ...p, live: `https://${p.slug}.apps.jayantgoswami.com/`, repo: `https://github.com/jayant4202/${p.slug}` }));

const DEMOS_ONLY = [
  { name: "Ring Rosie", slug: "ring-rosie", says: ["not an AI model", "Calls, orders and payments are simulated"] },
  { name: "SignalDesk", slug: "signaldesk", says: ["not an AI model", "Plans and checkout are simulated"] },
];

async function expectSafeNewTab(link, href) {
  await expect(link).toHaveAttribute("href", href);
  await expect(link).toHaveAttribute("target", "_blank");
  const rel = (await link.getAttribute("rel")) || "";
  expect(rel).toContain("noopener");
  expect(rel).toContain("noreferrer");
}

test.describe("Hosted prototypes on the portfolio", () => {
  test("home page: prototype section shows each prototype, then CampaignCrafter, as consistent cards", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("section", { hasText: "See a prototype" });
    const cards = section.locator("article.card");
    await expect(cards).toHaveCount(PROTOTYPES.length + 1);
    for (const [i, p] of PROTOTYPES.entries()) {
      await expect(cards.nth(i).locator("h3 a")).toHaveAttribute("href", `/demos#${p.anchor}`);
      await expect(cards.nth(i)).toContainText(p.name);
    }
    await expect(cards.last()).toContainText("CampaignCrafter");
    await expect(section.locator("a.section-link")).toHaveAttribute("href", "/demos");

    // Consistent cards: cards on the same row share a height; on phones they stack at full width. Between
    // the two (704 to 1199 px) the first card takes a full row, so no card is left alone on the last one.
    const boxes = [];
    for (let i = 0; i < (await cards.count()); i++) boxes.push(await cards.nth(i).boundingBox());
    if (page.viewportSize().width > 720) {
      const last = boxes.at(-1);
      const row = boxes.filter((x) => Math.abs(x.y - last.y) <= 1);
      for (const b of row) expect(Math.abs(b.height - last.height)).toBeLessThanOrEqual(1);
      expect(row.length).toBe(page.viewportSize().width >= 1200 ? 3 : 2);
    } else {
      for (let i = 1; i < boxes.length; i++) {
        expect(boxes[i].y).toBeGreaterThan(boxes[i - 1].y + boxes[i - 1].height - 1);
        expect(Math.abs(boxes[i].width - boxes[0].width)).toBeLessThanOrEqual(1);
      }
    }
  });

  test("home page card is fully clickable and goes to the demo", async ({ page }) => {
    const p = PROTOTYPES[0];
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
    const target = new RegExp(`/demos#${p.anchor}$`);
    await Promise.all([
      page.waitForURL(target),
      page.mouse.click(box.x + box.width / 2, box.y + box.height / 2),
    ]);
    await expect(page).toHaveURL(target);
    await expect(page.locator(`#${p.anchor}`)).toBeVisible();
  });

  test("demos page: every card follows the same structure and media width", async ({ page }) => {
    await page.goto("/demos");
    const cards = page.locator("article.demo-card");
    await expect(cards).toHaveCount(PROTOTYPES.length + DEMOS_ONLY.length + 1); // plus CampaignCrafter (last)
    for (let i = 0; i < (await cards.count()); i++) {
      const card = cards.nth(i);
      await expect(card.locator("h2.demo-title")).toBeVisible();
      await expect(card.locator(".psi dt")).toHaveText(["Problem", "Solution", "Impact"]);
      await expect(card.locator(".demo-links a").first()).toBeVisible();
    }
    const video = await cards.last().locator("video").boundingBox();
    for (const [i, p] of PROTOTYPES.entries()) {
      const card = cards.nth(i + DEMOS_ONLY.length);
      await expect(card.locator("h2")).toContainText(p.name);
      await expect(card.locator("h2")).toHaveAttribute("id", p.anchor);
      await expect(card.locator(".card-org"), "no company label on a personal prototype").toHaveCount(0);
      await expectSafeNewTab(card.getByRole("link", { name: "Try it live ↗" }), p.live);
      await expectSafeNewTab(card.locator("a.demo-shot"), p.live);
      await expect(card.getByRole("link", { name: /Read the full case study/ })).toHaveAttribute("href", `/case-studies/${p.slug}`);
      const img = card.locator("a.demo-shot img");
      await img.scrollIntoViewIfNeeded();
      await expect(img).toHaveAttribute("alt", new RegExp(p.name));
      await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth)).toBe(1280);
      // Media in every card is the same width, so the page reads as one consistent list.
      const shot = await card.locator("a.demo-shot").boundingBox();
      expect(Math.abs(shot.width - video.width), p.name).toBeLessThanOrEqual(1);
    }
  });

  test("work page: each prototype's case study is listed and the filter counts match", async ({ page }) => {
    await page.goto("/work");
    for (const p of PROTOTYPES) {
      const card = page.locator('[data-kind="case-study"]', { hasText: p.name });
      await expect(card).toHaveCount(1);
      await expect(card.locator("h3 a")).toHaveAttribute("href", `/case-studies/${p.slug}`);
    }
    const caseStudies = await page.locator('[data-kind="case-study"]').count();
    const all = caseStudies + (await page.locator('[data-kind="assignment"]').count());
    await expect(page.locator('[data-filter="case-study"] .count')).toHaveText(String(caseStudies));
    await expect(page.locator('[data-filter="all"] .count')).toHaveText(String(all));
  });

  for (const p of PROTOTYPES) {
    test(`${p.name} case study: content, links and image`, async ({ page }) => {
      await page.goto(`/case-studies/${p.slug}`);
      await expect(page.locator("h1")).toContainText(p.name);
      await expect(page.locator(".nav-links a[aria-current=page]")).toHaveText("Work");
      for (const h of ["The problem", "How I approached it", "The solution", "Results", "What I learned"]) {
        await expect(page.getByRole("heading", { level: 2, name: h })).toBeVisible();
      }
      await expectSafeNewTab(page.getByRole("link", { name: "Try it live ↗" }), p.live);
      await expectSafeNewTab(page.getByRole("link", { name: "Source on GitHub ↗" }), p.repo);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/case-studies/${p.slug}$`));
      const img = page.locator("a.case-shot img");
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth)).toBe(1280);
    });
  }

  // CampaignCrafter keeps its video card and its own case study; the rebuilt prototype is linked from both.
  test("CampaignCrafter: live links are safe, and the rebuild isn't confused with the original", async ({ page }) => {
    const live = "https://campaign-crafter.apps.jayantgoswami.com/";
    await page.goto("/demos");
    const card = page.locator("article.demo-card", { hasText: "CampaignCrafter" });
    await expectSafeNewTab(card.getByRole("link", { name: "Try it live ↗" }), live);
    await expect(card.locator("video")).toBeVisible();
    await expect(card).toContainText("my own rebuild");
    await expect(card).toContainText("with the original proof of concept");
    await page.goto("/case-studies/campaigncrafter");
    await expectSafeNewTab(page.getByRole("link", { name: "Try it live ↗" }), live);
    await expectSafeNewTab(page.getByRole("link", { name: "Source on GitHub ↗" }), "https://github.com/jayant4202/campaign-crafter");
    await expect(page.locator(".prose")).toContainText("The results below are from the original.");
  });

  // Prototypes with a Demos card but no case study, so they aren't in PROTOTYPES. In page order.
  for (const [i, p] of DEMOS_ONLY.entries()) test(`${p.name}: the card links safely and says what is simulated`, async ({ page }) => {
    const live = `https://${p.slug}.apps.jayantgoswami.com/`;
    await page.goto("/demos");
    const card = page.locator("article.demo-card").nth(i);
    await expect(card.locator("h2")).toContainText(p.name);
    await expectSafeNewTab(card.getByRole("link", { name: "Try it live ↗" }), live);
    await expectSafeNewTab(card.locator("a.demo-shot"), live);
    await expectSafeNewTab(card.getByRole("link", { name: "Source on GitHub ↗" }), `https://github.com/jayant4202/${p.slug}`);
    for (const text of p.says) await expect(card).toContainText(text);
    const img = card.locator("a.demo-shot img");
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth)).toBe(1280);
    await page.goto("/privacy");
    await expect(page.locator("main")).toContainText(`${p.name} sets no cookies`);
  });

  test("sitemap lists every prototype case study", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    for (const p of PROTOTYPES) expect(xml).toContain(`/case-studies/${p.slug}</loc>`);
  });

  test("every link to a hosted prototype opens safely in a new tab", async ({ page }) => {
    for (const path of ["/", "/demos", "/work", "/case-studies/campaigncrafter", ...PROTOTYPES.map((p) => `/case-studies/${p.slug}`)]) {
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
