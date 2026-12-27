// Regenerates the favicon and PWA icons from the one logo definition in src/lib/logo.ts.
// Run with: node scripts/build-icons.mjs
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { logoSvgString } from "../src/lib/logo.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const icons = path.join(root, "public", "icons");

writeFileSync(path.join(root, "src", "app", "icon.svg"), logoSvgString({ rounded: true }));

// Give the files a new version suffix whenever the logo changes: installed apps only look for a new icon at a new address.
const targets = [
  // "any" icons keep the rounded tile on a transparent background.
  { file: "icon-192-v3.png", size: 192, svg: logoSvgString({ rounded: true }) },
  { file: "icon-512-v3.png", size: 512, svg: logoSvgString({ rounded: true }) },
  // iOS and maskable icons are full-bleed; the glyph is pulled in to stay inside the safe zone.
  { file: "apple-touch-icon-v3.png", size: 180, svg: logoSvgString({ rounded: false, glyphScale: 0.9 }) },
  { file: "icon-maskable-512-v3.png", size: 512, svg: logoSvgString({ rounded: false, glyphScale: 0.74 }) },
];

const browser = await chromium.launch();
for (const { file, size, svg } of targets) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: path.join(icons, file), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  await page.close();
  console.log("wrote", file);
}
await browser.close();
