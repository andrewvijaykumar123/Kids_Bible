#!/usr/bin/env node
/**
 * Builds per-chapter Bible JSON for every supported public-domain translation.
 *
 * Usage:
 *   1. Download https://ebible.org/Scriptures/<id>_vpl.zip for each id in TRANSLATIONS and
 *      extract each to <src>/<id>/<id>_vpl.txt
 *   2. node scripts/bible/build.mjs --src path/to/sources [--only web,dra]
 *
 * Output (committed, so production builds never depend on a third-party download):
 *   public/bible/<translation>/<book-slug>/<chapter>.json   { number, verses: [{ number, text }] }
 *   src/content/bible/generated-manifest.json               translations, canons, counts, checksums
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

// code | slug | name | testament | section
const BOOK_ROWS = `
GEN|genesis|Genesis|old|Law
EXO|exodus|Exodus|old|Law
LEV|leviticus|Leviticus|old|Law
NUM|numbers|Numbers|old|Law
DEU|deuteronomy|Deuteronomy|old|Law
JOS|joshua|Joshua|old|History
JDG|judges|Judges|old|History
RUT|ruth|Ruth|old|History
1SA|1-samuel|1 Samuel|old|History
2SA|2-samuel|2 Samuel|old|History
1KI|1-kings|1 Kings|old|History
2KI|2-kings|2 Kings|old|History
1CH|1-chronicles|1 Chronicles|old|History
2CH|2-chronicles|2 Chronicles|old|History
EZR|ezra|Ezra|old|History
NEH|nehemiah|Nehemiah|old|History
EST|esther|Esther|old|History
JOB|job|Job|old|Wisdom
PSA|psalms|Psalms|old|Wisdom
PRO|proverbs|Proverbs|old|Wisdom
ECC|ecclesiastes|Ecclesiastes|old|Wisdom
SOL|song-of-solomon|Song of Solomon|old|Wisdom
ISA|isaiah|Isaiah|old|Prophets
JER|jeremiah|Jeremiah|old|Prophets
LAM|lamentations|Lamentations|old|Prophets
EZE|ezekiel|Ezekiel|old|Prophets
DAN|daniel|Daniel|old|Prophets
HOS|hosea|Hosea|old|Prophets
JOE|joel|Joel|old|Prophets
AMO|amos|Amos|old|Prophets
OBA|obadiah|Obadiah|old|Prophets
JON|jonah|Jonah|old|Prophets
MIC|micah|Micah|old|Prophets
NAH|nahum|Nahum|old|Prophets
HAB|habakkuk|Habakkuk|old|Prophets
ZEP|zephaniah|Zephaniah|old|Prophets
HAG|haggai|Haggai|old|Prophets
ZEC|zechariah|Zechariah|old|Prophets
MAL|malachi|Malachi|old|Prophets
MAT|matthew|Matthew|new|Gospels
MAR|mark|Mark|new|Gospels
LUK|luke|Luke|new|Gospels
JOH|john|John|new|Gospels
ACT|acts|Acts|new|Church
ROM|romans|Romans|new|Letters
1CO|1-corinthians|1 Corinthians|new|Letters
2CO|2-corinthians|2 Corinthians|new|Letters
GAL|galatians|Galatians|new|Letters
EPH|ephesians|Ephesians|new|Letters
PHI|philippians|Philippians|new|Letters
COL|colossians|Colossians|new|Letters
1TH|1-thessalonians|1 Thessalonians|new|Letters
2TH|2-thessalonians|2 Thessalonians|new|Letters
1TI|1-timothy|1 Timothy|new|Letters
2TI|2-timothy|2 Timothy|new|Letters
TIT|titus|Titus|new|Letters
PHM|philemon|Philemon|new|Letters
HEB|hebrews|Hebrews|new|Letters
JAM|james|James|new|Letters
1PE|1-peter|1 Peter|new|Letters
2PE|2-peter|2 Peter|new|Letters
1JO|1-john|1 John|new|Letters
2JO|2-john|2 John|new|Letters
3JO|3-john|3 John|new|Letters
JUD|jude|Jude|new|Letters
REV|revelation|Revelation|new|Vision
TOB|tobit|Tobit|old|Deuterocanon
JDT|judith|Judith|old|Deuterocanon
ESG|esther-greek|Esther (Greek)|old|Deuterocanon
WIS|wisdom-of-solomon|Wisdom of Solomon|old|Deuterocanon
SIR|sirach|Sirach|old|Deuterocanon
BAR|baruch|Baruch|old|Deuterocanon
EPJ|letter-of-jeremiah|Letter of Jeremiah|old|Deuterocanon
SUS|susanna|Susanna|old|Deuterocanon
BEL|bel-and-the-dragon|Bel and the Dragon|old|Deuterocanon
PRA|prayer-of-azariah|Prayer of Azariah|old|Deuterocanon
1MA|1-maccabees|1 Maccabees|old|Deuterocanon
2MA|2-maccabees|2 Maccabees|old|Deuterocanon
3MA|3-maccabees|3 Maccabees|old|Deuterocanon
4MA|4-maccabees|4 Maccabees|old|Deuterocanon
1ES|1-esdras|1 Esdras|old|Deuterocanon
4ES|2-esdras|2 Esdras|old|Deuterocanon
PRM|prayer-of-manasseh|Prayer of Manasseh|old|Deuterocanon
DNG|daniel-greek|Daniel (Greek)|old|Deuterocanon
`;

const BOOKS = new Map(
  BOOK_ROWS.trim()
    .split("\n")
    .map((row) => {
      const [code, slug, name, testament, section] = row.split("|");
      return [code, { code, slug, name, testament, section }];
    }),
);

const OT_PRE_WISDOM = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH";
const MINOR = "HOS JOE AMO OBA JON MIC NAH HAB ZEP HAG ZEC MAL";
const NT =
  "MAT MAR LUK JOH ACT ROM 1CO 2CO GAL EPH PHI COL 1TH 2TH 1TI 2TI TIT PHM HEB JAM 1PE 2PE 1JO 2JO 3JO JUD REV";
const list = (text) => text.split(/\s+/u).filter(Boolean);

const PROTESTANT = list(
  `${OT_PRE_WISDOM} EST JOB PSA PRO ECC SOL ISA JER LAM EZE DAN ${MINOR} ${NT}`,
);
const CATHOLIC_BASE = (esther, daniel) =>
  list(
    `${OT_PRE_WISDOM} TOB JDT ${esther} 1MA 2MA JOB PSA PRO ECC SOL WIS SIR ISA JER LAM BAR EZE ${daniel} ${MINOR} ${NT}`,
  );
const BRENTON_OT = list(
  "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH 1ES EZR ESG JDT TOB 1MA 2MA 3MA JOB PSA PRM PRO ECC SOL WIS SIR HOS JOE AMO OBA JON MIC NAH HAB ZEP HAG ZEC MAL ISA JER BAR LAM EPJ EZE DNG SUS BEL 4MA",
);

// Per-translation book name overrides where the source canon differs from the common one.
const BRENTON_OVERRIDES = { EZR: { slug: "ezra-nehemiah", name: "Ezra–Nehemiah" } };

/** numbering: "hebrew" (Protestant/Anglican/WEB-Catholic) or "greek" (Septuagint/Vulgate psalm numbers). */
const TRANSLATIONS = {
  web: {
    ebibleId: "eng-web",
    name: "World English Bible",
    abbreviation: "WEB",
    numbering: "hebrew",
    canon: PROTESTANT,
  },
  bbe: {
    ebibleId: "engBBE",
    name: "Bible in Basic English",
    abbreviation: "BBE",
    numbering: "hebrew",
    canon: PROTESTANT,
  },
  "web-c": {
    ebibleId: "eng-web-c",
    name: "World English Bible, Catholic edition",
    abbreviation: "WEB-C",
    numbering: "hebrew",
    canon: CATHOLIC_BASE("ESG", "DNG"),
  },
  dra: {
    ebibleId: "engDRA",
    name: "Douay-Rheims (Challoner, 1899)",
    abbreviation: "DRA",
    numbering: "greek",
    canon: CATHOLIC_BASE("EST", "DAN"),
  },
  kjv: {
    ebibleId: "eng-kjv",
    name: "King James Version with Apocrypha",
    abbreviation: "KJV",
    numbering: "hebrew",
    canon: [...PROTESTANT, ...list("TOB JDT ESG WIS SIR BAR SUS BEL PRA 1MA 2MA 1ES PRM 4ES")],
  },
  brenton: {
    ebibleId: "eng-Brenton",
    name: "Brenton Septuagint Translation (Old Testament)",
    abbreviation: "LXX",
    numbering: "greek",
    canon: BRENTON_OT,
    overrides: BRENTON_OVERRIDES,
  },
};

function argValue(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

const srcRoot = argValue("--src");
if (!srcRoot) {
  console.error("Missing --src <folder containing <id>/<id>_vpl.txt files>.");
  process.exit(1);
}
const only = argValue("--only")?.split(",");
const versePattern = /^([A-Z0-9]{3})\s+(\d+):(\d+)\s+(.+)$/u;
const outRoot = path.join(process.cwd(), "public", "bible");
const manifestPath = path.join(process.cwd(), "src", "content", "bible", "generated-manifest.json");

let manifest = { generatedAt: "", translations: {} };
try {
  manifest = JSON.parse(await readFile(manifestPath, "utf8"));
} catch {
  // First run.
}

for (const [id, definition] of Object.entries(TRANSLATIONS)) {
  if (only && !only.includes(id)) continue;
  const sourceFile = path.join(srcRoot, definition.ebibleId, `${definition.ebibleId}_vpl.txt`);
  const raw = await readFile(sourceFile);
  const checksum = createHash("sha256").update(raw).digest("hex");

  const parsed = new Map();
  for (const line of raw.toString("utf8").split(/\r?\n/u)) {
    const match = versePattern.exec(line.trim());
    if (!match) continue;
    const [, code, chapterText, verseText, text] = match;
    const chapters = parsed.get(code) ?? new Map();
    const chapterNumber = Number(chapterText);
    const verses = chapters.get(chapterNumber) ?? [];
    verses.push({ number: Number(verseText), text: text.trim() });
    chapters.set(chapterNumber, verses);
    parsed.set(code, chapters);
  }

  await rm(path.join(outRoot, id), { recursive: true, force: true });
  const books = [];
  let totalVerses = 0;
  let gaps = 0;

  for (const code of definition.canon) {
    const base = BOOKS.get(code);
    const chapters = parsed.get(code);
    if (!base || !chapters) throw new Error(`${id}: missing book ${code} in ${definition.ebibleId}`);
    const book = { ...base, ...(definition.overrides?.[code] ?? {}) };
    const directory = path.join(outRoot, id, book.slug);
    await mkdir(directory, { recursive: true });

    let verseCount = 0;
    const numbers = [...chapters.keys()].sort((a, b) => a - b);
    for (const number of numbers) {
      // Merge repeated verse numbers (split verses) and keep verses ordered.
      const merged = new Map();
      for (const verse of chapters.get(number)) {
        const existing = merged.get(verse.number);
        if (existing) existing.text = `${existing.text} ${verse.text}`;
        else merged.set(verse.number, { ...verse });
      }
      const verses = [...merged.values()].sort((a, b) => a.number - b.number);
      for (let expected = 1; expected <= verses[verses.length - 1].number; expected += 1) {
        if (!merged.has(expected)) gaps += 1;
      }
      verseCount += verses.length;
      await writeFile(path.join(directory, `${number}.json`), JSON.stringify({ number, verses }), "utf8");
    }
    totalVerses += verseCount;
    books.push({
      code: book.code,
      slug: book.slug,
      name: book.name,
      testament: book.testament,
      section: book.section,
      chapters: numbers.length,
      ...(numbers.every((value, index) => value === index + 1) ? {} : { chapterNumbers: numbers }),
      verses: verseCount,
    });
  }

  manifest.translations[id] = {
    ebibleId: definition.ebibleId,
    name: definition.name,
    abbreviation: definition.abbreviation,
    numbering: definition.numbering,
    license: "Public Domain",
    source: `https://ebible.org/Scriptures/${definition.ebibleId}_vpl.zip`,
    sourceSha256: checksum,
    totals: { books: books.length, chapters: books.reduce((n, b) => n + b.chapters, 0), verses: totalVerses, gaps },
    books,
  };
  console.log(`${id}: ${books.length} books, ${manifest.translations[id].totals.chapters} chapters, ${totalVerses} verses, ${gaps} numbering gaps`);
}

manifest.generatedAt = new Date().toISOString();
await writeFile(manifestPath, JSON.stringify(manifest, null, 1) + "\n", "utf8");
