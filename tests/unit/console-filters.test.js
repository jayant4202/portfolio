import { describe, it, expect } from "vitest";
import { fromRum, isRum, isOnHost, filterAnalytics, filterPageShield } from "../live/console-filters.js";

// The live suite hides two kinds of harmless Cloudflare console noise. These tests pin the exact
// messages browsers print (taken from real runs), and look-alikes that must never be hidden.
const PREVIEW = "https://8d1cf403.portfolio-jg.pages.dev/";
const RUM = "https://cloudflareinsights.com/cdn-cgi/rum";
const e = (text, loc = "") => ({ text, loc });

describe("analytics beacon errors (OPS-010)", () => {
  const real = [
    // Chromium (run 48366660023, the failure fixed in 1.7.2): the URL is followed by a quote
    e(`Access to XMLHttpRequest at '${RUM}' from origin 'https://8d1cf403.portfolio-jg.pages.dev' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.`),
    e("Failed to load resource: net::ERR_FAILED", RUM),
    // Firefox: followed by a full stop
    e(`Cross-Origin Request Blocked: The Same Origin Policy disallows reading the remote resource at ${RUM}. (Reason: CORS header 'Access-Control-Allow-Origin' missing). Status code: 404.`),
    // WebKit: followed by a space, and sometimes printed as "https: /host"
    e(`Fetch API cannot load ${RUM} due to access control checks.`),
    e("XMLHttpRequest cannot load https: /cloudflareinsights.com/cdn-cgi/rum due to access control checks."),
  ];
  it.each(real)("recognises %o", (entry) => expect(fromRum(entry)).toBe(true));

  const lookAlikes = [
    e("Failed to load https://cloudflareinsights.com.evil.example/cdn-cgi/rum"),
    e("Failed to load https://evil.example/?u=cloudflareinsights.com/cdn-cgi/rum"),
    e("Failed to load https://cloudflareinsights.com/cdn-cgi/rumble"),
    e("Failed to load http://cloudflareinsights.com/cdn-cgi/rum"),
    e("Failed to load resource", "https://cloudflareinsights.com.evil.example/cdn-cgi/rum"),
    e("TypeError: x is undefined"),
  ];
  it.each(lookAlikes)("does not recognise %o", (entry) => expect(fromRum(entry)).toBe(false));

  it("parses URLs: scheme, exact host and path", () => {
    expect(isRum(`${RUM}?x=1`)).toBe(true);
    expect(isRum("https://cloudflareinsights.com/other")).toBe(false);
    expect(isRum("not a url")).toBe(false);
    expect(isOnHost("https://a.example/x", "a.example")).toBe(true);
    expect(isOnHost("https://a.example.evil/x", "a.example")).toBe(false);
  });

  it("hides them only on a pages.dev deployment, and keeps every other error", () => {
    const cors = e("Origin https://8d1cf403.portfolio-jg.pages.dev is not allowed by Access-Control-Allow-Origin. Status code: 404");
    const other = e("TypeError: boom");
    const entries = [...real, cors, other];
    expect(filterAnalytics(PREVIEW, entries, true)).toEqual({ kept: [other], tolerated: entries.length - 1 });
    expect(filterAnalytics("https://jayantgoswami.com/", entries, true).kept).toHaveLength(entries.length);
    // A bare CORS message with no evidence the beacon was rejected is kept.
    expect(filterAnalytics(PREVIEW, [cors, other], false).kept).toHaveLength(2);
  });
});

describe("Page Shield report errors (OPS-013)", () => {
  const report = e("Fetch API cannot load https://csp-reporting.cloudflare.com/cdn-cgi/script_monitor/report?m=abc due to access control checks.");
  const lookAlike = e("Fetch API cannot load https://csp-reporting.cloudflare.com.evil.example/report due to access control checks.");
  it("hides them only on the custom domain", () => {
    expect(filterPageShield("https://jayantgoswami.com/work", [report])).toEqual({ kept: [], tolerated: 1 });
    expect(filterPageShield(PREVIEW, [report]).kept).toEqual([report]);
  });
  it("never hides a look-alike host", () => {
    expect(filterPageShield("https://jayantgoswami.com/", [lookAlike]).kept).toEqual([lookAlike]);
  });
});
