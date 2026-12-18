import { AGE_IDS, type AgeId } from "@/content/types";
import type { QuizAgeProgress, QuizAnswer, QuizProgress, QuizQuestion } from "@/content/quiz/types";

export const QUIZ_KEY = "kids-bible:quiz:v1";
export const SESSION_LENGTH = 6;

export const POINTS = { firstTry: 10, secondTry: 5, hintPenalty: 3 } as const;

export function questionsFor(all: readonly QuizQuestion[], ageId: AgeId): QuizQuestion[] {
  return all.filter((q) => q.ageBands.includes(ageId));
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Picks a session, favouring questions not yet mastered and easing in by difficulty. */
export function buildSession(
  pool: readonly QuizQuestion[],
  mastered: readonly string[],
  random: () => number = Math.random,
  length = SESSION_LENGTH,
): QuizQuestion[] {
  const fresh = shuffle(pool.filter((q) => !mastered.includes(q.id)), random);
  const known = shuffle(pool.filter((q) => mastered.includes(q.id)), random);
  const picked = [...fresh, ...known].slice(0, Math.min(length, pool.length));
  return picked.sort((a, b) => a.difficulty - b.difficulty);
}

/** Shuffles options while tracking where the right answer moved. */
export function shuffledOptions(
  question: QuizQuestion,
  random: () => number = Math.random,
): { options: string[]; answer: number } {
  const order = shuffle(question.options.map((_, i) => i), random);
  return { options: order.map((i) => question.options[i]), answer: order.indexOf(question.answer) };
}

export function scoreAnswer(attempt: number, hintUsed: boolean): number {
  const base = attempt === 1 ? POINTS.firstTry : attempt === 2 ? POINTS.secondTry : 0;
  return Math.max(base > 0 ? 1 : 0, base - (hintUsed ? POINTS.hintPenalty : 0));
}

export function starsFor(correct: number, total: number): number {
  if (total <= 0) return 0;
  const ratio = correct / total;
  return ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : correct > 0 ? 1 : 0;
}

export function summarise(answers: readonly QuizAnswer[]) {
  const points = answers.reduce((sum, a) => sum + a.points, 0);
  const correct = answers.filter((a) => a.correctFirstTry).length;
  let best = 0;
  let run = 0;
  for (const a of answers) {
    run = a.correctFirstTry ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return { points, correct, total: answers.length, bestStreak: best, stars: starsFor(correct, answers.length) };
}

export function applySession(
  progress: QuizProgress,
  ageId: AgeId,
  answers: readonly QuizAnswer[],
): QuizProgress {
  const prev: QuizAgeProgress = progress[ageId] ?? { sessions: 0, bestPoints: 0, mastered: [] };
  const { points } = summarise(answers);
  const mastered = new Set(prev.mastered);
  for (const a of answers) if (a.correctFirstTry) mastered.add(a.questionId);
  return {
    ...progress,
    [ageId]: {
      sessions: prev.sessions + 1,
      bestPoints: Math.max(prev.bestPoints, points),
      mastered: [...mastered].slice(-200),
    },
  };
}

export function parseQuizProgress(value: unknown): QuizProgress {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: QuizProgress = {};
  for (const age of AGE_IDS) {
    const raw = (value as Record<string, unknown>)[age];
    if (!raw || typeof raw !== "object") continue;
    const c = raw as Partial<QuizAgeProgress>;
    const num = (n: unknown) =>
      typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.min(100000, Math.round(n))) : 0;
    out[age] = {
      sessions: num(c.sessions),
      bestPoints: num(c.bestPoints),
      mastered: Array.isArray(c.mastered)
        ? c.mastered.filter((x): x is string => typeof x === "string" && /^[a-z0-9-]{1,60}$/u.test(x)).slice(0, 200)
        : [],
    };
  }
  return out;
}

export function loadQuizProgress(): QuizProgress {
  try {
    const raw = window.localStorage.getItem(QUIZ_KEY);
    return raw ? parseQuizProgress(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function saveQuizProgress(progress: QuizProgress): void {
  try {
    window.localStorage.setItem(QUIZ_KEY, JSON.stringify(progress));
  } catch {
    // Storage can be blocked; progress then lasts only for this visit.
  }
}
