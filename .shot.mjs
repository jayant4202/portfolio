import { chromium } from "@playwright/test";
const [,, out, ...paths] = process.argv;
const b = await chromium.launch();
const theme = process.env.THEME || "dark";
const vw = Number(process.env.VW || 1280);
const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: vw, height: 900 }, colorScheme: theme, deviceScaleFactor: 1 });
const p = await ctx.newPage();
for (const path of paths) {
  await p.goto("https://localhost:8788" + path, { waitUntil: "networkidle" });
  await p.evaluate((t) => { try { localStorage.setItem("theme", t); } catch {} document.documentElement.setAttribute("data-theme", t); }, theme);
  await p.waitForTimeout(300);
  const name = path.replace(/\W+/g, "_") || "home";
  await p.screenshot({ path: `${out}/${name}-${theme}-${vw}.png`, fullPage: process.env.FULL === "1" });
  console.log(`${out}/${name}-${theme}-${vw}.png`);
}
await b.close();
