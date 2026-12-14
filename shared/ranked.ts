/**
 * Contracts shared by the browser and the authoritative quiz Worker.
 * Keep this file dependency-free so Wrangler and Next.js can both bundle it.
 */

export const RANKED_AGE_BANDS = ["9-12", "13-15", "16-18"] as const;
export type RankedAgeBand = (typeof RANKED_AGE_BANDS)[number];

export const RANKED_RULESET_VERSION = "ranked-v1";
export const RANKED_SESSION_LENGTH: Record<RankedAgeBand, number> = {
  "9-12": 8,
  "13-15": 10,
  "16-18": 10,
};
export const MAX_SUBMISSION_BYTES = 8_192;
export const SESSION_TTL_MINUTES = 45;

export function isRankedAgeBand(value: unknown): value is RankedAgeBand {
  return typeof value === "string" && (RANKED_AGE_BANDS as readonly string[]).includes(value);
}

/** Aliases are the only identity shown to other group members. */
export function sanitizeAlias(value: string, fallback = "Explorer"): string {
  const cleaned = value
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f]/gu, " ")
    .replace(/[<>{}\\/@#$%^&*()[\]|~`]/gu, " ")
    .replace(/[^\p{L}\p{N} ' _-]/gu, "")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, 20);
  return cleaned.length >= 2 ? cleaned : fallback;
}

export function aliasKey(alias: string): string {
  return sanitizeAlias(alias).toLocaleLowerCase("en").replace(/\s+/gu, " ");
}

export function starsForAccuracy(accuracy: number): number {
  if (accuracy >= 0.85) return 3;
  if (accuracy >= 0.65) return 2;
  if (accuracy >= 0.4) return 1;
  return 0;
}

export interface RankableQuestion {
  id: string;
  ageBands: readonly string[];
  difficulty: number;
  answer: number;
  explanation: string;
  topic: string;
}

export interface RankedAnswerInput {
  questionId: string;
  selected: number;
}

export interface RankedAnswerResult {
  questionId: string;
  selected: number;
  correct: boolean;
  answer: number;
  explanation: string;
  topic: string;
  points: number;
}

export interface RankedScore {
  points: number;
  correct: number;
  total: number;
  accuracy: number;
  stars: number;
  answers: RankedAnswerResult[];
}

export function rankedPointsFor(difficulty: number, correct: boolean): number {
  if (!correct) return 0;
  return Math.max(0, Math.round(80 + Math.min(5, Math.max(1, difficulty)) * 20));
}

export function scoreRankedSession(
  questions: readonly RankableQuestion[],
  answers: readonly RankedAnswerInput[],
): RankedScore {
  if (answers.length !== questions.length) {
    throw new Error("Every session question must be answered once.");
  }
  const seen = new Set<string>();
  const details = questions.map((question, index) => {
    const answer = answers[index];
    if (!answer || answer.questionId !== question.id || seen.has(answer.questionId)) {
      throw new Error("Answers must match the issued question order.");
    }
    seen.add(answer.questionId);
    if (!Number.isInteger(answer.selected) || answer.selected < 0 || answer.selected > 3) {
      throw new Error("An answer choice was invalid.");
    }
    const correct = answer.selected === question.answer;
    return {
      questionId: question.id,
      selected: answer.selected,
      correct,
      answer: question.answer,
      explanation: question.explanation,
      topic: question.topic,
      points: rankedPointsFor(question.difficulty, correct),
    };
  });
  const points = details.reduce((total, answer) => total + answer.points, 0);
  const correct = details.filter((answer) => answer.correct).length;
  const accuracy = details.length > 0 ? correct / details.length : 0;
  return {
    points,
    correct,
    total: details.length,
    accuracy,
    stars: starsForAccuracy(accuracy),
    answers: details,
  };
}
