import { defineConfig, devices } from "@playwright/test";

// Post-deploy live suite: runs the same browser checks against a real deployment instead of the local
// server. Used by .github/workflows/smoke.yml after every production deploy (and daily), and by
// .github/workflows/preview.yml against a pull request's Cloudflare Pages preview.
//
//   LIVE_BASE_URL=https://jayantgoswami.com npm run test:live
//   LIVE_BASE_URL=https://<id>.portfolio-jg.pages.dev PROTOTYPE_PROBE_URL=https://oauth-atlas.<acct>.workers.dev npm run test:live
//
// LIVE_BASE_URL     the deployment to test (required).
// PROTOTYPE_PROBE_URL  where to check that a linked prototype is up. Optional: by default the link's own
//                   address. GitHub's runners are challenged by Bot Fight Mode on *.jayantgoswami.com, so
//                   CI passes the prototype's workers.dev address (same Worker, outside the zone).
const BASE = process.env.LIVE_BASE_URL;
if (!BASE || !/^https:\/\/[a-z0-9.-]+(:\d+)?$/.test(BASE)) {
  throw new Error("Set LIVE_BASE_URL to the deployment to test, e.g. https://jayantgoswami.com (no trailing slash).");
}

export default defineConfig({
  testDir: "tests/live",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 1, // the network between the runner and the edge is not ours; one retry, reported as flaky
  workers: process.env.CI ? 3 : undefined,
  timeout: 60_000,
  reporter: process.env.CI ? [["github"], ["html", { open: "never", outputFolder: "playwright-report-live" }]] : [["list"]],
  use: {
    baseURL: BASE,
    ignoreHTTPSErrors: /localhost/.test(BASE), // local rehearsal against `npm run dev` only
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, grepInvert: /@network/ },
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, grepInvert: /@network/ },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, grepInvert: /@network/ },
    { name: "tablet", use: { ...devices["iPad Mini"] }, grepInvert: /@network/ },
    { name: "mobile-chrome", use: { ...devices["Pixel 7"] }, grepInvert: /@network/ },
    { name: "mobile-safari", use: { ...devices["iPhone 14"] }, grepInvert: /@network/ },
    // Slow network: Chromium with CDP throttling to "Slow 3G"-like conditions (see live.spec.js).
    { name: "slow-network", use: { ...devices["Pixel 7"] }, grep: /@network/ },
  ],
});
