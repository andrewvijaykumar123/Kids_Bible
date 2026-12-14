import { describe, expect, it } from "vitest";
import bank from "../cloudflare/api-worker/src/bank.json";
import {
  scoreIssuedSession,
  selectRankedQuestions,
} from "../cloudflare/api-worker/src/core";
import { QUIZ_QUESTIONS } from "@/content/quiz/questions";
import {
  RANKED_SESSION_LENGTH,
  aliasKey,
  sanitizeAlias,
  scoreRankedSession,
  starsForAccuracy,
} from "../shared/ranked";

describe("authoritative ranked quiz contract", () => {
  it("keeps the Worker bank in sync with the browser question source", () => {
    expect(bank.questions).toEqual(QUIZ_QUESTIONS);
  });

  it("issues only age-appropriate public questions without answer keys", () => {
    for (const ageBand of ["9-12", "13-15", "16-18"] as const) {
      const questions = selectRankedQuestions(ageBand, () => 0.25);
      expect(questions).toHaveLength(RANKED_SESSION_LENGTH[ageBand]);
      expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);
      for (const question of questions) {
        expect(question.options.length).toBeGreaterThanOrEqual(3);
        expect("answer" in question).toBe(false);
        expect("explanation" in question).toBe(false);
        expect("hint" in question).toBe(false);
      }
    }
  });

  it("scores only first-try selections on the server and reveals explanations after", () => {
    const questions = [
      { id: "a", ageBands: ["9-12"], difficulty: 3, answer: 1, explanation: "A", topic: "Grace" },
      { id: "b", ageBands: ["9-12"], difficulty: 5, answer: 0, explanation: "B", topic: "Hope" },
    ];
    const score = scoreRankedSession(questions, [
      { questionId: "a", selected: 1 },
      { questionId: "b", selected: 2 },
    ]);
    expect(score.points).toBe(140);
    expect(score.correct).toBe(1);
    expect(score.total).toBe(2);
    expect(score.accuracy).toBe(0.5);
    expect(score.stars).toBe(1);
    expect(score.answers[1].explanation).toBe("B");
  });

  it("rejects out-of-order, missing, duplicate and malformed submissions", () => {
    const questionIds = ["q912-zacchaeus-crowd", "q912-zacchaeus-change"];
    const base = {
      idempotencyKey: "submission-key-123456",
      answers: [
        { questionId: questionIds[0], selected: 0 },
        { questionId: questionIds[1], selected: 1 },
      ],
    };
    expect(scoreIssuedSession(questionIds, base).score.total).toBe(2);
    expect(() =>
      scoreIssuedSession(questionIds, { ...base, answers: base.answers.slice(0, 1) }),
    ).toThrow();
    expect(() =>
      scoreIssuedSession(questionIds, {
        ...base,
        answers: [base.answers[1], base.answers[0]],
      }),
    ).toThrow();
    expect(() =>
      scoreIssuedSession(questionIds, {
        ...base,
        answers: [base.answers[0], { ...base.answers[1], selected: 9 }],
      }),
    ).toThrow();
    expect(() =>
      scoreIssuedSession(questionIds, { ...base, idempotencyKey: "short" }),
    ).toThrow();
  });

  it("normalizes aliases without leaking email-like or markup text", () => {
    expect(sanitizeAlias("  <Ada> @example.com  ")).toBe("Ada examplecom");
    expect(aliasKey("  Brave   Falcon ")).toBe("brave falcon");
    expect(sanitizeAlias("x")).toBe("Explorer");
    expect(sanitizeAlias("Zoë 🌟")).toBe("Zoë");
    expect(starsForAccuracy(0.85)).toBe(3);
    expect(starsForAccuracy(0.64)).toBe(1);
  });
});
