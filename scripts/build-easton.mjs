// Builds app/public/dictionary/easton/*.json from _backup/easton-raw/eastons.json
// Source: https://github.com/garydavenport73/eastons-bible-dictionary-json (Easton's Bible Dictionary, 1897, public domain)
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const rawPath = join(here, "..", "..", "_backup", "easton-raw", "eastons.json");
const outDir = join(here, "..", "public", "dictionary", "easton");
const MAX = 600;

const clean = (s) =>
  String(s)
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#?\w+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function truncate(text) {
  if (text.length <= MAX) return text;
  const cut = text.slice(0, MAX);
  const m = [...cut.matchAll(/[.!?]["')\]]?(?=\s|$)/g)].pop();
  if (m && m.index + m[0].length >= 60) return cut.slice(0, m.index + m[0].length);
  return cut.replace(/\s+\S*$/, "");
}

const raw = JSON.parse(readFileSync(rawPath, "utf8"));
const byLetter = {};
let count = 0;

for (const [term, defs] of Object.entries(raw)) {
  const t = clean(term);
  const list = Array.isArray(defs) ? defs : [defs];
  const text = clean(list.map((x) => (typeof x === "string" ? x : x?.definition ?? "")).join(" "));
  if (!t || !text) continue;
  if (/^see\b/i.test(text) && text.length < 25) continue;
  const letter = t[0].toLowerCase();
  if (!/^[a-z]$/.test(letter)) continue;
  (byLetter[letter] ??= []).push({ t, d: truncate(text) });
  count++;
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const letters = Object.keys(byLetter).sort();
let bytes = 0;
for (const l of letters) {
  byLetter[l].sort((a, b) => a.t.localeCompare(b.t, "en", { sensitivity: "base" }));
  const json = JSON.stringify(byLetter[l]);
  bytes += Buffer.byteLength(json);
  writeFileSync(join(outDir, `${l}.json`), json);
}
writeFileSync(join(outDir, "index.json"), JSON.stringify({ letters, count }));
console.log(`entries=${count} letters=${letters.length} bytes=${bytes}`);
