import { test, expect } from "@playwright/test";

// SEO-005: Google indexes a video only on a page where it is the main content (a "watch page").
// The CampaignCrafter demo has its own page, with VideoObject data and a video sitemap entry.

const WATCH = "/videos/campaigncrafter-demo";
const VIDEO = "/assets/video/campaigncrafter-demo.mp4";
const onlyOnce = (testInfo) => test.skip(testInfo.project.name !== "chromium", "page structure is browser-independent");

test("the watch page leads with the video and nothing else competes with it", async ({ page }, testInfo) => {
  onlyOnce(testInfo);
  await page.goto(WATCH);
  const main = page.locator("main");
  await expect(main.locator("video")).toHaveCount(1);
  await expect(main.locator("video source")).toHaveAttribute("src", VIDEO);
  await expect(main.locator("iframe, img:not(video img)")).toHaveCount(0);
  // The player is the first content after the heading, and visible without scrolling.
  const video = main.locator("video");
  const box = await video.boundingBox();
  expect(box.y).toBeLessThan(page.viewportSize().height);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/videos\/campaigncrafter-demo$/);
});

test("the watch page describes the video with complete VideoObject data", async ({ page, request }, testInfo) => {
  onlyOnce(testInfo);
  await page.goto(WATCH);
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  expect(data["@type"]).toBe("VideoObject");
  for (const key of ["name", "description", "thumbnailUrl", "uploadDate", "duration", "contentUrl"]) {
    expect(data[key], key).toBeTruthy();
  }
  expect(data.duration).toMatch(/^PT(\d+M)?\d+S$/);
  expect(data.uploadDate).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
  expect(new URL(data.contentUrl).pathname).toBe(VIDEO);
  for (const url of [data.thumbnailUrl, data.contentUrl]) {
    const r = await request.head(new URL(url).pathname);
    expect(r.status(), url).toBe(200);
  }
});

test("the sitemap lists the watch page with its video", async ({ request }, testInfo) => {
  onlyOnce(testInfo);
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain('xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"');
  const entry = xml.match(/<url>\s*<loc>[^<]*\/videos\/campaigncrafter-demo<\/loc>[\s\S]*?<\/url>/);
  expect(entry, "watch page entry").not.toBeNull();
  for (const tag of ["thumbnail_loc", "title", "description", "content_loc"]) {
    expect(entry[0], tag).toMatch(new RegExp(`<video:${tag}>[^<]+</video:${tag}>`));
  }
  expect(entry[0]).toContain(`${VIDEO}</video:content_loc>`);
});

test("Home, Demos and the case study link to the watch page", async ({ page }, testInfo) => {
  onlyOnce(testInfo);
  for (const path of ["/", "/demos", "/case-studies/campaigncrafter"]) {
    await page.goto(path);
    await expect(page.locator(`main a[href="${WATCH}"]`).first(), path).toBeAttached();
  }
});

test("the watch page video downloads nothing until played", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Playwright WebKit (no H.264) probes MP4 sources regardless of preload; real Safari honours preload=\"none\"");
  const videoRequests = [];
  page.on("request", (r) => { if (r.url().includes("/assets/video/")) videoRequests.push(r.url()); });
  await page.goto(WATCH, { waitUntil: "load" });
  await page.waitForTimeout(500);
  expect(videoRequests).toEqual([]);
});
