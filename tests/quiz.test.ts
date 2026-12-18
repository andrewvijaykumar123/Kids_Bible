import { describe, expect, it } from "vitest";
import { QUIZ_QUESTIONS } from "@/content/quiz/questions";
import { AGE_IDS } from "@/content/types";
import {
  applySession,
  buildSession,
  parseQuizProgress,
  questionsFor,
  scoreAnswer,
  shuffledOptions,
  starsFor,
  summarise,
} from "@/lib/quiz";

const seeded = () => {
  let s = 7;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

describe("quiz bank", () => {
  it("has well-formed questions for every age", () => {
    const ids = new Set<string>();
    for (const q of QUIZ_QUESTIONS) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      expect(new Set(q.options).size).toBe(q.options.length);
    }
    for (const age of AGE_IDS) expect(questionsFor(QUIZ_QUESTIONS, age).length).toBeGreaterThanOrEqual(6);
  });
});

describe("quiz engine", () => {
  it("builds a session that prefers unmastered questions", () => {
    const pool = questionsFor(QUIZ_QUESTIONS, "9-12");
    const mastered = pool.slice(0, 3).map((q) => q.id);
    const session = buildSession(pool, mastered, seeded(), 5);
    expect(session).toHaveLength(5);
    expect(session.every((q) => !mastered.includes(q.id))).toBe(true);
    expect(buildSession(pool, [], seeded(), 99)).toHaveLength(pool.length);
  });

  it("keeps the correct answer after shuffling", () => {
    for (const q of QUIZ_QUESTIONS) {
      const { options, answer } = shuffledOptions(q, seeded());
      expect(options[answer]).toBe(q.options[q.answer]);
    }
  });

  it("scores, stars and records progress", () => {
    expect(scoreAnswer(1, false)).toBe(10);
    expect(scoreAnswer(1, true)).toBe(7);
    expect(scoreAnswer(2, true)).toBe(2);
    expect(scoreAnswer(3, false)).toBe(0);
    expect(starsFor(6, 6)).toBe(3);
    expect(starsFor(4, 6)).toBe(2);
    expect(starsFor(1, 6)).toBe(1);
    expect(starsFor(0, 6)).toBe(0);
    const answers = [
      { questionId: "a", correctFirstTry: true, hintUsed: false, points: 10 },
      { questionId: "b", correctFirstTry: true, hintUsed: false, points: 10 },
      { questionId: "c", correctFirstTry: false, hintUsed: true, points: 2 },
    ];
    expect(summarise(answers)).toMatchObject({ points: 22, correct: 2, bestStreak: 2 });
    const progress = applySession({}, "9-12", answers);
    expect(progress["9-12"]).toEqual({ sessions: 1, bestPoints: 22, mastered: ["a", "b"] });
  });

  it("sanitises stored progress", () => {
    expect(parseQuizProgress("x")).toEqual({});
    expect(
      parseQuizProgress({ "9-12": { sessions: -2, bestPoints: "n", mastered: ["ok-1", "BAD ID", 4] }, nope: {} }),
    ).toEqual({ "9-12": { sessions: 0, bestPoints: 0, mastered: ["ok-1"] } });
  });
});
