import type { RankedAgeBand, RankedAnswerInput } from "../../shared/ranked";

export interface GroupLeague {
  id: string;
  name: string;
  ageBand: RankedAgeBand;
  inviteCode: string;
  alias: string;
  memberCount: number;
}

export interface GroupLeaderboardEntry {
  alias: string;
  points: number;
  correct: number;
  total: number;
  accuracy: number;
  isViewer: boolean;
}

export interface GroupSession {
  authenticated: boolean;
  guardian?: { email: string };
  leagues: GroupLeague[];
}

export interface RankedQuestion {
  id: string;
  scripture: string;
  topic: string;
  difficulty: number;
  kind: string;
  prompt: string;
  options: string[];
  emoji?: string;
}

export interface RankedSession {
  id: string;
  leagueId: string;
  ageBand: RankedAgeBand;
  questions: RankedQuestion[];
  expiresAt: string;
  rulesetVersion: string;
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

export interface RankedResult {
  sessionId: string;
  leagueId: string;
  points: number;
  correct: number;
  total: number;
  accuracy: number;
  stars: number;
  answers: RankedAnswerResult[];
  verified: true;
  finishedAt: string;
}

export interface LeaderboardPayload {
  league: GroupLeague;
  leaderboard: GroupLeaderboardEntry[];
  viewer: { alias: string; learnerId: string };
}

export class QuizApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "QuizApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(`/api/quiz${path}`, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
    const payload = (await response.json().catch(() => ({}))) as {
      error?: string;
    } & T;
    if (!response.ok) {
      throw new QuizApiError(
        typeof payload.error === "string" ? payload.error : "Something went wrong.",
        response.status,
      );
    }
    return payload;
  } catch (caught) {
    if (caught instanceof QuizApiError) throw caught;
    if (caught instanceof DOMException && caught.name === "AbortError") {
      throw new QuizApiError("The request took too long. Please try again.", 0);
    }
    throw new QuizApiError("You appear to be offline. Practice mode still works.", 0);
  } finally {
    clearTimeout(timeout);
  }
}

export function loadGroupSession(): Promise<GroupSession> {
  return request<GroupSession>("/v1/auth/session");
}

export function requestMagicLink(
  email: string,
  consent: boolean,
): Promise<{ message: string; devLink?: string }> {
  return request("/v1/auth/magic-link", {
    method: "POST",
    body: JSON.stringify({ email, consent }),
  });
}

export function logoutGroup(): Promise<{ ok: boolean }> {
  return request("/v1/auth/logout", { method: "POST" });
}

export function createGroup(input: {
  name: string;
  ageBand: RankedAgeBand;
  alias: string;
}): Promise<{ league: GroupLeague }> {
  return request("/v1/leagues", { method: "POST", body: JSON.stringify(input) });
}

export function joinGroup(input: {
  inviteCode: string;
  ageBand: RankedAgeBand;
  alias: string;
}): Promise<{ league: GroupLeague }> {
  return request("/v1/leagues/join", { method: "POST", body: JSON.stringify(input) });
}

export function loadLeaderboard(leagueId: string): Promise<LeaderboardPayload> {
  return request(`/v1/leagues/${encodeURIComponent(leagueId)}/leaderboard`);
}

export function startRankedSession(leagueId: string): Promise<{ session: RankedSession }> {
  return request("/v1/quiz/sessions", {
    method: "POST",
    body: JSON.stringify({ leagueId }),
  });
}

export function submitRankedSession(
  sessionId: string,
  answers: RankedAnswerInput[],
  idempotencyKey: string,
): Promise<{ result: RankedResult; idempotent: boolean }> {
  return request(`/v1/quiz/sessions/${encodeURIComponent(sessionId)}/submit`, {
    method: "POST",
    body: JSON.stringify({ answers, idempotencyKey }),
  });
}

export function reportAlias(input: {
  leagueId: string;
  targetAlias: string;
  reason: string;
}): Promise<{ ok: boolean }> {
  return request("/v1/reports", { method: "POST", body: JSON.stringify(input) });
}

export function exportGroupData(): Promise<Record<string, unknown>> {
  return request("/v1/privacy/export");
}

export function deleteGroupAccount(): Promise<{ ok: boolean }> {
  return request("/v1/privacy/deletion", { method: "POST" });
}
