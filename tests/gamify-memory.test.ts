import { describe, expect, it } from "vitest";
import { makeProfile, parseProfile } from "@/lib/profile-storage";
import {
  BADGES,
  EMPTY_STREAK,
  addDays,
  applyActivity,
  daysBetween,
  liveStreak,
  recordStreak,
} from "@/lib/gamify";
import {
  BOX_INTERVALS,
  checkRecall,
  hiddenWords,
  isDue,
  levelForBox,
  reviewCard,
  seedFrom,
  tokenize,
} from "@/lib/memory";

describe("streaks", () => {
  it("starts, continues and is idempotent within a day", () => {
    const a = recordStreak(EMPTY_STREAK, "2026-03-01");
    expect(a.current).toBe(1);
    expect(recordStreak(a, "2026-03-01")).toBe(a);
    expect(recordStreak(a, "2026-03-02").current).toBe(2);
  });

  it("spends a grace day for one missed day, then resets", () => {
    const a = recordStreak(EMPTY_STREAK, "2026-03-01");
    const b = recordStreak(a, "2026-03-03");
    expect(b.current).toBe(2);
    expect(b.grace).toBe(0);
    expect(recordStreak(b, "2026-03-05").current).toBe(1);
    expect(recordStreak(b, "2026-03-05").best).toBe(2);
  });

  it("earns grace back every seventh day and keeps the best", () => {
    let s = { ...EMPTY_STREAK, grace: 0 };
    for (let i = 0; i < 7; i += 1) s = recordStreak(s, addDays("2026-03-01", i));
    expect(s.current).toBe(7);
    expect(s.grace).toBe(1);
    expect(s.best).toBe(7);
  });

  it("computes live streak and handles month and DST boundaries", () => {
    const s = recordStreak(EMPTY_STREAK, "2026-03-07");
    expect(liveStreak(s, "2026-03-08")).toBe(1);
    expect(liveStreak(s, "2026-03-10")).toBe(0);
    expect(daysBetween("2026-02-28", "2026-03-01")).toBe(1);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("badges", () => {
  it("awards badges once", () => {
    const p = { ...makeProfile("9-12"), completedStories: ["a"] };
    const once = applyActivity(p, "2026-03-01");
    expect(once.badges).toContain("first-story");
    expect(applyActivity(once, "2026-03-01").badges.filter((b) => b === "first-story")).toHaveLength(1);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
  });
});

describe("memory verses", () => {
  it("schedules reviews by Leitner box", () => {
    const first = reviewCard(undefined, true, "2026-03-01");
    expect(first).toEqual({ box: 1, due: addDays("2026-03-01", BOX_INTERVALS[1]) });
    const miss = reviewCard({ box: 3, due: "2026-03-01" }, false, "2026-03-01");
    expect(miss.box).toBe(1);
    expect(reviewCard({ box: 4, due: "x" }, true, "2026-03-01").box).toBe(4);
    expect(isDue(first, "2026-03-01")).toBe(false);
    expect(isDue(first, "2026-03-02")).toBe(true);
    expect(isDue(undefined, "2026-03-01")).toBe(true);
    expect(levelForBox(9)).toBe(3);
  });

  it("hides deterministic words and checks recall", () => {
    const verse = "When I am afraid, I will put my trust in you.";
    const words = tokenize(verse).filter((t) => t.word).length;
    expect(words).toBe(11);
    expect(hiddenWords(words, 0, 1).size).toBe(0);
    expect(hiddenWords(words, 3, 1).size).toBe(words);
    const seed = seedFrom("psalm-56", 1);
    expect([...hiddenWords(words, 1, seed)]).toEqual([...hiddenWords(words, 1, seed)]);
    expect(checkRecall(verse, "when i am afraid I will put my trust in you")).toBe(true);
    expect(checkRecall(verse, "when I am afraid")).toBe(false);
  });
});

describe("profile compatibility", () => {
  it("upgrades a profile saved before themes, streaks and memory existed", () => {
    const legacy = { ...makeProfile("6-8") } as Record<string, unknown>;
    delete legacy.theme;
    delete legacy.streak;
    delete legacy.badges;
    delete legacy.memory;
    const parsed = parseProfile(legacy);
    expect(parsed?.theme).toBe("system");
    expect(parsed?.streak.current).toBe(0);
    expect(parsed?.badges).toEqual([]);
    expect(parsed?.memory).toEqual({});
  });

  it("rejects malformed progress data", () => {
    const parsed = parseProfile({
      ...makeProfile("6-8"),
      theme: "neon",
      streak: { current: -4, best: "x", lastDay: "yesterday", grace: 99 },
      memory: { "psalm-23": { box: 99, due: "2026-03-01" }, "BAD ID": { box: 1, due: "2026-03-01" }, x: { box: 1, due: "nope" } },
    });
    expect(parsed?.theme).toBe("system");
    expect(parsed?.streak).toEqual({ current: 0, best: 0, lastDay: null, grace: 2 });
    expect(parsed?.memory).toEqual({ "psalm-23": { box: 4, due: "2026-03-01" } });
  });
});
