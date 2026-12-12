#!/usr/bin/env node
/**
 * Imports the complete 66-book World English Bible from eBible.org's VPL text.
 *
 * Usage:
 *   1. Download https://ebible.org/Scriptures/eng-web_vpl.zip
 *   2. Extract eng-web_vpl.txt
 *   3. node scripts/import-web-bible.mjs path/to/eng-web_vpl.txt
 *
 * The generated JSON is committed so production builds never depend on a
 * third-party download. The WEB is public domain; see src/content/bible/books.ts
 * and docs/CONTENT_AND_SAFETY.md for attribution and editorial constraints.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const CANON = [
  ["GEN", "genesis"],
  ["EXO", "exodus"],
  ["LEV", "leviticus"],
  ["NUM", "numbers"],
  ["DEU", "deuteronomy"],
  ["JOS", "joshua"],
  ["JDG", "judges"],
  ["RUT", "ruth"],
  ["1SA", "1-samuel"],
  ["2SA", "2-samuel"],
  ["1KI", "1-kings"],
  ["2KI", "2-kings"],
  ["1CH", "1-chronicles"],
  ["2CH", "2-chronicles"],
  ["EZR", "ezra"],
  ["NEH", "nehemiah"],
  ["EST", "esther"],
  ["JOB", "job"],
  ["PSA", "psalms"],
  ["PRO", "proverbs"],
  ["ECC", "ecclesiastes"],
  ["SOL", "song-of-solomon"],
  ["ISA", "isaiah"],
  ["JER", "jeremiah"],
  ["LAM", "lamentations"],
  ["EZE", "ezekiel"],
  ["DAN", "daniel"],
  ["HOS", "hosea"],
  ["JOE", "joel"],
  ["AMO", "amos"],
  ["OBA", "obadiah"],
  ["JON", "jonah"],
  ["MIC", "micah"],
  ["NAH", "nahum"],
  ["HAB", "habakkuk"],
  ["ZEP", "zephaniah"],
  ["HAG", "haggai"],
  ["ZEC", "zechariah"],
  ["MAL", "malachi"],
  ["MAT", "matthew"],
  ["MAR", "mark"],
  ["LUK", "luke"],
  ["JOH", "john"],
  ["ACT", "acts"],
  ["ROM", "romans"],
  ["1CO", "1-corinthians"],
  ["2CO", "2-corinthians"],
  ["GAL", "galatians"],
  ["EPH", "ephesians"],
  ["PHI", "philippians"],
  ["COL", "colossians"],
  ["1TH", "1-thessalonians"],
  ["2TH", "2-thessalonians"],
  ["1TI", "1-timothy"],
  ["2TI", "2-timothy"],
  ["TIT", "titus"],
  ["PHM", "philemon"],
  ["HEB", "hebrews"],
  ["JAM", "james"],
  ["1PE", "1-peter"],
  ["2PE", "2-peter"],
  ["1JO", "1-john"],
  ["2JO", "2-john"],
  ["3JO", "3-john"],
  ["JUD", "jude"],
  ["REV", "revelation"],
];

const sourcePath = process.argv[2];
if (!sourcePath) {
  console.error(
    "Missing VPL path.\nDownload https://ebible.org/Scriptures/eng-web_vpl.zip, extract it, then run:\n  node scripts/import-web-bible.mjs path/to/eng-web_vpl.txt",
  );
  process.exit(1);
}

const source = await readFile(sourcePath, "utf8");
const books = new Map();
const versePattern = /^([A-Z0-9]{3})\s+(\d+):(\d+)\s+(.+)$/u;

for (const rawLine of source.split(/\r?\n/u)) {
  const line = rawLine.trim();
  if (!line) continue;
  const match = versePattern.exec(line);
  if (!match) continue;

  const [, code, chapterText, verseText, text] = match;
  const book = books.get(code) ?? new Map();
  const chapterNumber = Number(chapterText);
  const verseNumber = Number(verseText);
  const chapter = book.get(chapterNumber) ?? [];

  chapter.push({ number: verseNumber, text: text.trim() });
  book.set(chapterNumber, chapter);
  books.set(code, book);
}

const outRoot = path.join(process.cwd(), "public", "bible-data");
await rm(outRoot, { recursive: true, force: true });
await mkdir(outRoot, { recursive: true });

const manifest = [];
let totalVerses = 0;
let totalChapters = 0;
let omittedVerses = 0;
const omittedReferences = [];

for (const [code, slug] of CANON) {
  const sourceBook = books.get(code);
  if (!sourceBook) throw new Error(`Missing canonical book: ${code}`);

  const chapters = [...sourceBook.keys()]
    .sort((a, b) => a - b)
    .map((chapterNumber) => {
      const verses = sourceBook.get(chapterNumber) ?? [];
      if (!verses.length) throw new Error(`${code} ${chapterNumber} has no verses`);
      let previous = 0;
      for (const verse of verses) {
        if (verse.number <= previous) {
          throw new Error(`${code} ${chapterNumber} has an out-of-order verse`);
        }
        previous = verse.number;
      }
      for (let verse = 1; verse <= previous; verse += 1) {
        if (!verses.some((item) => item.number === verse)) {
          omittedVerses += 1;
          omittedReferences.push(`${code} ${chapterNumber}:${verse}`);
        }
      }
      totalVerses += verses.length;
      totalChapters += 1;
      return { number: chapterNumber, verses };
    });

  await writeFile(
    path.join(outRoot, `${slug}.json`),
    JSON.stringify({ code, slug, chapters }),
    "utf8",
  );
  manifest.push({ code, slug, chapters: chapters.length, verses: chapters.reduce((sum, chapter) => sum + chapter.verses.length, 0) });
}

await writeFile(
  path.join(outRoot, "manifest.json"),
  JSON.stringify(
    {
      translation: "World English Bible",
      abbreviation: "WEB",
      edition: "2020 stable text",
      source: "https://ebible.org/eng-web/",
      license: "Public Domain",
      importedAt: new Date().toISOString(),
      books: manifest,
      totals: {
        books: manifest.length,
        chapters: totalChapters,
        verses: totalVerses,
        omittedVerses,
        omittedReferences,
      },
    },
    null,
    2,
  ) + "\n",
  "utf8",
);

console.log(
  `Imported ${manifest.length} books, ${totalChapters} chapters, ${totalVerses} verses into ${outRoot}`,
);
