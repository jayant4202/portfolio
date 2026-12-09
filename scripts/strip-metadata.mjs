// Removes EXIF, XMP and IPTC metadata from JPEG files without re-encoding them (pixel data is copied
// byte for byte). Photos can carry location, camera serial numbers and editing software; none of that
// belongs on a public site. Colour profiles (ICC) are kept so colours don't shift.
//
//   node scripts/strip-metadata.mjs <file.jpg>...
//
// tests/unit/assets.test.js fails if any published image carries such metadata again.
import { readFileSync, writeFileSync } from "node:fs";

function stripJpeg(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error("not a JPEG");
  const out = [buf.subarray(0, 2)];
  let i = 2, removed = 0;
  while (i < buf.length) {
    if (buf[i] !== 0xff) throw new Error(`bad marker at ${i}`);
    const marker = buf[i + 1];
    if (marker === 0xda) { out.push(buf.subarray(i)); break; } // start of scan: copy the rest unchanged
    const len = buf.readUInt16BE(i + 2);
    const seg = buf.subarray(i, i + 2 + len);
    const id = seg.subarray(4, 4 + 30).toString("latin1");
    const drop = (marker === 0xe1 && (id.startsWith("Exif") || id.startsWith("http://ns.adobe.com/xap/"))) // EXIF, XMP
      || marker === 0xed // APP13: Photoshop / IPTC
      || marker === 0xfe; // comment
    if (drop) removed++; else out.push(seg);
    i += 2 + len;
  }
  return { data: Buffer.concat(out), removed };
}

for (const file of process.argv.slice(2)) {
  const { data, removed } = stripJpeg(readFileSync(file));
  if (removed) writeFileSync(file, data);
  console.log(`${file}: removed ${removed} metadata segment(s)`);
}
