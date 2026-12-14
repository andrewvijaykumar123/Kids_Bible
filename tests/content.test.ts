import { describe, expect, it } from "vitest";
import { AGE_BANDS, AGE_IDS } from "@/content/ages";
import { SCENARIOS } from "@/content/scenarios";
import { SCRIPTURES } from "@/content/scriptures";
import { STORIES, getStoryMinutes, getStoryQuiz } from "@/content/stories";

const AGE_ADAPTED_STORIES = [
  "jesus-welcomes-children",
  "zacchaeus",
  "feeding-five-thousand",
  "the-lost-son",
  "ruth-and-naomi",
];

function expectValidQuiz(quiz: { options: string[]; answer: number }) {
  expect(quiz.options.length).toBeGreaterThanOrEqual(2);
  expect(quiz.answer).toBeGreaterThanOrEqual(0);
  expect(quiz.answer).toBeLessThan(quiz.options.length);
}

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
        expect(getStoryMinutes(story, age), `${story.slug}/${age} minutes`).toBeGreaterThan(0);
        expectValidQuiz(getStoryQuiz(story, age));
      }
      expectValidQuiz(story.quiz);
    }
  });

  it("writes per-age quizzes, reading times, and title language for new stories", () => {
    for (const slug of AGE_ADAPTED_STORIES) {
      const story = STORIES.find((item) => item.slug === slug);
      expect(story, `${slug} is missing`).toBeDefined();
      if (!story) continue;
      const titles = AGE_IDS.map((age) => story.variants[age].title);
      expect(new Set(titles).size, `${slug} repeats one title`).toBe(AGE_IDS.length);
      for (const age of AGE_IDS) {
        expect(story.variants[age].quiz, `${slug}/${age} needs its own quiz`).toBeDefined();
        expect(story.variants[age].minutes, `${slug}/${age} needs its own minutes`).toBeDefined();
      }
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
