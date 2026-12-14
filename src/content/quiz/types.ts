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

export interface QuizAgeConfig {
  label: string;
  sessionLength: number;
  showLeaderboard: boolean;
  collectEmail: boolean;
  /** Target share of questions answered correctly by a well-matched player. */
  targetAccuracy: number;
}

export interface QuizAgeProgress {
  difficulty: number;
  mastery: Record<string, number>;
  sessions: number;
  totalPoints: number;
  bestScore: number;
  lastPlayedAt: string | null;
}

export interface QuizPlayer {
  name: string;
  email?: string;
  ageId: AgeId;
}

export interface QuizLeaderboardEntry {
  id: string;
  name: string;
  ageId: AgeId;
  points: number;
  accuracy: number;
  createdAt: string;
}

export interface QuizStore {
  version: 1;
  player: QuizPlayer;
  progress: Record<AgeId, QuizAgeProgress>;
  leaderboard: QuizLeaderboardEntry[];
}

export interface QuizAnswerRecord {
  questionId: string;
  topic: string;
  difficulty: number;
  correctFirstTry: boolean;
  attempts: number;
  hints: number;
  points: number;
}

export interface QuizSessionSummary {
  ageId: AgeId;
  name: string;
  points: number;
  correct: number;
  total: number;
  accuracy: number;
  bestStreak: number;
  stars: number;
  answers: QuizAnswerRecord[];
  finishedAt: string;
}
