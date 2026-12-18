import type { AgeId } from "../types";

export type QuizKind = "recall" | "meaning" | "sequence" | "application" | "context" | "interpretation";

export interface QuizQuestion {
  id: string;
  ageBands: readonly AgeId[];
  storySlug?: string;
  scripture: string;
  topic: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  kind: QuizKind;
  prompt: string;
  options: readonly string[];
  answer: number;
  explanation: string;
  hint?: string;
  emoji?: string;
}

export interface QuizAnswer {
  questionId: string;
  correctFirstTry: boolean;
  hintUsed: boolean;
  points: number;
}

export interface QuizAgeProgress {
  sessions: number;
  bestPoints: number;
  /** Question ids answered correctly on the first try at least once. */
  mastered: string[];
}

export type QuizProgress = Partial<Record<AgeId, QuizAgeProgress>>;
