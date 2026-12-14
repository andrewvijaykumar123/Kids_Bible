import { AGE_IDS } from "@/content/types";
import type { AgeId } from "@/content/types";
import type {
  QuizAgeConfig,
  QuizAgeProgress,
  QuizAnswerRecord,
  QuizLeaderboardEntry,
  QuizPlayer,
  QuizQuestion,
  QuizSessionSummary,
} from "@/content/quiz/types";

export const QUIZ_CONFIG: Record<AgeId, QuizAgeConfig> = {
  "3-5": { label: "Little Explorer Quest", sessionLength: 5, showLeaderboard: false, collectEmail: false, targetAccuracy: 0.8 },
  "6-8": { label: "Brave Discoverer Quest", sessionLength: 6, showLeaderboard: false, collectEmail: false, targetAccuracy: 0.78 },
  "9-12": { label: "Faithful Adventurer Quest", sessionLength: 8, showLeaderboard: true, collectEmail: false, targetAccuracy: 0.76 },
  "13-15": { label: "Truth Seeker Challenge", sessionLength: 10, showLeaderboard: true, collectEmail: false, targetAccuracy: 0.74 },
  "16-18": { label: "World Changer Challenge", sessionLength: 10, showLeaderboard: true, collectEmail: false, targetAccuracy: 0.72 },
};

export function emptyProgress(): QuizAgeProgress {
  return {
    difficulty: 2.5,
    mastery: {},
    sessions: 0,
    totalPoints: 0,
    bestScore: 0,
    lastPlayedAt: null,
  };
}

export function emptyProgressByAge(): Record<AgeId, QuizAgeProgress> {
  return Object.fromEntries(AGE_IDS.map((ageId) => [ageId, emptyProgress()])) as Record<
    AgeId,
    QuizAgeProgress
  >;
}

export function sanitizeQuizName(value: string): string {
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/gu, " ").trim().replace(/\s+/gu, " ");
  return cleaned.slice(0, 24) || "Explorer";
}

export function normalizePlayer(ageId: AgeId, name: string, email = ""): QuizPlayer {
  const player: QuizPlayer = { ageId, name: sanitizeQuizName(name) };
  if (QUIZ_CONFIG[ageId].collectEmail && email.trim()) {
    player.email = email.trim().slice(0, 120);
  }
  return player;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Picks a question near the player's working level, favouring weaker topics. */
export function pickQuestion({
  ageId,
  questions,
  progress,
  askedIds,
  rng = Math.random,
}: {
  ageId: AgeId;
  questions: readonly QuizQuestion[];
  progress: QuizAgeProgress;
  askedIds: ReadonlySet<string>;
  rng?: () => number;
}): QuizQuestion | undefined {
  const forAge = questions.filter((question) => question.ageBands.includes(ageId));
  if (forAge.length === 0) return undefined;
  const unseen = forAge.filter((question) => !askedIds.has(question.id));
  const pool = unseen.length > 0 ? unseen : forAge;

  let best = pool[0];
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const question of pool) {
    const distance = Math.abs(question.difficulty - progress.difficulty) / 4;
    const mastery = progress.mastery[question.topic] ?? 0.5;
    const score = (1 - distance) * 2.4 + (1 - mastery) * 1.6 + rng() * 0.45;
    if (score > bestScore) {
      bestScore = score;
      best = question;
    }
  }
  return best;
}

export function scoreAnswer({
  ageId,
  question,
  attempts,
  hints,
  streak,
}: {
  ageId: AgeId;
  question: QuizQuestion;
  attempts: number;
  hints: number;
  streak: number;
}): number {
  const base = 80 + question.difficulty * 20;
  const attemptFactor = attempts === 0 ? 1 : attempts === 1 ? 0.68 : 0.45;
  const hintFactor = Math.max(0.55, 1 - hints * 0.15);
  const streakAllowed = ageId !== "3-5" && ageId !== "6-8";
  const streakBonus = streakAllowed ? Math.min(40, Math.max(0, streak - 1) * 10) : 0;
  return Math.max(10, Math.round(base * attemptFactor * hintFactor + streakBonus));
}

export function updateProgress(
  progress: QuizAgeProgress,
  question: QuizQuestion,
  attempts: number,
  hints: number,
): QuizAgeProgress {
  const correctFirstTry = attempts === 0;
  const previous = progress.mastery[question.topic] ?? 0.5;
  const masteryDelta = correctFirstTry ? (hints > 0 ? 0.08 : 0.18) : -0.12;
  const difficultyDelta = correctFirstTry && hints === 0 ? 0.32 : attempts > 1 ? -0.24 : -0.12;
  return {
    ...progress,
    difficulty: clamp(progress.difficulty + difficultyDelta, 1, 5),
    mastery: {
      ...progress.mastery,
      [question.topic]: clamp(previous + masteryDelta, 0, 1),
    },
  };
}

export function starsFor(accuracy: number): number {
  if (accuracy >= 0.85) return 3;
  if (accuracy >= 0.65) return 2;
  if (accuracy >= 0.4) return 1;
  return 0;
}

export function summariseSession(
  ageId: AgeId,
  name: string,
  answers: readonly QuizAnswerRecord[],
  bestStreak: number,
  finishedAt = new Date().toISOString(),
): QuizSessionSummary {
  const points = answers.reduce((total, answer) => total + answer.points, 0);
  const correct = answers.filter((answer) => answer.correctFirstTry).length;
  const accuracy = answers.length > 0 ? correct / answers.length : 0;
  return {
    ageId,
    name: sanitizeQuizName(name),
    points,
    correct,
    total: answers.length,
    accuracy,
    bestStreak,
    stars: starsFor(accuracy),
    answers: [...answers],
    finishedAt,
  };
}

export function progressAfterSession(
  progress: QuizAgeProgress,
  summary: QuizSessionSummary,
): QuizAgeProgress {
  return {
    ...progress,
    sessions: progress.sessions + 1,
    totalPoints: progress.totalPoints + summary.points,
    bestScore: Math.max(progress.bestScore, summary.points),
    lastPlayedAt: summary.finishedAt,
  };
}

/** Keeps one best local entry per display name in each age bracket. */
export function addLeaderboardEntry(
  entries: readonly QuizLeaderboardEntry[],
  summary: QuizSessionSummary,
): QuizLeaderboardEntry[] {
  const id = `${summary.ageId}:${summary.name.toLowerCase()}`;
  const entry: QuizLeaderboardEntry = {
    id,
    name: summary.name,
    ageId: summary.ageId,
    points: summary.points,
    accuracy: summary.accuracy,
    createdAt: summary.finishedAt,
  };
  return [...entries.filter((item) => item.id !== id), entry]
    .sort((a, b) => b.points - a.points || b.accuracy - a.accuracy)
    .slice(0, 50);
}
