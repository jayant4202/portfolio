// Renders the link-preview image (what WhatsApp, LinkedIn, Slack and others show when the site is
// shared) from HTML, so it uses the site's own drawing, colours and wording:
//
//   npm run og-image      (then: npm run images, which writes public/assets/img/og-image.jpg)
//
// Output: assets-src/og-image-source.png (1200×630). Edit the TEXT block below to change the wording.
// It also writes one preview per case study, public/assets/img/og/<slug>.jpg, titled with the page's
// <h1> (so a shared case-study link shows what it's about), and points that page's og:image at it.
// The build gives the image a content-hashed URL, so every change gets a new address and apps that
// cache previews fetch the new picture the next time they read the page.
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const TEXT = {
  name: "Jayant Goswami",
  lead: "I turn complex problem statements into structured, shippable products.",
  tags: "AI prototypes, functional PRDs, BITS Pilani",
  site: "jayantgoswami.com",
};
const OUT = "assets-src/og-image-source.png";
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// The site's own styles and the ground drawn in Home's hero, so previews always match the site.
const css = readFileSync("public/assets/css/style.css", "utf8");
const ground = readFileSync("public/index.html", "utf8").match(/<svg class="ground"[\s\S]*?<\/svg>/)?.[0];
if (!ground) throw new Error("public/index.html: the hero drawing (svg.ground) is missing");

const card = ({ eyebrow, title, text }) => `<!doctype html><html data-theme="dark"><meta charset="utf-8"><style>${css}
  body { width: 1200px; height: 630px; overflow: hidden; display: flex; flex-direction: column; }
  .copy { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 16px; padding: 0 72px; }
  .copy h1 { font-size: ${eyebrow ? 60 : 76}px; max-width: 1050px; }
  .copy p { font-size: 32px; line-height: 1.3; max-width: 980px; color: var(--muted); }
  .copy .foot { display: flex; justify-content: space-between; font-size: 24px; max-width: none; }
  .copy b { color: var(--text); }
  .ground { height: 250px; }
</style><div class="copy">
  ${eyebrow ? `<p>${esc(eyebrow)}</p>` : ""}<h1>${esc(title)}</h1>${text ? `<p>${esc(text)}</p>` : ""}
  <p class="foot"><span>${esc(TEXT.tags)}</span><b>${esc(TEXT.site)}</b></p>
</div>${ground}</html>`;

const CASES = "public/case-studies";
const OG_DIR = "public/assets/img/og";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const shoot = async (html) => { await page.setContent(html, { waitUntil: "load" }); return page.screenshot({ type: "png" }); };

  writeFileSync(OUT, await shoot(card({ title: TEXT.name, text: TEXT.lead })));
  console.log(`Wrote ${OUT}`);

  mkdirSync(OG_DIR, { recursive: true });
  for (const name of readdirSync(CASES).filter((n) => n.endsWith(".html") && !n.startsWith("_")).sort()) {
    const slug = name.replace(/\.html$/, "");
    const file = `${CASES}/${name}`;
    let html = readFileSync(file, "utf8");
    // The browser's parser reads the heading: decoding entities by hand can unescape text twice (CodeQL
    // js/double-escaping). DOMParser never runs the page's scripts or loads its files.
    const title = await page.evaluate((source) =>
      new DOMParser().parseFromString(source, "text/html").querySelector("h1")?.textContent.trim(), html);
    if (!title) throw new Error(`${file}: no <h1> to title the preview`);
    const jpg = `${OG_DIR}/${slug}.jpg`;
    await sharp(await shoot(card({ eyebrow: `Case study by ${TEXT.name}`, title })))
      .jpeg({ quality: 82, mozjpeg: true }).toFile(jpg);
    // Point the page's preview at its own image, described by its title.
    html = html
      .replace(/(<meta property="og:image" content="https:\/\/YOUR-DOMAIN\.com)\/assets\/img\/[^"]+"/, `$1/assets/img/og/${slug}.jpg"`)
      .replace(/<meta property="og:image:alt" content="[^"]*">/, () => `<meta property="og:image:alt" content="${esc(`Case study: ${title}`)}">`);
    writeFileSync(file, html);
    console.log(`Wrote ${jpg}`);
  }
} finally {
  await browser.close();
}
