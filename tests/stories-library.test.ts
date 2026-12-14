import { describe, expect, it } from "vitest";
import { sceneSignature, sceneSpecFor } from "../src/components/scene/spec";
import { getStory } from "../src/content/stories";
import { LIBRARY_CATALOG, STORY_CATALOG, bibleOrderKey, getCatalogStory, kindFor } from "../src/content/stories/catalog";
import { listFullStorySlugs, readFullStoryFile } from "../src/content/stories/full-loader";
import { MERGED_DAY_REPLACEMENTS, MERGED_STORY_SLUGS } from "../src/content/stories/merged";
import { ERAS, eraOf } from "../src/components/story-map";
import { AGE_IDS } from "../src/content/types";

describe("story library", () => {
  it("adds library-only stories without touching the daily plan", () => {
    expect(STORY_CATALOG).toHaveLength(366);
    expect(LIBRARY_CATALOG.length).toBeGreaterThan(480);
    expect(new Set(LIBRARY_CATALOG.map((s) => s.slug)).size).toBe(LIBRARY_CATALOG.length);
    expect(LIBRARY_CATALOG.filter((s) => s.day === 0).length).toBe(LIBRARY_CATALOG.length - 366);
  });

  it("builds a readable story for every library entry", () => {
    for (const entry of LIBRARY_CATALOG) {
      const story = getStory(entry.slug);
      expect(story, entry.slug).toBeDefined();
      for (const age of AGE_IDS) expect(story!.variants[age].pages.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("flags deuterocanonical stories and sorts in Bible order", () => {
    expect(LIBRARY_CATALOG.filter((s) => s.deutero).map((s) => s.slug)).toContain("judith-saves-bethulia");
    const keys = LIBRARY_CATALOG.map((s) => bibleOrderKey(s.scripture));
    expect(keys).toEqual([...keys].sort((a, b) => a - b));
    expect(LIBRARY_CATALOG[0].scripture.startsWith("Genesis")).toBe(true);
  });

  it("classifies kinds", () => {
    expect(kindFor("Psalm 23:1 to 6")).toBe("poem");
    expect(kindFor("Romans 8:1 to 11")).toBe("teaching");
    expect(kindFor("Isaiah 40:1 to 31")).toBe("prophecy");
    expect(kindFor("1 Samuel 17:1 to 58")).toBe("story");
  });
});

describe("merged duplicates", () => {
  it("forwards old slugs to the kept story and keeps the plan at 365 days", () => {
    for (const [old, kept] of Object.entries(MERGED_STORY_SLUGS)) {
      expect(LIBRARY_CATALOG.some((s) => s.slug === old), `${old} removed`).toBe(false);
      expect(getStory(old)?.slug).toBe(kept);
      expect(getCatalogStory(old)?.slug).toBe(kept);
      const replacement = MERGED_DAY_REPLACEMENTS[old];
      expect(STORY_CATALOG.find((s) => s.slug === replacement)?.day).toBeGreaterThan(0);
    }
    expect(STORY_CATALOG.filter((s) => s.day > 0)).toHaveLength(366);
  });
});

describe("story map", () => {
  it("places every non-deuterocanonical story in exactly one era", () => {
    for (const entry of LIBRARY_CATALOG) {
      const era = eraOf(entry);
      if (entry.deutero) continue;
      expect(ERAS.some((e) => e.id === era), entry.scripture).toBe(true);
    }
    expect(eraOf({ scripture: "Matthew 5:1 to 16" })).toBe("jesus");
    expect(eraOf({ scripture: "Genesis 6:9 to 22" })).toBe("beginnings");
  });
});

describe("scene specs", () => {
  it("are deterministic and give most stories a distinct scene", () => {
    const signatures = LIBRARY_CATALOG.map((entry) => sceneSignature(sceneSpecFor(entry)));
    expect(sceneSpecFor(LIBRARY_CATALOG[3])).toEqual(sceneSpecFor(LIBRARY_CATALOG[3]));
    expect(new Set(signatures).size / signatures.length).toBeGreaterThan(0.55);
  });

  it("keeps figures and props within layout limits", () => {
    for (const entry of LIBRARY_CATALOG) {
      const spec = sceneSpecFor(entry);
      expect(spec.figs.length).toBeGreaterThan(0);
      expect(spec.figs.length).toBeLessThanOrEqual(3);
      expect(spec.props.length).toBeGreaterThan(0);
      expect(spec.props.length).toBeLessThanOrEqual(3);
    }
  });
});

const MIN_PAGES = { "3-5": 4, "6-8": 5, "9-12": 5, "13-15": 5, "16-18": 5 } as const;
const MIN_PAGE_CHARS = { "3-5": 60, "6-8": 90, "9-12": 120, "13-15": 120, "16-18": 120 } as const;
const GRAPHIC = /\b(blood|kill(ed|s|ing)?|murder|slaughter|corpse|naked|beheaded|rape)\b/iu;

describe("full story files", () => {
  const slugs = listFullStorySlugs();

  it("exist for the first batch", () => {
    expect(slugs.length).toBeGreaterThanOrEqual(14);
  });

  for (const slug of slugs) {
    it(`${slug} is complete, distinct across ages, and gentle for young readers`, () => {
      const full = readFullStoryFile(slug);
      expect(full, "valid shape").not.toBeNull();
      expect(getStory(slug), "slug is in the library").toBeDefined();
      expect(full!.source.length).toBeGreaterThan(10);
      expect(full!.quiz!.answer).toBeLessThan(full!.quiz!.options.length);
      const seen = new Set<string>();
      for (const age of AGE_IDS) {
        const v = full!.variants[age];
        expect(v.pages.length, `${age} pages`).toBeGreaterThanOrEqual(MIN_PAGES[age]);
        for (const page of v.pages) {
          expect(page.length, `${age} page length`).toBeGreaterThan(MIN_PAGE_CHARS[age]);
          expect(seen.has(page), "no copied pages").toBe(false);
          seen.add(page);
          if (age === "3-5" || age === "6-8") expect(GRAPHIC.test(page), `${age}: ${page}`).toBe(false);
        }
      }
    });
  }
});
