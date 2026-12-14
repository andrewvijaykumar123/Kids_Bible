import { describe, expect, it } from "vitest";
import { splitSentences, wordEndAt } from "../src/lib/narrator";
import {
  computeStreak,
  dayKey,
  emptyReaderData,
  mergeReaderData,
  parseImport,
  parseReaderData,
  parseVerseKey,
  serializeExport,
} from "../src/lib/reader-store";
import { getGlossaryEntry } from "../src/content/bible/glossary";

describe("reader store validation", () => {
  it("drops malformed entries and clamps text", () => {
    const data = parseReaderData({
      highlights: { "john:3:16": { c: "gold", t: 5 }, "bad key": { c: "gold", t: 1 }, "john:3:17": { c: "pink", t: 1 } },
      notes: { "john:3:16": { text: "x".repeat(5000), t: 2 }, "john:1:1": { text: "  ", t: 2 } },
      bookmarks: { "john:3:16": 9, "nope": 3 },
      settings: { size: 99, theme: "night", rate: 9 },
    });
    expect(Object.keys(data.highlights)).toEqual(["john:3:16"]);
    expect(data.notes["john:3:16"].text).toHaveLength(2000);
    expect(Object.keys(data.notes)).toHaveLength(1);
    expect(Object.keys(data.bookmarks)).toEqual(["john:3:16"]);
    expect(data.settings.size).toBe(3);
    expect(data.settings.theme).toBe("night");
    expect(data.settings.rate).toBe(1);
  });

  it("returns empty data for non-objects", () => {
    expect(parseReaderData("x")).toEqual(emptyReaderData());
    expect(parseReaderData(null)).toEqual(emptyReaderData());
  });

  it("round-trips an export and rejects foreign or oversized files", () => {
    const data = parseReaderData({ highlights: { "psalms:23:1": { c: "blue", t: 7 } } });
    expect(parseImport(serializeExport(data))?.highlights["psalms:23:1"].c).toBe("blue");
    expect(parseImport('{"highlights":{}}')).toBeNull();
    expect(parseImport("not json")).toBeNull();
    expect(parseImport(" ".repeat(2_000_001))).toBeNull();
  });

  it("merges by newest timestamp", () => {
    const a = parseReaderData({ notes: { "john:1:1": { text: "old", t: 1 } } });
    const b = parseReaderData({ notes: { "john:1:1": { text: "new", t: 2 } } });
    expect(mergeReaderData(a, b).notes["john:1:1"].text).toBe("new");
    expect(mergeReaderData(b, a).notes["john:1:1"].text).toBe("new");
  });

  it("parses verse keys", () => {
    expect(parseVerseKey("1-john:4:8")).toEqual({ slug: "1-john", chapter: 4, verse: 8 });
    expect(parseVerseKey("john:3")).toBeNull();
  });
});

describe("streak", () => {
  const today = new Date(2026, 11, 14);
  const day = (offset: number) => dayKey(new Date(2026, 11, 14 + offset));
  it("counts consecutive days ending today or yesterday", () => {
    expect(computeStreak({ [day(0)]: 1, [day(-1)]: 1, [day(-2)]: 1 }, today)).toBe(3);
    expect(computeStreak({ [day(-1)]: 1, [day(-2)]: 1 }, today)).toBe(2);
    expect(computeStreak({ [day(-3)]: 1 }, today)).toBe(0);
  });
});

describe("narrator helpers", () => {
  it("splits verses into sentence chunks that rebuild the text", () => {
    const text = "In the beginning, God created the heavens and the earth. The earth was formless; it was empty!";
    const chunks = splitSentences(text);
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.map((c) => c.text).join("")).toBe(text);
    expect(text.slice(chunks[1].offset).startsWith(chunks[1].text)).toBe(true);
  });

  it("finds the end of a word", () => {
    expect(wordEndAt("Hello, world", 0)).toBe(5);
    expect(wordEndAt("Hello, world", 7)).toBe(12);
  });
});

describe("expanded glossary", () => {
  it("resolves new terms and aliases", () => {
    expect(getGlossaryEntry("tithes")?.id).toBe("tithe");
    expect(getGlossaryEntry("Manna")?.id).toBe("manna");
  });
});
