// Renders a 3D poster for every library story into public/posters.
// Usage: node scripts/build-posters.mjs [slug ...]   (no slugs = all stories)
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";

const out = path.join(process.cwd(), "public", "posters");
mkdirSync(out, { recursive: true });
const work = mkdtempSync(path.join(tmpdir(), "posters-"));
const bundle = path.join(work, "studio.js");
execFileSync("npx", ["-y", "esbuild@0.28.2", "scripts/posters/studio.ts", "--bundle", "--minify", "--alias:@=./src", `--outfile="${bundle}"`], { shell: true, stdio: ["ignore", "ignore", "inherit"] });
const code = readFileSync(bundle, "utf8");
rmSync(work, { recursive: true });

const browser = await chromium.launch({ channel: "chromium", args: ["--ignore-gpu-blocklist", "--enable-gpu", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])] });
const open = async () => {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  // The studio needs a real address so that it can fetch the 3D figures.
  await page.route("http://studio.test/**", (route) => {
    const { pathname } = new URL(route.request().url());
    return pathname.startsWith("/actors/") ? route.fulfill({ path: path.join(process.cwd(), "public", path.normalize(pathname)) }) : route.fulfill({ contentType: "text/html", body: "<!doctype html>" });
  });
  await page.goto("http://studio.test/");
  await page.setContent('<div id="host" style="width:640px;height:400px"></div>');
  await page.addScriptTag({ content: code });
  return page;
};
const first = await open();
const all = await first.evaluate(() => window.posterSlugs());
const wanted = process.argv.slice(2);
const queue = wanted.length ? all.filter((slug) => wanted.includes(slug)) : [...all];
const total = queue.length;
let bytes = 0;
const failed = [];

async function worker(page) {
  for (let slug = queue.shift(); slug; slug = queue.shift()) {
    try {
      const url = await page.evaluate((name) => window.makePoster(name), slug);
      if (!url.startsWith("data:image/webp")) throw new Error("not a webp image");
      const data = Buffer.from(url.split(",")[1], "base64");
      // A blank frame compresses to almost nothing.
      if (data.length < 3500) throw new Error(`suspiciously small (${data.length} bytes)`);
      writeFileSync(path.join(out, `${slug}.webp`), data);
      bytes += data.length;
    } catch (error) {
      failed.push(`${slug}: ${error.message.split("\n")[0]}`);
    }
  }
}
await Promise.all([worker(first), ...(await Promise.all([open(), open()])).map(worker)]);
await browser.close();
console.log(`${total - failed.length} of ${total} posters, ${(bytes / 1_048_576).toFixed(1)} MB`);
if (failed.length) {
  console.error(failed.join("\n"));
  process.exit(1);
}
