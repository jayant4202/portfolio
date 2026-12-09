// Generates the browser-tab and home-screen icons from the profile photo master, so every browser
// shows the same face in its tab:
//
//   node scripts/make-icons.mjs        (also run by `npm run images`)
//
// Outputs:
//   public/favicon.ico                     16, 32 and 48 px, round crop (legacy browsers, Windows, and
//                                          any browser that asks for /favicon.ico before reading HTML)
//   public/assets/img/favicon-32.png       32 px, round crop: tab icon in Chrome, Edge, Firefox, Safari 15+
//   public/assets/img/favicon-192.png      192 px, round crop: Android tabs and shortcuts
//   public/assets/img/apple-touch-icon.png 180 px, square and opaque (iOS rounds the corners itself and
//                                          shows black behind transparency)
import sharp from "sharp";
import { writeFileSync, statSync } from "node:fs";

const MASTER = "public/assets/img/jayant-goswami.jpg";
const DIR = "public/assets/img";

// At 16–32 px a whole-portrait crop makes the face a few pixels wide, so crop to head and shoulders
// (FACE is a square region of the 720 px master; adjust it if the photo changes).
const FACE = { left: 140, top: 0, width: 460, height: 460 };
const square = (size) => sharp(MASTER).extract(FACE).resize(size, size, { fit: "cover" });
async function round(size) {
  const mask = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`);
  return square(size).composite([{ input: mask, blend: "dest-in" }]).png({ compressionLevel: 9, palette: size <= 48 ? false : true }).toBuffer();
}

const out = (f, buf) => { writeFileSync(f, buf); console.log(`  ${f.padEnd(42)} ${(statSync(f).size / 1024).toFixed(1)} KB`); };

out(`${DIR}/favicon-32.png`, await round(32));
out(`${DIR}/favicon-192.png`, await round(192));
out(`${DIR}/apple-touch-icon.png`, await square(180).flatten({ background: "#0b0f17" }).png({ compressionLevel: 9, palette: true, quality: 90 }).toBuffer());

// ICO container holding PNG images (supported by every browser since IE Vista-era).
const sizes = [16, 32, 48];
const pngs = await Promise.all(sizes.map(round));
const header = Buffer.alloc(6); header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
let offset = 6 + 16 * sizes.length;
const entries = sizes.map((s, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(s === 256 ? 0 : s, 0); e.writeUInt8(s === 256 ? 0 : s, 1);
  e.writeUInt8(0, 2); e.writeUInt8(0, 3); e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
  e.writeUInt32LE(pngs[i].length, 8); e.writeUInt32LE(offset, 12);
  offset += pngs[i].length;
  return e;
});
out("public/favicon.ico", Buffer.concat([header, ...entries, ...pngs]));
