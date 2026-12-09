import { test, expect } from "@playwright/test";
import { allPages } from "./helpers.js";

// v1.7.1: every tab reads "Jayant Goswami - Product Manager" and shows the profile photo as its icon,
// in every browser. Page-specific titles live in og:title and the description instead.
const TITLE = "Jayant Goswami - Product Manager";

test.describe("browser tab identity", () => {
  test("every page has the same tab title and the photo icons", async ({ page }) => {
    for (const path of allPages()) {
      await page.goto(path);
      await expect(page, path).toHaveTitle(TITLE);
      const icons = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll(
        (ls) => ls.map((l) => ({ rel: l.rel, href: l.getAttribute("href"), sizes: l.getAttribute("sizes") })));
      expect(icons.map((i) => i.rel).sort(), path).toEqual(["apple-touch-icon", "icon", "icon", "icon"]);
      expect(icons.some((i) => i.href === "/favicon.ico"), path).toBe(true);
      expect(icons.some((i) => /\.svg/.test(i.href)), `${path}: the old "JG" SVG icon is gone`).toBe(false);
      await expect(page.locator('meta[name="apple-mobile-web-app-title"]'), path).toHaveAttribute("content", "Jayant Goswami");
    }
  });

  test("every icon loads as an image of the right size", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((ls) => ls.map((l) => l.href));
    for (const href of hrefs) {
      const res = await request.get(href);
      expect(res.status(), href).toBe(200);
      expect(res.headers()["content-type"], href).toMatch(/^image\//);
    }
    const sizes = await page.evaluate(async (urls) => Promise.all(urls.filter((u) => u.endsWith(".png")).map((u) => new Promise((ok) => {
      const img = new Image(); img.onload = () => ok([u.split("/").pop(), img.naturalWidth, img.naturalHeight]); img.onerror = () => ok([u, 0, 0]); img.src = u;
    }))), hrefs);
    for (const [name, w, h] of sizes) {
      expect(w, name).toBeGreaterThan(0);
      expect(w, name).toBe(h);
    }
  });

  test("/favicon.ico is served for browsers that ask before reading the page", async ({ request }) => {
    const res = await request.get("/favicon.ico");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toMatch(/^image\//);
    const body = await res.body();
    expect(body.readUInt16LE(2), "ICO type").toBe(1);
    expect(body.readUInt16LE(4), "three sizes: 16, 32, 48").toBe(3);
  });

});
