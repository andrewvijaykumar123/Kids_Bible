import { describe, expect, it } from "vitest";
import { AGE_BANDS, AGE_IDS } from "@/content/ages";
import { SCENARIOS } from "@/content/scenarios";
import { SCRIPTURES } from "@/content/scriptures";
import { STORIES } from "@/content/stories";

describe("age-adaptive content contract", () => {
  it("defines every required age band once", () => {
    expect(AGE_BANDS).toHaveLength(5);
    expect(new Set(AGE_IDS).size).toBe(5);
    expect(AGE_IDS).toEqual(["3-5", "6-8", "9-12", "13-15", "16-18"]);
  });

  it("has unique story slugs and complete age variants", () => {
    expect(new Set(STORIES.map((story) => story.slug)).size).toBe(STORIES.length);
    for (const story of STORIES) {
      for (const age of AGE_IDS) {
        const variant = story.variants[age];
        expect(variant, `${story.slug} is missing ${age}`).toBeDefined();
        expect(variant.pages.length).toBeGreaterThanOrEqual(2);
        expect(variant.pages.every((page) => page.trim().length > 40)).toBe(true);
        expect(variant.wonder.length).toBeGreaterThan(15);
        expect(variant.practice.length).toBeGreaterThan(15);
        expect(variant.prayer.length).toBeGreaterThan(10);
      }
      expect(story.quiz.options.length).toBeGreaterThanOrEqual(2);
      expect(story.quiz.answer).toBeGreaterThanOrEqual(0);
      expect(story.quiz.answer).toBeLessThan(story.quiz.options.length);
    }
  });

  it("has an age-specific response for every life topic", () => {
    expect(new Set(SCENARIOS.map((item) => item.id)).size).toBe(SCENARIOS.length);
    for (const scenario of SCENARIOS) {
      expect(scenario.scripture.reference.length).toBeGreaterThan(3);
      for (const age of AGE_IDS) {
        const variant = scenario.variants[age];
        expect(variant, `${scenario.id} is missing ${age}`).toBeDefined();
        expect(variant.empathy.length).toBeGreaterThan(25);
        expect(variant.prompt.length).toBeGreaterThan(15);
        expect(variant.practice.length).toBeGreaterThan(15);
      }
    }
  });

  it("gives every Scripture passage a reading-tier explanation", () => {
    expect(new Set(SCRIPTURES.map((verse) => verse.id)).size).toBe(SCRIPTURES.length);
    for (const verse of SCRIPTURES) {
      expect(verse.text.length).toBeGreaterThan(10);
      expect(verse.meaning.little.length).toBeGreaterThan(10);
      expect(verse.meaning.young.length).toBeGreaterThan(10);
      expect(verse.meaning.older.length).toBeGreaterThan(10);
    }
  });
});
