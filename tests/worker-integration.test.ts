import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import worker from "../cloudflare/api-worker/src/index";
import { TursoDatabase } from "../cloudflare/api-worker/src/db";

const base = "http://local.test";
const directories: string[] = [];
let db: TursoDatabase;
let env: Record<string, unknown>;

async function applyMigrations(database: TursoDatabase): Promise<void> {
  const directory = path.resolve("cloudflare/api-worker/migrations");
  const files = (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = await readFile(path.join(directory, file), "utf8");
    const statements = sql
      .split(/;\s*(?:\r?\n|$)/u)
      .map((statement) => statement.trim())
      .filter((statement) => statement && !/^PRAGMA\b/iu.test(statement))
      .map((statement) => database.prepare(statement));
    await database.batch(statements);
  }
}

async function call(pathname: string, init?: RequestInit): Promise<Response> {
  return worker.fetch(
    new Request(`${base}${pathname}`, init),
    env as never,
  );
}

async function signIn(email: string): Promise<string> {
  const magic = await call("/v1/auth/magic-link", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, consent: true }),
  });
  expect(magic.status).toBe(202);
  const payload = (await magic.json()) as { devLink: string };
  const token = new URL(payload.devLink).searchParams.get("token");
  expect(token).toBeTruthy();
  const verify = await call(`/v1/auth/verify?token=${encodeURIComponent(token ?? "")}`);
  expect(verify.status).toBe(303);
  const cookie = verify.headers.get("set-cookie")?.split(";")[0];
  expect(cookie).toMatch(/^kb_session=/u);
  return cookie ?? "";
}

function auth(cookie: string): HeadersInit {
  return { Cookie: cookie, "Content-Type": "application/json" };
}

beforeEach(async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "kids-bible-worker-"));
  directories.push(directory);
  db = new TursoDatabase(`file:${path.join(directory, "quiz.db").replace(/\\/gu, "/")}`);
  await applyMigrations(db);
  env = {
    DB: db,
    QUIZ_APP_ORIGIN: "http://localhost:3000",
    QUIZ_DEV_MODE: "true",
    QUIZ_TOKEN_PEPPER: "integration-test-pepper",
  };
});

afterEach(async () => {
  db.close();
  for (const directory of directories.splice(0)) {
    await rm(directory, { recursive: true, force: true }).catch(() => {
      // Windows may briefly retain the native SQLite handle.
    });
  }
});

describe("group challenge Worker with Turso-compatible storage", () => {
  it("completes authentication, verified scoring, idempotency, export and deletion", async () => {
    const cookie = await signIn("grownup@example.com");

    const leagueResponse = await call("/v1/leagues", {
      method: "POST",
      headers: auth(cookie),
      body: JSON.stringify({
        name: "Integration Group",
        ageBand: "9-12",
        alias: "Swift Sparrow",
      }),
    });
    expect(leagueResponse.status).toBe(201);
    const league = (await leagueResponse.json()) as {
      league: { id: string; alias: string };
    };

    const sessionResponse = await call("/v1/quiz/sessions", {
      method: "POST",
      headers: auth(cookie),
      body: JSON.stringify({ leagueId: league.league.id }),
    });
    expect(sessionResponse.status).toBe(201);
    const session = (await sessionResponse.json()) as {
      session: {
        id: string;
        questions: Array<{ id: string; answer?: number; explanation?: string }>;
      };
    };
    expect(session.session.questions).toHaveLength(8);
    expect(session.session.questions[0].answer).toBeUndefined();
    expect(session.session.questions[0].explanation).toBeUndefined();

    const body = JSON.stringify({
      idempotencyKey: "integration-submission-123",
      answers: session.session.questions.map((question) => ({
        questionId: question.id,
        selected: 0,
      })),
    });
    const first = await call(`/v1/quiz/sessions/${session.session.id}/submit`, {
      method: "POST",
      headers: auth(cookie),
      body,
    });
    expect(first.status).toBe(201);
    const firstResult = (await first.json()) as {
      result: { verified: boolean; points: number; total: number };
      idempotent: boolean;
    };
    expect(firstResult.result.verified).toBe(true);
    expect(firstResult.result.total).toBe(8);
    expect(firstResult.idempotent).toBe(false);

    const retry = await call(`/v1/quiz/sessions/${session.session.id}/submit`, {
      method: "POST",
      headers: auth(cookie),
      body,
    });
    expect(retry.status).toBe(200);
    expect(((await retry.json()) as { idempotent: boolean }).idempotent).toBe(true);

    const board = await call(`/v1/leagues/${league.league.id}/leaderboard`, {
      headers: { Cookie: cookie },
    });
    const boardPayload = (await board.json()) as {
      leaderboard: Array<{ alias: string; points: number }>;
    };
    expect(boardPayload.leaderboard[0]).toMatchObject({
      alias: "Swift Sparrow",
      points: firstResult.result.points,
    });

    const exported = await call("/v1/privacy/export", {
      headers: { Cookie: cookie },
    });
    const exportPayload = (await exported.json()) as {
      consents: Array<{ policy_version: string }>;
      scores: unknown[];
    };
    expect(exportPayload.consents[0].policy_version).toBe("group-v1");
    expect(exportPayload.scores).toHaveLength(1);

    const deletion = await call("/v1/privacy/deletion", {
      method: "POST",
      headers: { Cookie: cookie },
    });
    expect(deletion.status).toBe(200);
    const after = await call("/v1/auth/session", { headers: { Cookie: cookie } });
    expect(((await after.json()) as { authenticated: boolean }).authenticated).toBe(false);
  });
});
