import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BIBLE_BOOKS,
  BIBLE_STATS,
  getBibleBook,
} from "@/content/bible/books";
import { BIBLE_GLOSSARY } from "@/content/bible/glossary";
import {
  bookmarkKey,
  clampChapter,
  formatBibleReference,
  getAdjacentChapter,
} from "@/lib/bible";
import { normalizeBbeVerses } from "@/lib/bible-simple";

const dataRoot = path.join(process.cwd(), "public", "bible-data");
const manifest = JSON.parse(
  readFileSync(path.join(dataRoot, "manifest.json"), "utf8"),
) as {
  translation: string;
  abbreviation: string;
  license: string;
  books: { code: string; slug: string; chapters: number; verses: number }[];
  totals: {
    books: number;
    chapters: number;
    verses: number;
    omittedVerses: number;
    omittedReferences: string[];
  };
};

interface StoredChapter {
  number: number;
  verses: { number: number; text: string }[];
}

interface StoredBook {
  code: string;
  slug: string;
  chapters: StoredChapter[];
}

describe("complete Bible content contract", () => {
  it("contains the canonical 66 books and 1,189 chapters", () => {
    expect(BIBLE_BOOKS).toHaveLength(66);
    expect(BIBLE_STATS).toEqual({ books: 66, chapters: 1189 });
    expect(manifest.translation).toBe("World English Bible");
    expect(manifest.abbreviation).toBe("WEB");
    expect(manifest.license).toBe("Public Domain");
    expect(manifest.totals.books).toBe(66);
    expect(manifest.totals.chapters).toBe(1189);
    expect(manifest.totals.verses).toBe(31098);
    expect(manifest.totals.omittedVerses).toBe(4);
    expect(manifest.totals.omittedReferences).toEqual([
      "LUK 17:36",
      "ACT 8:37",
      "ACT 15:34",
      "ACT 24:7",
    ]);
  });

  it("has unique, ordered books and matching chapter metadata", () => {
    expect(new Set(BIBLE_BOOKS.map((book) => book.code)).size).toBe(66);
    expect(new Set(BIBLE_BOOKS.map((book) => book.slug)).size).toBe(66);
    expect(new Set(BIBLE_BOOKS.map((book) => book.name)).size).toBe(66);
    expect(BIBLE_BOOKS.map((book) => book.order)).toEqual(
      Array.from({ length: 66 }, (_, index) => index + 1),
    );
    expect(BIBLE_BOOKS[0].name).toBe("Genesis");
    expect(BIBLE_BOOKS[65].name).toBe("Revelation");

    for (const book of BIBLE_BOOKS) {
      const fromManifest = manifest.books.find((item) => item.slug === book.slug);
      expect(fromManifest, `${book.slug} is missing from the imported manifest`).toBeDefined();
      expect(fromManifest?.code).toBe(book.code);
      expect(fromManifest?.chapters).toBe(book.chapters);
      expect(book.intro.length).toBeGreaterThan(15);
      expect(book.context.length).toBeGreaterThan(30);
    }
  });

  it("stores every chapter with ordered, non-empty verses", () => {
    for (const book of BIBLE_BOOKS) {
      const data = JSON.parse(
        readFileSync(path.join(dataRoot, `${book.slug}.json`), "utf8"),
      ) as StoredBook;
      expect(data.slug).toBe(book.slug);
      expect(data.chapters).toHaveLength(book.chapters);
      expect(data.chapters.map((chapter) => chapter.number)).toEqual(
        Array.from({ length: book.chapters }, (_, index) => index + 1),
      );

      for (const chapter of data.chapters) {
        expect(chapter.verses.length).toBeGreaterThan(0);
        let previous = 0;
        for (const verse of chapter.verses) {
          expect(verse.number).toBeGreaterThan(previous);
          expect(verse.text.trim().length).toBeGreaterThan(0);
          previous = verse.number;
        }
      }
    }
  });

  it("includes known verses and excludes the Apocrypha", () => {
    const genesis = JSON.parse(
      readFileSync(path.join(dataRoot, "genesis.json"), "utf8"),
    ) as StoredBook;
    const john = JSON.parse(
      readFileSync(path.join(dataRoot, "john.json"), "utf8"),
    ) as StoredBook;
    const revelation = JSON.parse(
      readFileSync(path.join(dataRoot, "revelation.json"), "utf8"),
    ) as StoredBook;

    expect(genesis.chapters[0].verses[0].text).toContain("In the beginning");
    expect(john.chapters[2].verses[15].text).toContain("For God so loved the world");
    expect(revelation.chapters[21].verses.at(-1)?.text).toContain("grace of the Lord");

    expect(manifest.books.some((book) => book.slug === "tobit")).toBe(false);
    expect(manifest.books.some((book) => book.slug === "1-maccabees")).toBe(false);
    expect(() => readFileSync(path.join(dataRoot, "tobit.json"))).toThrow();
  });

  it("provides a child-facing glossary and continuous chapter navigation", () => {
    expect(BIBLE_GLOSSARY.length).toBeGreaterThanOrEqual(40);
    expect(new Set(BIBLE_GLOSSARY.map((entry) => entry.id)).size).toBe(
      BIBLE_GLOSSARY.length,
    );
    for (const entry of BIBLE_GLOSSARY) {
      expect(entry.term.length).toBeGreaterThan(1);
      expect(entry.definition.length).toBeGreaterThan(15);
      expect(entry.little.length).toBeGreaterThan(8);
    }

    const genesis = getBibleBook("genesis");
    expect(genesis).toBeDefined();
    if (!genesis) return;
    expect(clampChapter(genesis, "999")).toBe(50);
    expect(clampChapter(genesis, "0")).toBe(1);
    expect(formatBibleReference(genesis, 1, 1)).toBe("Genesis 1:1");
    expect(bookmarkKey(genesis, 1)).toBe("genesis:1");
    expect(getAdjacentChapter(genesis, 50, 1)).toMatchObject({
      book: { slug: "exodus" },
      chapter: 1,
    });
    expect(getAdjacentChapter(genesis, 1, -1)).toBeNull();
  });

  it("normalizes the simple reading and strips BBE headings", () => {
    const verses = normalizeBbeVerses({
      verses: [
        { number: 2, text: "  He gives me rest.  " },
        { verse: 1, text: "<A Psalm. Of David.> The Lord takes care of me." },
        { verse: 2, text: "He gives me rest." },
        { verse: 0, text: "Ignored" },
      ],
    });
    expect(verses).toEqual([
      { number: 1, text: "The Lord takes care of me." },
      { number: 2, text: "He gives me rest." },
    ]);
  });
});
