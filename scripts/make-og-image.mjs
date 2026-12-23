// Renders the link-preview image (what WhatsApp, LinkedIn, Slack and others show when the site is
// shared) from HTML, so it uses the site's own background, colours and wording:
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
  initials: "JG",
  name: "Jayant Goswami",
  lead: "I turn complex problem statements into",
  highlight: "structured, shippable products.",
  tags: "AI prototypes · Functional PRDs · BITS Pilani",
  site: "jayantgoswami.com",
};
const OUT = "assets-src/og-image-source.png";
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const art = `data:image/svg+xml;base64,${readFileSync("public/assets/img/ai-network-static.svg").toString("base64")}`;

const card = ({ eyebrow, title, lead, highlight, tags }) => `<!doctype html><meta charset="utf-8"><style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body { position: relative; background: #0b0f17; color: #e7ebf3;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, Helvetica, Arial, sans-serif; }
  .bg { position: absolute; inset: 0;
    background: url("${art}") center / cover no-repeat,
      radial-gradient(520px 300px at 10% 0%, rgba(52,211,153,.22), transparent 70%),
      radial-gradient(560px 340px at 100% 20%, rgba(96,165,250,.2), transparent 70%),
      radial-gradient(620px 360px at 60% 115%, rgba(167,139,250,.18), transparent 70%); }
  .wrap { position: absolute; inset: 0; padding: 64px 72px; display: flex; flex-direction: column; }
  .mark { width: 84px; height: 84px; border-radius: 20px; display: grid; place-items: center; font-weight: 800;
    font-size: 34px; color: #0b0f17; background: linear-gradient(135deg, #34d399, #60a5fa); }
  h1 { margin: 40px 0 18px; font-size: 76px; letter-spacing: -.02em; line-height: 1.02; }
  h1.title { font-size: 60px; line-height: 1.08; max-width: 1050px; margin-top: 28px; }
  .eyebrow { margin-top: 36px; font-size: 24px; letter-spacing: .08em; text-transform: uppercase; color: #34d399; font-weight: 700; }
  p { margin: 0; font-size: 36px; line-height: 1.3; color: #c9d1e0; max-width: 980px; }
  .grad { background: linear-gradient(90deg, #34d399, #60a5fa 60%, #a78bfa); -webkit-background-clip: text;
    background-clip: text; color: transparent; font-weight: 700; }
  .foot { margin-top: auto; display: flex; justify-content: space-between; align-items: center; font-size: 24px; color: #9aa4b6; }
  .site { color: #e7ebf3; font-weight: 600; }
</style><div class="bg"></div><div class="wrap">
  <div class="mark">${esc(TEXT.initials)}</div>
  ${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div><h1 class="title">${esc(title)}</h1>`
    : `<h1>${esc(title)}</h1><p>${esc(lead)} <span class="grad">${esc(highlight)}</span></p>`}
  <div class="foot"><span>${esc(tags)}</span><span class="site">${esc(TEXT.site)}</span></div>
</div>`;

const CASES = "public/case-studies";
const OG_DIR = "public/assets/img/og";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const shoot = async (html) => { await page.setContent(html, { waitUntil: "load" }); return page.screenshot({ type: "png" }); };

  writeFileSync(OUT, await shoot(card({ title: TEXT.name, lead: TEXT.lead, highlight: TEXT.highlight, tags: TEXT.tags })));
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
    await sharp(await shoot(card({ eyebrow: "Case study · Jayant Goswami", title, tags: TEXT.tags })))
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
