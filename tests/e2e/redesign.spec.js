import { test, expect } from "@playwright/test";
import { allPages } from "./helpers.js";

// 2.0.0, the redesign: layout at every supported size, the floating buttons, reading progress,
// Back after in-page links, filters in the address, the menu by keyboard, and a background that never moves.

const chromiumOnly = (testInfo) => test.skip(testInfo.project.name !== "chromium", "sets its own screen sizes, so it runs once");
const articles = allPages().filter((p) => /^\/(case-studies|assignments)\//.test(p));
const LINKEDIN = "https://www.linkedin.com/in/jayant-goswami/";

test.describe("layout at every supported size", () => {
  // The brief's widths, plus a phone on its side and 200% zoom of a 1280 px window.
  const SIZES = [[320, 640], [375, 812], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [844, 390], [640, 400]];
  for (const [width, height] of SIZES) {
    test(`no page overflows, hides the name or has a small tap target at ${width}x${height}`, async ({ page }, testInfo) => {
      chromiumOnly(testInfo);
      test.setTimeout(90_000); // every page in one test
      await page.setViewportSize({ width, height });
      for (const path of [...allPages(), "/no-such-page"]) {
        await page.goto(path);
        const measure = () => page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth - innerWidth,
          name: document.querySelector(".brand-name").getBoundingClientRect().width > 0,
          // Links inside a sentence are exempt (WCAG 2.5.8), and a card's title link covers the whole card.
          small: [...document.querySelectorAll("a, button")].filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width > 1 && getComputedStyle(e).display !== "inline" && !e.closest(".skip-link") && (r.width < 43.9 || r.height < 43.9);
          }).map((e) => e.textContent.trim() || e.getAttribute("aria-label")),
        }));
        expect(await measure(), path).toEqual({ overflow: 0, name: true, small: [] });
        // Fonts differ by device. Verdana (DejaVu Sans on Linux) is about the widest a visitor will have.
        await page.evaluate(() => document.documentElement.style.setProperty("--font", "Verdana, 'DejaVu Sans', sans-serif"));
        expect(await measure(), `${path} in a wide font`).toEqual({ overflow: 0, name: true, small: [] });
      }
    });
  }
});

test.describe("floating buttons", () => {
  test("every page has a contact button that opens LinkedIn safely", async ({ page }, testInfo) => {
    chromiumOnly(testInfo);
    for (const path of allPages()) {
      await page.goto(path);
      const contact = page.getByRole("link", { name: "Contact me on LinkedIn (opens in a new tab)" });
      await expect(contact, path).toBeVisible();
      await expect(contact, path).toHaveAttribute("href", LINKEDIN);
      await expect(contact, path).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  test("back to top appears only after two screens, returns to the top and never overlaps the contact button", async ({ page }) => {
    await page.goto("/case-studies/lending-atlas");
    const top = page.getByRole("button", { name: "Back to top" });
    const jump = (screens) => page.evaluate((n) => window.scrollTo({ top: innerHeight * n, behavior: "instant" }), screens);
    await expect(top).toBeHidden();
    await jump(1.9);
    await expect(top).toBeHidden();
    await jump(2.1);
    await expect(top).toBeVisible();
    const a = await top.boundingBox(), b = await page.locator(".float-contact").boundingBox();
    expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true);
    await top.click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator(".brand")).toBeFocused();
    await expect(top).toBeHidden();
  });

  test("they never cover content, and the footer clears the phone bar", async ({ page }) => {
    for (const path of ["/", "/work", "/demos", "/case-studies/lending-atlas"]) {
      await page.goto(path);
      const covered = await page.evaluate(async () => {
        const out = new Set(), floats = document.querySelector(".floats");
        const isBar = floats.getBoundingClientRect().width >= innerWidth - 1;
        const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const hits = (sel) => {
          const boxes = (isBar ? [floats] : [...floats.children]).filter((f) => getComputedStyle(f).visibility !== "hidden").map((f) => f.getBoundingClientRect());
          for (const e of document.querySelectorAll(sel)) {
            const r = e.getBoundingClientRect();
            if (r.width && boxes.some((q) => r.right > q.left + 1 && r.left < q.right - 1 && r.bottom > q.top + 1 && r.top < q.bottom - 1)) out.add(e.textContent.trim().slice(0, 40));
          }
        };
        // Beside the content the buttons must stay clear at every scroll position. A bar is a solid
        // strip that content scrolls behind, so only the end of the page has to clear it.
        if (!isBar) for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
          scrollTo({ top: y, behavior: "instant" }); await frame(); hits("main :is(h1, h2, h3, p, li, .card, .btn)");
        }
        scrollTo({ top: 1e6, behavior: "instant" }); await frame(); hits(".site-footer :is(a, span)");
        return [...out];
      });
      expect(covered, path).toEqual([]);
    }
  });
});

test("tabbing through a page never leaves the focused item behind the header or the phone bar", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari skips links on Tab by default");
  await page.goto("/work");
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press("Tab");
    // The page scrolls smoothly to the focused item, so give it time to arrive.
    await expect.poll(() => page.evaluate(() => {
      const e = document.activeElement, box = (n) => n.getBoundingClientRect();
      if (!e.closest("main")) return null;
      const r = box(e), top = box(document.querySelector(".site-header")).bottom, bar = box(document.querySelector(".floats"));
      const bottom = bar.width >= innerWidth - 1 ? bar.top : innerHeight;
      return r.top < top - 1 || r.bottom > bottom + 1 ? e.textContent.trim() : null;
    }), { intervals: [50, 100, 200] }).toBeNull();
  }
});

test("the reading progress bar is on case studies and assignments only, and fills with the page", async ({ page }) => {
  for (const path of ["/", "/work", "/about", "/demos", "/privacy"]) {
    await page.goto(path);
    await expect(page.locator(".progress"), path).toHaveCount(0);
  }
  await page.goto(articles[0]);
  const scale = () => page.locator(".progress").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a);
  expect(await scale()).toBeLessThan(0.01);
  await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: "instant" }));
  await expect.poll(scale).toBeGreaterThan(0.99);
});

test("after using On this page, Back returns to the list, not to the same page", async ({ page }, testInfo) => {
  test.skip(/^(mobile|tablet)/.test(testInfo.project.name), "On this page is shown on wide screens only");
  await page.goto("/work?show=assignment");
  await page.locator('.card a[href="/assignments/korefi-payout-auditor"]').click();
  await expect(page.locator("h1")).toContainText("Payout Auditor");
  for (const id of ["what-i-found", "how-i-did-it"]) {
    await page.locator(`.toc a[href="#${id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.locator(`#${id}`)).toBeInViewport();
  }
  await page.goBack();
  await expect(page).toHaveURL(/\/work\?show=assignment$/);
});

test("Home goes from assignments to the closing message, and About holds experience and hobbies", async ({ page }) => {
  await page.goto("/");
  const headings = async () => (await page.locator("main h2").allTextContents()).map((t) => t.trim());
  expect(await headings()).toEqual(["See a prototype", "Featured case studies", "Recent assignments", "Looking for a product manager who ships?"]);
  await page.goto("/about");
  expect((await headings()).sort()).toEqual(["Education", "Experience", "Interests & hobbies", "Skills", "Volunteering & extracurriculars"]);
});

test("on About, education and skills sit below the photo, and volunteering below experience", async ({ page }) => {
  await page.goto("/about");
  const box = (sel) => page.locator(sel).boundingBox();
  const [photo, edu, skills, exp, vol] = [await box(".portrait"), await box("section[aria-labelledby=edu-h]"), await box("section[aria-labelledby=skills-h]"), await box(".about-exp"), await box(".about-vol")];
  const below = (a, b) => expect(a.y).toBeGreaterThanOrEqual(b.y + b.height - 1);
  below(edu, photo); below(skills, edu); below(vol, exp);
  if (page.viewportSize().width >= 992) {
    expect(Math.abs(edu.x - photo.x)).toBeLessThan(1); // same column as the photo
    expect(edu.x).toBeGreaterThan(exp.x + exp.width);
  }
});

test.describe("Work filters live in the address", () => {
  test("a link opens filtered, a click updates the address, and Back restores the list", async ({ page }) => {
    await page.goto("/work?show=assignment");
    await expect(page.locator('[data-kind="case-study"]').first()).toBeHidden();
    await expect(page.locator('[data-filter="assignment"]')).toHaveAttribute("aria-pressed", "true");
    await page.locator('[data-filter="case-study"]').click();
    await expect(page).toHaveURL(/\/work\?show=case-study$/);
    await page.goBack();
    await expect(page.locator('[data-kind="assignment"]').first()).toBeVisible();
    await expect(page.locator('[data-kind="case-study"]').first()).toBeHidden();
    await page.locator('[data-filter="all"]').click();
    await expect(page).toHaveURL(/\/work$/);
  });

  test("an unknown value shows everything", async ({ page }) => {
    await page.goto("/work?show=nonsense");
    await expect(page.locator('[data-filter="all"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-kind="case-study"]').first()).toBeVisible();
    await expect(page.locator('[data-kind="assignment"]').first()).toBeVisible();
  });
});

test("the phone menu works by keyboard: focus enters it, and leaving or Escape closes it", async ({ page }, testInfo) => {
  test.skip(!/^(mobile|tablet)/.test(testInfo.project.name), "the menu is for phones and tablets");
  await page.goto("/");
  const btn = page.locator("[data-menu-toggle]"), links = page.locator(".nav-links");
  await btn.focus();
  await page.keyboard.press("Enter");
  await expect(links.locator("a").first()).toBeFocused();
  await expect(btn).toHaveAttribute("aria-label", "Close menu");
  await page.keyboard.press("Escape");
  await expect(links).toBeHidden();
  await expect(btn).toBeFocused();
  await btn.click();
  await expect(links).toBeVisible();
  await page.locator(".brand").focus();
  await expect(links).toBeHidden();
});

test("each page has one h1 and at most one filled button; on Demos, every Try it live is filled", async ({ page }, testInfo) => {
  chromiumOnly(testInfo);
  for (const path of allPages()) {
    await page.goto(path);
    await expect(page.locator("h1"), path).toHaveCount(1);
    const filled = await page.locator(".btn-primary").allTextContents();
    if (path.startsWith("/demos")) {
      expect(filled).toEqual(Array(await page.getByRole("link", { name: /^Try it live/ }).count()).fill("Try it live ↗"));
      expect(filled.length).toBeGreaterThan(1);
    } else expect(filled.length, path).toBeLessThanOrEqual(1);
  }
});

test("the background is flat and still; the drawing is only in the Home and 404 heroes", async ({ page }) => {
  for (const [path, drawings] of [["/", 1], ["/no-such-page", 1], ["/work", 0], ["/about", 0], [articles[0], 0]]) {
    await page.goto(path);
    await expect(page.locator(".hero > svg.ground[aria-hidden=true]"), path).toHaveCount(drawings);
    await expect(page.locator("svg.ground"), path).toHaveCount(drawings);
    const state = await page.evaluate(() => ({
      image: getComputedStyle(document.body).backgroundImage,
      layers: ["::before", "::after"].map((p) => getComputedStyle(document.body, p).content),
      moving: document.getAnimations().filter((a) => !(a.effect?.target instanceof HTMLImageElement)).length,
    }));
    expect(state, path).toEqual({ image: "none", layers: ["none", "none"], moving: 0 });
  }
});

test("with reduced motion nothing animates and scrolling is instant", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/about");
  const motion = await page.evaluate(() => ({
    scroll: getComputedStyle(document.documentElement).scrollBehavior,
    durations: [...new Set([...document.querySelectorAll("*")].map((e) => getComputedStyle(e).transitionDuration))],
    animations: [...new Set([...document.querySelectorAll("*")].map((e) => getComputedStyle(e).animationName))],
  }));
  expect(motion).toEqual({ scroll: "auto", durations: ["0s"], animations: ["none"] });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("controls that need it stay hidden, and contact still works", async ({ page }) => {
    await page.goto("/case-studies/lending-atlas");
    await expect(page.locator("[data-top]")).toBeHidden();
    await expect(page.locator(".float-contact")).toHaveAttribute("href", LINKEDIN);
    await expect(page.locator(".prose h2").first()).toBeVisible();
  });
});
