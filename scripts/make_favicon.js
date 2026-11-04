/**
 * Render the official antragplus logo mark to the app favicon.
 *  · src/app/icon.png        — 512×512 browser tab favicon (transparent bg, 6% padding)
 *  · src/app/apple-icon.png  — 180×180 apple touch icon (white bg, rounded feel preserved)
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..", "public", "brand", "logo-mark.svg");
const svg = fs.readFileSync(SRC);

(async () => {
  // Browser tab favicon — transparent, small breathing room so the glyph never touches edges
  await sharp(svg, { density: 2400 })
    .resize(452, 452, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({
      top: 30,
      bottom: 30,
      left: 30,
      right: 30,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .resize(512, 512)
    .png()
    .toFile(path.join(__dirname, "..", "src", "app", "icon.png"));

  // Apple touch icon — iOS flattens transparency onto black, so give it a white card
  await sharp(svg, { density: 2400 })
    .resize(140, 140, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({
      top: 20,
      bottom: 20,
      left: 20,
      right: 20,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    })
    .resize(180, 180)
    .png()
    .toFile(path.join(__dirname, "..", "src", "app", "apple-icon.png"));

  console.log("favicons written");
})();
