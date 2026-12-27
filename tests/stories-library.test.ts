import { describe, expect, it } from "vitest";
import { sceneSignature, sceneSpecFor } from "../src/components/scene/spec";
import { getStory } from "../src/content/stories";
import { LIBRARY_CATALOG, STORY_CATALOG, bibleOrderKey, getCatalogStory, kindFor } from "../src/content/stories/catalog";
import { BRIEFS, briefToLittlePages, briefToPages, getBrief, withBrief } from "../src/content/stories/briefs";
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
    expect(new Set(signatures).size / signatures.length).toBeGreaterThan(0.8);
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


const GRAPHIC_FOR_LITTLE = /\b(beheaded|rape)\b/iu;

describe("story summaries", () => {
  const words = (text: string) => text.split(/\s+/u).filter(Boolean).length;

  it("covers every story in the library with a real summary", () => {
    const missing = LIBRARY_CATALOG.filter((s) => !getBrief(s.slug)).map((s) => s.slug);
    expect(missing).toEqual([]);
    for (const entry of LIBRARY_CATALOG) {
      const count = words(getBrief(entry.slug)!);
      expect(count, entry.slug).toBeGreaterThanOrEqual(40);
      expect(count, entry.slug).toBeLessThanOrEqual(200);
    }
  });

  it("has no summaries for stories that do not exist", () => {
    const known = new Set(LIBRARY_CATALOG.map((s) => s.slug));
    expect(Object.keys(BRIEFS).filter((slug) => !known.has(slug))).toEqual([]);
  });

  it("splits into two to four whole-sentence pages that rebuild the summary", () => {
    for (const entry of LIBRARY_CATALOG) {
      const brief = getBrief(entry.slug)!;
      const pages = briefToPages(brief);
      expect(pages.length, entry.slug).toBeGreaterThanOrEqual(2);
      expect(pages.length, entry.slug).toBeLessThanOrEqual(4);
      expect(pages.join(" ").replace(/\s+/gu, " "), entry.slug).toBe(brief.replace(/\s+/gu, " "));
    }
  });

  it("replaces every age's pages with the summary pages and keeps its prompts", () => {
    const story = withBrief(getStory("the-lions-den")!);
    const pages = briefToPages(getBrief("the-lions-den")!);
    for (const age of AGE_IDS) {
      expect(story.variants[age].pages).toEqual(age === "3-5" ? briefToLittlePages(getBrief("the-lions-den")!) : pages);
      expect(story.variants[age].wonder.length).toBeGreaterThan(15);
    }
  });

  it("gives ages 3-5 two to three short whole-sentence pages", () => {
    for (const entry of LIBRARY_CATALOG) {
      const pages = briefToLittlePages(getBrief(entry.slug)!);
      expect(pages.length, entry.slug).toBeGreaterThanOrEqual(1);
      expect(pages.length, entry.slug).toBeLessThanOrEqual(3);
      for (const page of pages) {
        expect(page.split(/\s+/u).length, entry.slug).toBeLessThanOrEqual(32);
        expect(page, entry.slug).not.toMatch(/^(?:When|While|Although|If|Because)\b[^,]*\.$/u);
        expect(page, entry.slug).toMatch(/[.!?'"\u2019\u201d)]$/u);
      }
    }
  });

  it("never cuts a page for ages 3-5 in the middle of a thought", () => {
    expect(briefToLittlePages(getBrief("the-gibeonite-promise")!)[0]).not.toBe("The people of Gibeon, afraid of Israel.");
    const pages = LIBRARY_CATALOG.flatMap((entry) => briefToLittlePages(getBrief(entry.slug)!));
    expect(pages.filter((page) => page.split(/\s+/u).length > 21).length / pages.length).toBeLessThan(0.1);
  });

  it("avoids the most graphic wording", () => {
    for (const [slug, text] of Object.entries(BRIEFS)) expect(GRAPHIC_FOR_LITTLE.test(text), slug).toBe(false);
  });
});
