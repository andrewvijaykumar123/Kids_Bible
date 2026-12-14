import bank from "./bank.json";
import {
  RANKED_SESSION_LENGTH,
  RANKED_RULESET_VERSION,
  isRankedAgeBand,
  scoreRankedSession,
  type RankedAgeBand,
  type RankedAnswerInput,
  type RankedScore,
} from "../../../shared/ranked";

export interface ServerQuestion {
  id: string;
  ageBands: readonly string[];
  storySlug?: string;
  scripture: string;
  topic: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  kind: string;
  prompt: string;
  options: readonly string[];
  answer: number;
  explanation: string;
  hint?: string;
  emoji?: string;
}

export interface PublicQuestion {
  id: string;
  scripture: string;
  topic: string;
  difficulty: number;
  kind: string;
  prompt: string;
  options: readonly string[];
  emoji?: string;
}

export const BANK_VERSION = bank.version;
export const QUESTIONS = bank.questions as ServerQuestion[];

function toPublicQuestion(question: ServerQuestion): PublicQuestion {
  return {
    id: question.id,
    scripture: question.scripture,
    topic: question.topic,
    difficulty: question.difficulty,
    kind: question.kind,
    prompt: question.prompt,
    options: [...question.options],
    ...(question.emoji ? { emoji: question.emoji } : {}),
  };
}

/** Public question metadata used when loading a previously-issued session. */
export const PUBLIC_QUESTIONS: readonly PublicQuestion[] = QUESTIONS.map(toPublicQuestion);

export function selectRankedQuestions(
  ageBand: RankedAgeBand,
  random: () => number = Math.random,
): PublicQuestion[] {
  const pool = QUESTIONS.filter((question) => question.ageBands.includes(ageBand));
  const copy = [...pool];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy.slice(0, RANKED_SESSION_LENGTH[ageBand]).map(toPublicQuestion);
}

export function scoreIssuedSession(
  questionIds: readonly string[],
  body: unknown,
): { answers: RankedAnswerInput[]; idempotencyKey: string; score: RankedScore } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Invalid submission.");
  }
  const candidate = body as Record<string, unknown>;
  const idempotencyKey =
    typeof candidate.idempotencyKey === "string" ? candidate.idempotencyKey.trim() : "";
  if (!/^[A-Za-z0-9_-]{12,80}$/u.test(idempotencyKey)) {
    throw new Error("Invalid submission key.");
  }
  if (!Array.isArray(candidate.answers) || candidate.answers.length !== questionIds.length) {
    throw new Error("Every session question must be answered once.");
  }
  const answers = candidate.answers.map((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Invalid answer.");
    }
    const answer = value as Record<string, unknown>;
    if (
      typeof answer.questionId !== "string" ||
      typeof answer.selected !== "number" ||
      !Number.isInteger(answer.selected)
    ) {
      throw new Error("Invalid answer.");
    }
    return { questionId: answer.questionId, selected: answer.selected };
  });
  const bankById = new Map(QUESTIONS.map((question) => [question.id, question]));
  const ordered = questionIds.map((questionId) => {
    const question = bankById.get(questionId);
    if (!question) throw new Error("A session question is no longer available.");
    return question;
  });
  return { answers, idempotencyKey, score: scoreRankedSession(ordered, answers) };
}

export function isValidEmail(value: string): boolean {
  const email = value.trim().toLowerCase();
  return email.length >= 5 && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u.test(email);
}

export function validateLeagueName(value: string): string {
  const name = value.replace(/[\u0000-\u001f\u007f<>]/gu, " ").replace(/\s+/gu, " ").trim();
  if (name.length < 3 || name.length > 48) throw new Error("Group names must be 3–48 characters.");
  return name;
}

export function validateInviteCode(value: string): string {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z0-9]{8}$/u.test(code)) throw new Error("Invite codes have eight letters or numbers.");
  return code;
}

export function rankedRuleset(): string {
  return `${RANKED_RULESET_VERSION}:${BANK_VERSION}`;
}

export { isRankedAgeBand, RANKED_SESSION_LENGTH };
export type { RankedAgeBand, RankedScore };
