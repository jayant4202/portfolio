import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

// Published files must not leak data their authors didn't mean to publish: location, camera or
// software details in photos, and local file paths, usernames or design IDs in PDF metadata.
// Fix a failure with `node scripts/strip-metadata.mjs <file.jpg>` (lossless) or re-export the PDF.
function files(dir, re) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p, re) : re.test(f) ? [p] : [];
  });
}

describe("published images carry no EXIF, XMP or IPTC metadata", () => {
  const images = files("public", /\.(jpe?g|png|webp|avif)$/i);
  it("finds the images", () => expect(images.length).toBeGreaterThan(10));
  it.each(images)("%s", async (file) => {
    const m = await sharp(file).metadata();
    expect({ exif: !!m.exif, xmp: !!m.xmp, iptc: !!m.iptc }).toEqual({ exif: false, xmp: false, iptc: false });
  });
});

describe("published PDFs carry no local paths or tool identifiers in their metadata", () => {
  const pdfs = files("public", /\.pdf$/i);
  it.each(pdfs)("%s", (file) => {
    const raw = readFileSync(file, "latin1");
    expect(raw).not.toMatch(/\/Users\/[A-Za-z0-9._-]+|[A-Z]:\\\\Users\\\\/);
    // Producer strings with an OS build number, and Canva design IDs in Keywords.
    expect(raw).not.toMatch(/\/Producer \(macOS Version/);
    expect(raw).not.toMatch(/\/Keywords \([A-Za-z0-9_-]{11},/);
  });
});
