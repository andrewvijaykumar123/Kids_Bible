import { describe, expect, it } from "vitest";
import { AGE_IDS } from "@/content/ages";
import { STORIES } from "@/content/stories";
import { buildCompanionReply } from "@/lib/companion";
import { buildDailyPlan } from "@/lib/daily";

const fixedDay = new Date("2026-12-12T08:00:00.000Z");

describe("dynamic personalization", () => {
  it("builds a deterministic daily plan", () => {
    const first = buildDailyPlan("9-12", [], fixedDay);
    const second = buildDailyPlan("9-12", [], fixedDay);
    expect(first).toEqual(second);
    expect(first.story.slug).toBeTruthy();
    expect(first.variant.title).toBeTruthy();
    expect(first.scripture.reference).toBeTruthy();
    expect(first.scenario.id).toBeTruthy();
  });

  it("changes language for each age path", () => {
    const responses = AGE_IDS.map((age) => buildDailyPlan(age, [], fixedDay).variant.title);
    expect(new Set(responses).size).toBeGreaterThan(3);
  });

  it("prioritises an unread story when one remains", () => {
    const allButLast = STORIES.map((story) => story.slug).filter(
      (slug) => slug !== "the-world-god-made",
    );
    const plan = buildDailyPlan("9-12", allButLast, fixedDay);
    expect(plan.story.slug).toBe("the-world-god-made");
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
