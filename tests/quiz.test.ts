import { describe, expect, it } from "vitest";
import { AGE_IDS } from "@/content/ages";
import { QUIZ_QUESTIONS } from "@/content/quiz/questions";
import type { QuizAnswerRecord, QuizQuestion, QuizSessionSummary } from "@/content/quiz/types";
import {
  QUIZ_CONFIG,
  addLeaderboardEntry,
  emptyProgress,
  normalizePlayer,
  pickQuestion,
  progressAfterSession,
  scoreAnswer,
  starsFor,
  summariseSession,
  updateProgress,
} from "@/lib/quiz-engine";
import { defaultQuizStore, parseQuizStore } from "@/lib/quiz-storage";

function answerRecord(overrides: Partial<QuizAnswerRecord> = {}): QuizAnswerRecord {
  return {
    questionId: "q",
    topic: "Grace",
    difficulty: 3,
    correctFirstTry: true,
    attempts: 0,
    hints: 0,
    points: 140,
    ...overrides,
  };
}

function summary(overrides: Partial<QuizSessionSummary> = {}): QuizSessionSummary {
  return {
    ageId: "9-12",
    name: "Ada",
    points: 400,
    correct: 5,
    total: 8,
    accuracy: 0.625,
    bestStreak: 3,
    stars: 1,
    answers: [],
    finishedAt: "2026-12-14T00:00:00.000Z",
    ...overrides,
  };
}

describe("adaptive quiz content and engine", () => {
  it("has a complete, distinct, valid bank for every age", () => {
    for (const ageId of AGE_IDS) {
      const bank = QUIZ_QUESTIONS.filter((question) => question.ageBands.includes(ageId));
      expect(bank.length, `${ageId} bank`).toBeGreaterThanOrEqual(8);
      expect(bank.length).toBeGreaterThanOrEqual(QUIZ_CONFIG[ageId].sessionLength);
      expect(new Set(bank.map((question) => question.id)).size).toBe(bank.length);
      for (const question of bank) {
        expect(question.ageBands).toEqual([ageId]);
        expect(question.options.length).toBeGreaterThanOrEqual(3);
        expect(question.answer).toBeGreaterThanOrEqual(0);
        expect(question.answer).toBeLessThan(question.options.length);
        expect(question.explanation.length).toBeGreaterThan(25);
        expect(question.hint?.length).toBeGreaterThan(10);
        expect(question.scripture.length).toBeGreaterThan(3);
      }
    }
  });

  it("separates leaderboard and email rules by age", () => {
    expect(QUIZ_CONFIG["3-5"].showLeaderboard).toBe(false);
    expect(QUIZ_CONFIG["6-8"].collectEmail).toBe(false);
    expect(QUIZ_CONFIG["9-12"].collectEmail).toBe(false);
    expect(QUIZ_CONFIG["13-15"].collectEmail).toBe(false);
    expect(QUIZ_CONFIG["16-18"].collectEmail).toBe(false);
    expect(normalizePlayer("9-12", "Ada", "ada@example.com").email).toBeUndefined();
    expect(normalizePlayer("16-18", "Ada", "ada@example.com").email).toBeUndefined();
  });

  it("picks age-appropriate unseen questions near the working difficulty", () => {
    const questions = QUIZ_QUESTIONS.filter((question) => question.ageBands.includes("9-12"));
    const easy = { ...questions[0], id: "easy", difficulty: 1 as const };
    const hard = { ...questions[0], id: "hard", difficulty: 5 as const };
    const picked = pickQuestion({
      ageId: "9-12",
      questions: [easy, hard],
      progress: { ...emptyProgress(), difficulty: 5 },
      askedIds: new Set(),
      rng: () => 0,
    });
    expect(picked?.id).toBe("hard");

    const unseen = pickQuestion({
      ageId: "9-12",
      questions,
      progress: emptyProgress(),
      askedIds: new Set([questions[0].id]),
      rng: () => 0,
    });
    expect(unseen?.id).not.toBe(questions[0].id);
  });

  it("raises difficulty and mastery after a clean answer, and eases after retries", () => {
    const question: QuizQuestion = QUIZ_QUESTIONS[0];
    const raised = updateProgress(emptyProgress(), question, 0, 0);
    expect(raised.difficulty).toBeGreaterThan(2.5);
    expect(raised.mastery[question.topic]).toBeGreaterThan(0.5);

    const eased = updateProgress(raised, question, 2, 1);
    expect(eased.difficulty).toBeLessThan(raised.difficulty);
  });

  it("rewards first-try answers more than retries or hints and never goes negative", () => {
    const question = QUIZ_QUESTIONS[0];
    const first = scoreAnswer({ ageId: "9-12", question, attempts: 0, hints: 0, streak: 3 });
    const retry = scoreAnswer({ ageId: "9-12", question, attempts: 2, hints: 1, streak: 0 });
    expect(first).toBeGreaterThan(retry);
    expect(retry).toBeGreaterThan(0);
    expect(scoreAnswer({ ageId: "3-5", question, attempts: 5, hints: 5, streak: 0 })).toBeGreaterThan(0);
    expect(starsFor(0.9)).toBe(3);
    expect(starsFor(0.7)).toBe(2);
  });

  it("summarises a session and keeps one best local entry per name", () => {
    const result = summariseSession(
      "9-12",
      "  Ada  ",
      [answerRecord(), answerRecord({ correctFirstTry: false, points: 20 })],
      2,
      "2026-12-14T00:00:00.000Z",
    );
    expect(result.name).toBe("Ada");
    expect(result.points).toBe(160);
    expect(result.accuracy).toBe(0.5);
    expect(result.total).toBe(2);

    const first = addLeaderboardEntry([], result);
    const better = addLeaderboardEntry(first, summary({ points: 900, name: "ada" }));
    expect(better).toHaveLength(1);
    expect(better[0].points).toBe(900);
    expect(progressAfterSession(emptyProgress(), result).bestScore).toBe(160);
  });

  it("parses only safe local storage values", () => {
    const store = parseQuizStore(
      {
        version: 1,
        player: { name: "Ada", email: "ada@example.com" },
        progress: { "9-12": { difficulty: 99, sessions: -3, mastery: { Grace: 3 } } },
        leaderboard: [
          { id: "ok", name: "Ada", ageId: "9-12", points: 500, accuracy: 2, createdAt: "now" },
          { id: "bad", name: "X", ageId: "99-100", points: 10, accuracy: 0.5, createdAt: "now" },
        ],
      },
      "9-12",
    );
    expect(store.player.email).toBeUndefined();
    expect(store.progress["9-12"].difficulty).toBe(5);
    expect(store.progress["9-12"].sessions).toBe(0);
    expect(store.progress["9-12"].mastery.Grace).toBe(1);
    expect(store.leaderboard).toHaveLength(1);
    expect(store.leaderboard[0].accuracy).toBe(1);
    expect(defaultQuizStore("3-5").leaderboard).toEqual([]);
  });
});
