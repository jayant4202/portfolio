import { test, expect } from "@playwright/test";

// BUG-004: the arrow at the bottom of a card must open the card's page, like the rest of the card.
// The hover nudge on the arrow is a CSS transform, which once lifted it above the card's stretched
// title link and made the arrow itself unclickable.

const desktop = (testInfo) => !testInfo.project.name.startsWith("mobile");

for (const path of ["/", "/work"]) {
  test(`every card arrow on ${path} sits on the card's link, even while hovered`, async ({ page }, testInfo) => {
    test.slow(); // one test visits every card; slow CI WebKit ran out of the default 30 s (TEST-010)
    await page.goto(path);
    const cards = page.locator("article.card.linked:visible");
    const n = await cards.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const card = cards.nth(i);
      const href = await card.locator("h3 a").getAttribute("href");
      const arrow = card.locator(".card-cta .arrow");
      await arrow.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" })); // clear of the phone bar
      const box = await arrow.boundingBox();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      if (desktop(testInfo)) await page.mouse.move(x, y); // trigger the hover nudge
      await page.waitForTimeout(250); // let the hover transition finish
      const linkUnder = await page.evaluate(([x, y]) => {
        const el = document.elementFromPoint(x, y);
        return el && el.closest("a") ? el.closest("a").getAttribute("href") : null;
      }, [x, y]);
      expect(linkUnder, `card ${i + 1} on ${path}`).toBe(href);
    }
  });
}

test("clicking the arrow on a Home prototype card opens Demos", async ({ page }) => {
  await page.goto("/");
  const card = page.locator("section", { hasText: "See a prototype" }).locator("article.card").first();
  const href = await card.locator("h3 a").getAttribute("href");
  const arrow = card.locator(".card-cta .arrow");
  await arrow.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" })); // clear of the phone bar
  // The page scrolls smoothly: wait until the arrow stops moving before clicking it.
  let box = await arrow.boundingBox();
  await expect.poll(async () => {
    const prev = box; box = await arrow.boundingBox();
    return prev.x === box.x && prev.y === box.y;
  }, { intervals: [100, 100, 200, 400] }).toBe(true);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(250);
  box = await arrow.boundingBox();
  const target = new RegExp(`${href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);
  await Promise.all([page.waitForURL(target), page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)]);
  await expect(page).toHaveURL(target);
});
