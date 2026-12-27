import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const nextDirectory = path.join(process.cwd(), ".next");
const buildManifest = JSON.parse(
  readFileSync(path.join(nextDirectory, "build-manifest.json"), "utf8"),
);
const chunksDirectory = path.join(nextDirectory, "static", "chunks");

const chunkFiles = readdirSync(chunksDirectory);
const rootFiles = buildManifest.rootMainFiles ?? [];
const rootBytes = rootFiles.reduce(
  (total, file) => total + gzipSync(readFileSync(path.join(nextDirectory, file))).length,
  0,
);
const cssBytes = chunkFiles
  .filter((file) => file.endsWith(".css"))
  .reduce(
    (total, file) =>
      total + gzipSync(readFileSync(path.join(chunksDirectory, file))).length,
    0,
  );
const allJavascript = chunkFiles.filter((file) => file.endsWith(".js"));
// The three.js chunk loads only on full-tier WebGL devices, so it has its own budget.
const isWebGlChunk = (file) =>
  readFileSync(path.join(chunksDirectory, file), "utf8").includes("WebGLRenderer");
const webglChunks = allJavascript.filter(isWebGlChunk);
const javascript = allJavascript.filter((file) => !webglChunks.includes(file));
const webglBytes = webglChunks.reduce(
  (total, file) => total + gzipSync(readFileSync(path.join(chunksDirectory, file))).length,
  0,
);
const largestChunk = javascript.reduce(
  (largest, file) => Math.max(largest, readFileSync(path.join(chunksDirectory, file)).length),
  0,
);
const totalJavascriptBytes = javascript.reduce(
  (total, file) =>
    total + gzipSync(readFileSync(path.join(chunksDirectory, file))).length,
  0,
);

const budgets = [
  ["root JavaScript (gzip)", rootBytes, 140 * 1024],
  ["all CSS (gzip)", cssBytes, 50 * 1024],
  ["largest JavaScript chunk (raw)", largestChunk, 240 * 1024],
  // Covers every route together, including support for TV and tablet browsers back to 2020. The Bible games and their questions load only on their own pages.
  ["all JavaScript chunks (gzip)", totalJavascriptBytes, 612 * 1024],
  ["lazy WebGL chunk (gzip)", webglBytes, 260 * 1024],
];

let failed = false;
for (const [label, value, budget] of budgets) {
  const passed = value <= budget;
  failed ||= !passed;
  console.log(
    `${passed ? "PASS" : "FAIL"} ${label}: ${Math.round(value / 1024)} KB / ${Math.round(budget / 1024)} KB`,
  );
}

if (failed) process.exitCode = 1;
