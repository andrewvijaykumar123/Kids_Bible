import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  TRADITIONS,
  TRANSLATIONS,
  booksForTradition,
  chapterPath,
  convertPsalm,
  psalmGreekToHebrew,
  psalmHebrewToGreek,
  type TraditionId,
  type TranslationId,
} from "@/content/bible/translations";

const publicRoot = path.join(process.cwd(), "public");
const readChapter = (translation: TranslationId, slug: string, chapter: number) =>
  JSON.parse(readFileSync(path.join(publicRoot, chapterPath(translation, slug, chapter)), "utf8")) as {
    number: number;
    verses: { number: number; text: string }[];
  };

describe("translation registry", () => {
  it("has the expected canon sizes", () => {
    expect(TRANSLATIONS.web.books).toHaveLength(66);
    expect(TRANSLATIONS.bbe.books).toHaveLength(66);
    expect(TRANSLATIONS["web-c"].books).toHaveLength(73);
    expect(TRANSLATIONS.dra.books).toHaveLength(73);
    expect(TRANSLATIONS.web.books.reduce((n, b) => n + b.chapters, 0)).toBe(1189);
  });

  it("is public domain everywhere", () => {
    for (const translation of Object.values(TRANSLATIONS)) {
      expect(translation.license).toBe("Public Domain");
    }
  });

  it("writes a chapter file for every manifest chapter", () => {
    for (const translation of Object.values(TRANSLATIONS)) {
      for (const book of translation.books) {
        for (const chapter of book.chapterNumbers ?? Array.from({ length: book.chapters }, (_, i) => i + 1)) {
          const file = path.join(publicRoot, chapterPath(translation.id, book.slug, chapter));
          expect(existsSync(file), file).toBe(true);
        }
      }
    }
  });

  it("keeps verses ordered and non-empty", () => {
    for (const [id, slug, chapter] of [
      ["web", "genesis", 1],
      ["dra", "psalms", 22],
      ["web-c", "tobit", 1],
      ["brenton", "psalms", 151],
    ] as const) {
      const verses = readChapter(id, slug, chapter).verses;
      expect(verses.length).toBeGreaterThan(0);
      verses.forEach((verse, index) => {
        expect(verse.text.length).toBeGreaterThan(0);
        if (index > 0) expect(verse.number).toBeGreaterThan(verses[index - 1].number);
      });
    }
  });
});

describe("traditions", () => {
  const expectedBookCounts: Record<TraditionId, number> = {
    protestant: 66,
    catholic: 73,
    orthodox: 52 + 27,
    anglican: 66 + 14,
  };

  it.each(Object.keys(TRADITIONS) as TraditionId[])("%s shows a complete canon", (tradition) => {
    const standard = booksForTradition(tradition, "standard");
    expect(standard).toHaveLength(expectedBookCounts[tradition]);
    expect(new Set(standard.map((book) => book.slug)).size).toBe(standard.length);
  });

  it("puts the Catholic deuterocanon in the Old Testament", () => {
    const slugs = booksForTradition("catholic", "standard").map((book) => book.slug);
    expect(slugs.indexOf("tobit")).toBeLessThan(slugs.indexOf("matthew"));
    expect(slugs).toContain("wisdom-of-solomon");
  });
});

describe("psalm numbering", () => {
  it("maps Greek numbers to Hebrew", () => {
    expect(psalmGreekToHebrew(22)).toBe(23); // The Lord is my shepherd.
    expect(psalmGreekToHebrew(50)).toBe(51);
    expect(psalmGreekToHebrew(150)).toBe(150);
    expect(psalmGreekToHebrew(113)).toBe(114);
  });

  it("maps Hebrew numbers to Greek", () => {
    expect(psalmHebrewToGreek(23)).toBe(22);
    expect(psalmHebrewToGreek(51)).toBe(50);
    expect(psalmHebrewToGreek(10)).toBe(9);
    expect(psalmHebrewToGreek(147)).toBe(146);
  });

  it("round-trips outside the merged psalms", () => {
    for (let n = 1; n <= 150; n += 1) {
      if ([9, 10, 113, 114, 115, 116, 146, 147].includes(n)) continue;
      expect(psalmHebrewToGreek(psalmGreekToHebrew(n))).toBe(n);
    }
  });

  it("converts between translations", () => {
    expect(convertPsalm(23, TRANSLATIONS.web.numbering, TRANSLATIONS.dra.numbering)).toBe(22);
    expect(convertPsalm(22, TRANSLATIONS.dra.numbering, TRANSLATIONS.web.numbering)).toBe(23);
  });
});
