import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { handle, purgeExpired, type Deps } from "../cloudflare/api-worker/src/app";
import type { Db, Statement } from "../cloudflare/api-worker/src/db";

// node:sqlite is loaded via require so Vite does not try to bundle the built-in.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");

const ORIGIN = "https://kids.example";
const SYNC_KEY = Buffer.alloc(32, 7).toString("base64");

function testDb(): Db & { raw: InstanceType<typeof DatabaseSync> } {
  const raw = new DatabaseSync(":memory:");
  raw.exec("PRAGMA foreign_keys = ON");
  raw.exec(readFileSync(path.join(process.cwd(), "cloudflare/api-worker/migrations/0001_init.sql"), "utf8"));
  const run = (sql: string, args: Statement["args"] = []) => {
    const statement = raw.prepare(sql);
    if (/^\s*select/iu.test(sql)) {
      return { rows: statement.all(...(args as never[])) as Record<string, unknown>[], rowsAffected: 0 };
    }
    return { rows: [], rowsAffected: Number(statement.run(...(args as never[])).changes) };
  };
  return {
    raw,
    async execute(sql, args) {
      return run(sql, args);
    },
    async batch(statements) {
      raw.exec("BEGIN");
      try {
        for (const statement of statements) run(statement.sql, statement.args);
        raw.exec("COMMIT");
      } catch (error) {
        raw.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

let db: ReturnType<typeof testDb>;
let clock: Date;
let sent: { to: string; link: string }[];

const deps = (overrides: Partial<Deps["config"]> = {}): Deps => ({
  db,
  config: { appOrigin: ORIGIN, pepper: "pepper", syncKey: SYNC_KEY, secureCookie: false, ...overrides },
  sendEmail: async (to, link) => {
    sent.push({ to, link });
  },
  now: () => clock,
});

function call(method: string, pathname: string, body?: unknown, cookie?: string, origin: string | null = ORIGIN) {
  const headers: Record<string, string> = { "cf-connecting-ip": "203.0.113.9" };
  if (origin) headers.origin = origin;
  if (cookie) headers.cookie = cookie;
  if (body !== undefined) headers["content-type"] = "application/json";
  return handle(new Request(`https://api.example${pathname}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), deps());
}

const tokenFrom = (link: string) => new URL(link).hash.replace("#token=", "");
const cookieFrom = (response: Response) => (response.headers.get("set-cookie") ?? "").split(";")[0];
const count = (table: string) => Number((db.raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n);

async function signIn(email = "parent@example.com"): Promise<string> {
  await call("POST", "/v2/auth/request", { email, consent: true });
  const verified = await call("POST", "/v2/auth/verify", { token: tokenFrom(sent.at(-1)!.link) });
  expect(verified.status).toBe(200);
  return cookieFrom(verified);
}

beforeEach(() => {
  db = testDb();
  clock = new Date("2026-12-14T10:00:00.000Z");
  sent = [];
});

describe("guardian sign-in", () => {
  it("refuses to run without the hashing pepper or sync key", async () => {
    const response = await handle(new Request("https://api.example/v2/session"), deps({ pepper: "" }));
    expect(response.status).toBe(503);
  });

  it("requires a valid email and consent before sending anything", async () => {
    expect((await call("POST", "/v2/auth/request", { email: "nope", consent: true })).status).toBe(400);
    expect((await call("POST", "/v2/auth/request", { email: "a@b.co", consent: false })).status).toBe(400);
    expect(sent).toHaveLength(0);
  });

  it("stores only hashes and records no consent until the link is confirmed", async () => {
    const response = await call("POST", "/v2/auth/request", { email: "parent@example.com", consent: true });
    expect(response.status).toBe(202);
    expect(sent).toHaveLength(1);
    const token = tokenFrom(sent[0].link);
    expect(sent[0].link.startsWith(`${ORIGIN}/grown-ups/confirm#token=`)).toBe(true);
    expect(JSON.stringify(db.raw.prepare("SELECT * FROM auth_challenge").all())).not.toContain(token);
    expect(count("consent_grant")).toBe(0);

    await call("POST", "/v2/auth/verify", { token });
    expect(count("consent_grant")).toBe(1);
  });

  it("answers identically for new, repeat and throttled requests", async () => {
    const bodies = new Set<string>();
    for (let attempt = 0; attempt < 7; attempt += 1) {
      const response = await call("POST", "/v2/auth/request", { email: "parent@example.com", consent: true });
      expect(response.status).toBe(202);
      bodies.add(await response.text());
    }
    expect(bodies.size).toBe(1);
    expect(sent).toHaveLength(5);
  });

  it("limits requests per IP across different emails", async () => {
    for (let index = 0; index < 12; index += 1) {
      expect((await call("POST", "/v2/auth/request", { email: `p${index}@example.com`, consent: true })).status).toBe(202);
    }
    expect(sent).toHaveLength(10);
  });

  it("makes a link strictly single-use, even for concurrent confirms", async () => {
    await call("POST", "/v2/auth/request", { email: "parent@example.com", consent: true });
    const token = tokenFrom(sent[0].link);
    const results = await Promise.all([1, 2, 3].map(() => call("POST", "/v2/auth/verify", { token })));
    expect(results.map((r) => r.status).sort()).toEqual([200, 410, 410]);
    expect(count("session")).toBe(1);
    expect(count("consent_grant")).toBe(1);
  });

  it("rejects an expired link", async () => {
    await call("POST", "/v2/auth/request", { email: "parent@example.com", consent: true });
    clock = new Date(clock.getTime() + 16 * 60_000);
    expect((await call("POST", "/v2/auth/verify", { token: tokenFrom(sent[0].link) })).status).toBe(410);
  });

  it("rate-limits per visitor IP via the trusted proxy and ignores forged headers", async () => {
    const viaProxy = (ip: string, key: string, email: string) =>
      handle(
        new Request("https://api.example/v2/auth/request", {
          method: "POST",
          headers: { origin: ORIGIN, "content-type": "application/json", "x-kb-proxy-key": key, "x-kb-client-ip": ip, "cf-connecting-ip": "76.76.21.1" },
          body: JSON.stringify({ email, consent: true }),
        }),
        deps({ proxyKey: "proxy-secret" }),
      );

    for (let index = 0; index < 11; index += 1) await viaProxy("198.51.100.1", "proxy-secret", `a${index}@example.com`);
    expect(sent).toHaveLength(10);
    await viaProxy("198.51.100.2", "proxy-secret", "b@example.com");
    expect(sent).toHaveLength(11);

    // Wrong key: the forged IP header is ignored and the connecting IP is used instead.
    for (let index = 0; index < 11; index += 1) await viaProxy(`203.0.113.${index}`, "wrong", `c${index}@example.com`);
    expect(sent).toHaveLength(21);
  });

  it("rejects state-changing calls from another origin", async () => {
    expect((await call("POST", "/v2/auth/request", { email: "a@b.co", consent: true }, undefined, "https://evil.example")).status).toBe(403);
    expect((await call("POST", "/v2/auth/request", { email: "a@b.co", consent: true }, undefined, null)).status).toBe(403);
  });

  it("signs out by revoking the session", async () => {
    const cookie = await signIn();
    expect(await (await call("GET", "/v2/session", undefined, cookie)).json()).toMatchObject({ authenticated: true });
    await call("POST", "/v2/auth/logout", {}, cookie);
    expect(await (await call("GET", "/v2/session", undefined, cookie)).json()).toEqual({ authenticated: false });
  });
});

describe("encrypted profile sync", () => {
  it("requires sign-in", async () => {
    expect((await call("GET", "/v2/sync")).status).toBe(401);
  });

  it("encrypts at rest and detects concurrent writes", async () => {
    const cookie = await signIn();
    const profile = { ageId: "9-12", nickname: "Ada-secret-nickname" };

    expect(await (await call("GET", "/v2/sync", undefined, cookie)).json()).toEqual({ version: 0, data: null });
    expect((await call("PUT", "/v2/sync", { expectedVersion: 0, data: profile }, cookie)).status).toBe(200);
    expect(JSON.stringify(db.raw.prepare("SELECT * FROM sync_blob").all())).not.toContain("Ada-secret-nickname");

    expect(await (await call("GET", "/v2/sync", undefined, cookie)).json()).toEqual({ version: 1, data: profile });
    const stale = await call("PUT", "/v2/sync", { expectedVersion: 0, data: { ageId: "6-8" } }, cookie);
    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({ version: 1 });
    expect(await (await call("PUT", "/v2/sync", { expectedVersion: 1, data: { ageId: "13-15" } }, cookie)).json()).toEqual({ version: 2 });
  });

  it("rejects oversized or malformed profiles", async () => {
    const cookie = await signIn();
    expect((await call("PUT", "/v2/sync", { expectedVersion: 0, data: { blob: "x".repeat(70_000) } }, cookie)).status).toBe(413);
    expect((await call("PUT", "/v2/sync", { expectedVersion: -1, data: {} }, cookie)).status).toBe(400);
  });
});

describe("routing", () => {
  it("returns 404 for unknown routes whether or not you are signed in, and 401 for real protected routes", async () => {
    expect((await call("GET", "/v2/nope")).status).toBe(404);
    expect((await call("POST", "/v2/nope", {})).status).toBe(404);
    const cookie = await signIn();
    expect((await call("GET", "/v2/nope", undefined, cookie)).status).toBe(404);
    expect((await call("GET", "/v2/sync")).status).toBe(401);
    expect((await call("GET", "/v2/session")).status).toBe(200);
  });
});

describe("account rights and cleanup", () => {
  it("exports and then fully deletes a guardian's data", async () => {
    const cookie = await signIn();
    await call("PUT", "/v2/sync", { expectedVersion: 0, data: { ageId: "9-12" } }, cookie);
    expect(await (await call("GET", "/v2/account/export", undefined, cookie)).json()).toMatchObject({ email: "parent@example.com", profile: { ageId: "9-12" } });
    // Deletion must be complete even on a database that does not enforce foreign keys.
    db.raw.exec("PRAGMA foreign_keys = OFF");

    expect((await call("DELETE", "/v2/account", undefined, cookie)).status).toBe(200);
    for (const table of ["guardian", "session", "sync_blob", "consent_grant", "auth_challenge"]) expect(count(table), table).toBe(0);
    expect(count("audit_event")).toBeGreaterThan(0);
    expect((await call("GET", "/v2/sync", undefined, cookie)).status).toBe(401);
  });

  it("forgets an email that was never confirmed, but keeps confirmed families", async () => {
    await signIn();
    await call("POST", "/v2/auth/request", { email: "typo@example.com", consent: true });
    expect(count("guardian")).toBe(2);
    clock = new Date(clock.getTime() + 2 * 86_400_000);
    await purgeExpired(db, clock);
    expect(count("guardian")).toBe(1);
  });

  it("purges expired challenges, sessions and rate records", async () => {
    await signIn();
    clock = new Date(clock.getTime() + 40 * 86_400_000);
    await purgeExpired(db, clock);
    expect(count("session")).toBe(0);
    expect(count("auth_challenge")).toBe(0);
    expect(count("rate_event")).toBe(0);
  });
});
