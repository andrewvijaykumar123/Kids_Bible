import { AGE_IDS } from "@/content/types";
import type { AgeId } from "@/content/types";
import type { QuizLeaderboardEntry, QuizPlayer, QuizStore } from "@/content/quiz/types";
import type { QuizAgeProgress } from "@/content/quiz/types";
import { emptyProgressByAge, normalizePlayer } from "@/lib/quiz-engine";

export const QUIZ_KEY = "kids-bible:quiz:v1";

export function defaultQuizStore(ageId: AgeId, name = "", email = ""): QuizStore {
  return {
    version: 1,
    player: normalizePlayer(ageId, name, email),
    progress: emptyProgressByAge(),
    leaderboard: [],
  };
}

function number(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
}

function parseProgress(value: unknown): QuizAgeProgress {
  const candidate = (value && typeof value === "object" ? value : {}) as Partial<QuizAgeProgress>;
  const mastery: Record<string, number> = {};
  if (candidate.mastery && typeof candidate.mastery === "object") {
    for (const [topic, score] of Object.entries(candidate.mastery)) {
      if (typeof topic === "string" && topic.length <= 40) {
        mastery[topic] = number(score, 0.5, 0, 1);
      }
    }
  }
  return {
    difficulty: number(candidate.difficulty, 2.5, 1, 5),
    mastery,
    sessions: Math.round(number(candidate.sessions, 0, 0, 100000)),
    totalPoints: Math.round(number(candidate.totalPoints, 0, 0, 100000000)),
    bestScore: Math.round(number(candidate.bestScore, 0, 0, 100000)),
    lastPlayedAt: typeof candidate.lastPlayedAt === "string" ? candidate.lastPlayedAt : null,
  };
}

function parseLeaderboard(value: unknown): QuizLeaderboardEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is QuizLeaderboardEntry =>
      Boolean(
        entry &&
          typeof entry === "object" &&
          typeof entry.id === "string" &&
          typeof entry.name === "string" &&
          typeof entry.ageId === "string" &&
          (AGE_IDS as readonly string[]).includes(entry.ageId) &&
          typeof entry.points === "number" &&
          Number.isFinite(entry.points) &&
          typeof entry.accuracy === "number" &&
          typeof entry.createdAt === "string",
      ),
    )
    .map((entry) => ({
      id: entry.id.slice(0, 80),
      name: entry.name.slice(0, 24),
      ageId: entry.ageId,
      points: Math.round(number(entry.points, 0, 0, 100000)),
      accuracy: number(entry.accuracy, 0, 0, 1),
      createdAt: entry.createdAt.slice(0, 40),
    }))
    .slice(0, 50);
}

export function parseQuizStore(value: unknown, ageId: AgeId): QuizStore {
  const candidate = (value && typeof value === "object" ? value : {}) as Partial<QuizStore>;
  const progress = emptyProgressByAge();
  if (candidate.progress && typeof candidate.progress === "object") {
    for (const id of AGE_IDS) {
      const stored = (candidate.progress as Record<string, unknown>)[id];
      if (stored) progress[id] = parseProgress(stored);
    }
  }
  const storedPlayer = candidate.player as Partial<QuizPlayer> | undefined;
  const player = normalizePlayer(
    ageId,
    typeof storedPlayer?.name === "string" ? storedPlayer.name : "",
    typeof storedPlayer?.email === "string" ? storedPlayer.email : "",
  );
  return {
    version: 1,
    player,
    progress,
    leaderboard: parseLeaderboard(candidate.leaderboard),
  };
}

export function loadQuizStore(ageId: AgeId): QuizStore {
  if (typeof window === "undefined") return defaultQuizStore(ageId);
  try {
    const raw = window.localStorage.getItem(QUIZ_KEY);
    return raw ? parseQuizStore(JSON.parse(raw), ageId) : defaultQuizStore(ageId);
  } catch {
    return defaultQuizStore(ageId);
  }
}

export function saveQuizStore(store: QuizStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(QUIZ_KEY, JSON.stringify(store));
  } catch {
    // Local storage can be unavailable in private modes; the current round still works.
  }
}
