import { describe, expect, it } from "vitest";
import { AGE_IDS } from "@/content/ages";
import { CORE_STORY_CATALOG, STORY_CATALOG } from "@/content/stories/catalog";
import { buildCompanionReply } from "@/lib/companion";
import { buildDailyPlan } from "@/lib/daily";
import { dayKey } from "@/lib/utils";

const fixedDay = new Date(2026, 11, 12, 8);

describe("calendar personalization", () => {
  it("builds a deterministic daily plan from the local date", () => {
    const first = buildDailyPlan("9-12", [], fixedDay);
    const second = buildDailyPlan("9-12", [], fixedDay);
    expect(first).toEqual(second);
    expect(first.story.slug).toBeTruthy();
    expect(first.variant.title).toBeTruthy();
    expect(first.scripture.reference).toBeTruthy();
    expect(first.scenario.id).toBeTruthy();
    expect(first.date).toBe("2026-12-12");
  });

  it("changes the actual story language for each age path", () => {
    const responses = AGE_IDS.map((age) =>
      buildDailyPlan(age, [], fixedDay).variant.pages.join(" "),
    );
    expect(new Set(responses).size).toBe(AGE_IDS.length);
  });

  it("gives every calendar day five genuinely different age tellings", () => {
    for (const entry of STORY_CATALOG) {
      const date = entry.leapDay
        ? new Date(2028, 1, 29, 12)
        : new Date(2027, 0, entry.day, 12);
      const tellings = AGE_IDS.map((age) => buildDailyPlan(age, [], date).variant);
      expect(new Set(tellings.map((variant) => variant.pages[0])).size, entry.slug).toBe(5);
      expect(new Set(tellings.map((variant) => variant.pages.join(" "))).size, entry.slug).toBe(5);
      expect(new Set(tellings.map((variant) => variant.practice)).size, entry.slug).toBe(5);
      expect(new Set(tellings.map((variant) => variant.prayer)).size, entry.slug).toBe(5);
    }
  });

  it("never lets completion history replace today's scheduled story", () => {
    const scheduled = buildDailyPlan("9-12", [], fixedDay);
    const completed = ["the-world-god-made", "david-and-goliath", scheduled.story.slug];
    const afterCompletion = buildDailyPlan("9-12", completed, fixedDay);
    expect(afterCompletion.story.slug).toBe(scheduled.story.slug);
  });

  it("provides 365 different scheduled stories in a normal year", () => {
    const slugs = new Set<string>();
    for (let offset = 0; offset < 365; offset += 1) {
      const date = new Date(2027, 0, 1 + offset, 12);
      const plan = buildDailyPlan("9-12", [], date);
      expect(plan.date).toBe(dayKey(date));
      expect(plan.day).toBe(offset + 1);
      expect(plan.leapDay).toBe(false);
      expect(plan.totalDays).toBe(365);
      slugs.add(plan.story.slug);
    }
    expect(slugs.size).toBe(365);
  });

  it("adds a distinct leap-day bonus without shifting the rest of the year", () => {
    const leap = buildDailyPlan("16-18", [], new Date(2028, 1, 29, 12));
    const marchFirst = buildDailyPlan("16-18", [], new Date(2028, 2, 1, 12));
    const decemberLast = buildDailyPlan("16-18", [], new Date(2028, 11, 31, 12));
    expect(leap.leapDay).toBe(true);
    expect(leap.day).toBe(366);
    expect(leap.story.slug).toBe("this-is-the-day");
    expect(marchFirst.leapDay).toBe(false);
    expect(marchFirst.day).toBe(61);
    expect(decemberLast.day).toBe(365);
    expect(decemberLast.date).toBe("2028-12-31");
  });

  it("schedules five different stories per day and a unique year per age", () => {
    expect(CORE_STORY_CATALOG).toHaveLength(365);
    expect(STORY_CATALOG).toHaveLength(366);
    const perAge = new Map(AGE_IDS.map((age) => [age, new Set<string>()]));
    const coreSlugs = new Set(CORE_STORY_CATALOG.map((entry) => entry.slug));

    for (let day = 1; day <= 365; day += 1) {
      const date = new Date(2027, 0, day, 12);
      const slugs = AGE_IDS.map((age) => buildDailyPlan(age, [], date).story.slug);
      expect(new Set(slugs).size, `day ${day}`).toBe(AGE_IDS.length);
      for (const slug of slugs) expect(coreSlugs.has(slug), `day ${day}: ${slug}`).toBe(true);
      AGE_IDS.forEach((age, index) => perAge.get(age)?.add(slugs[index]));
    }

    for (const age of AGE_IDS) {
      expect(perAge.get(age)?.size, age).toBe(365);
    }
  });

  it("returns an age-shaped companion reply for every topic and age", () => {
    const topicIds = ["fear", "sadness", "friendship", "bullying", "loneliness", "anger", "honesty", "forgiveness", "purpose", "doubt"];
    for (const topicId of topicIds) {
      for (const age of AGE_IDS) {
        const reply = buildCompanionReply(topicId, age);
        expect(reply, `${topicId}/${age}`).not.toBeNull();
        expect(reply?.scripture.text.length).toBeGreaterThan(10);
        expect(reply?.variant.practice.length).toBeGreaterThan(15);
      }
    }
  });

  it("rejects unknown companion topics", () => {
    expect(buildCompanionReply("not-a-topic", "9-12")).toBeNull();
  });
});
