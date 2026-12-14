import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getBibleBook } from "@/content/bible/books";
import { getAdjacentChapterFor, pickChapter } from "@/lib/bible";
import {
  TRADITIONS,
  TRADITION_BIBLES,
  TRADITION_IDS,
  TRANSLATIONS,
  booksForTradition,
  chapterPath,
  convertPsalm,
  psalmGreekToHebrew,
  psalmHebrewToGreek,
  resolveSources,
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

describe("tradition-aware reading", () => {
  it("has catalogue entries (name and intro) for every book in every canon", () => {
    for (const translation of Object.values(TRANSLATIONS)) {
      for (const book of translation.books) {
        const entry = getBibleBook(book.slug);
        expect(entry, `${translation.id}/${book.slug}`).toBeDefined();
        expect(entry?.intro.length).toBeGreaterThan(10);
      }
    }
  });

  it("resolves the right translations per tradition", () => {
    expect(resolveSources("protestant", "genesis")).toMatchObject({ standard: "web", simple: "bbe" });
    expect(resolveSources("catholic", "genesis")).toMatchObject({ standard: "dra", simple: "web-c" });
    expect(resolveSources("orthodox", "genesis")).toMatchObject({ standard: "brenton", simple: "brenton" });
    expect(resolveSources("orthodox", "matthew")).toMatchObject({ standard: "web" });
    expect(resolveSources("anglican", "matthew")).toMatchObject({ standard: "kjv", simple: "web" });
  });

  it("falls back when a tradition's canon lacks a book", () => {
    expect(resolveSources("protestant", "tobit")?.standard).toBe("kjv");
    expect(resolveSources("orthodox", "nehemiah")?.standard).toBe("kjv");
    expect(resolveSources("protestant", "nonexistent")).toBeNull();
  });

  it("navigates by canon order and chapter numbers", () => {
    const genesis = getBibleBook("genesis")!;
    const nehemiah = getBibleBook("nehemiah")!;
    expect(getAdjacentChapterFor("catholic", nehemiah, 13, 1)).toMatchObject({ book: { slug: "tobit" }, chapter: 1 });
    expect(getAdjacentChapterFor("protestant", nehemiah, 13, 1)).toMatchObject({ book: { slug: "esther" }, chapter: 1 });
    expect(getAdjacentChapterFor("protestant", genesis, 1, -1)).toBeNull();
    expect(pickChapter([10, 11, 12], 1)).toBe(10);
    expect(pickChapter([1, 2, 4], 3)).toBe(2);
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

describe("choosing a Bible within a denomination", () => {
  it("uses the chosen Bible when the denomination offers it", () => {
    expect(resolveSources("catholic", "genesis", "web-c")?.standard).toBe("web-c");
    expect(resolveSources("catholic", "genesis", "dra")?.standard).toBe("dra");
    expect(resolveSources("protestant", "matthew", "kjv")?.standard).toBe("kjv");
  });

  it("ignores a Bible the denomination does not offer", () => {
    expect(resolveSources("catholic", "genesis", "kjv")?.standard).toBe("dra");
    expect(resolveSources("orthodox", "matthew", "brenton")?.standard).toBe("web");
  });

  it("keeps Protestant shelves at 66 books even with the KJV Apocrypha edition", () => {
    expect(booksForTradition("protestant", "standard", "kjv")).toHaveLength(66);
    expect(booksForTradition("anglican", "standard")).toHaveLength(80);
    expect(booksForTradition("catholic", "standard", "web-c")).toHaveLength(73);
  });

  it("offers at least one Bible for every denomination, all public domain", () => {
    for (const id of TRADITION_IDS) {
      expect(TRADITION_BIBLES[id].length).toBeGreaterThan(0);
      for (const bible of TRADITION_BIBLES[id]) expect(TRANSLATIONS[bible].license).toBe("Public Domain");
    }
  });
});