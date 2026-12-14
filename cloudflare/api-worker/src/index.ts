import {
  MAX_SUBMISSION_BYTES,
  RANKED_RULESET_VERSION,
  SESSION_TTL_MINUTES,
  aliasKey,
  isRankedAgeBand,
  sanitizeAlias,
  type RankedAgeBand,
} from "../../../shared/ranked";
import {
  BANK_VERSION,
  PUBLIC_QUESTIONS,
  isValidEmail,
  rankedRuleset,
  scoreIssuedSession,
  selectRankedQuestions,
  validateInviteCode,
  validateLeagueName,
} from "./core";
import { createDatabase } from "./db";
import type { SqlDatabase } from "./db";

interface Env {
  DB: SqlDatabase;
  TURSO_DATABASE_URL?: string;
  TURSO_AUTH_TOKEN?: string;
  ZEPTOMAIL_API_KEY?: string;
  ZEPTOMAIL_API_URL?: string;
  RESEND_API_KEY?: string;
  QUIZ_APP_ORIGIN?: string;
  QUIZ_FROM_EMAIL?: string;
  QUIZ_TOKEN_PEPPER?: string;
  QUIZ_DEV_MODE?: string;
  QUIZ_ALLOWED_ORIGINS?: string;
}

interface Guardian {
  id: string;
  email: string;
  session_id: string;
}

interface LeagueRow {
  id: string;
  name: string;
  age_band: RankedAgeBand;
  invite_code: string;
  learner_id: string;
  alias: string;
  member_count: number;
}

const SESSION_COOKIE = "kb_session";
const SESSION_DAYS = 30;
const MAGIC_LINK_MINUTES = 15;
const GUARDIAN_CONSENT_VERSION = "group-v1";
const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

function securityHeaders(): Record<string, string> {
  return {
    ...JSON_HEADERS,
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
}

function json(value: unknown, status = 200, requestId = ""): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { ...securityHeaders(), ...(requestId ? { "X-Request-Id": requestId } : {}) },
  });
}

function error(message: string, status = 400, requestId = ""): Response {
  return json({ error: message }, status, requestId);
}

function clampText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function nowIso(): string {
  return new Date().toISOString();
}

function futureIso(minutes: number): string {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/u, "");
}

function randomToken(bytes = 32): string {
  const value = new Uint8Array(bytes);
  crypto.getRandomValues(value);
  return bytesToBase64Url(value);
}

function inviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const value = new Uint8Array(8);
  crypto.getRandomValues(value);
  return [...value].map((byte) => alphabet[byte % alphabet.length]).join("");
}

async function sha256(value: string, pepper = ""): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${pepper}:${value}`),
  );
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function cookieValue(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=") || null;
  }
  return null;
}

function sessionCookie(value: string, env: Env, maxAge = SESSION_DAYS * 86_400): string {
  const secure = (env.QUIZ_APP_ORIGIN ?? "").startsWith("https://") ? "; Secure" : "";
  return `${SESSION_COOKIE}=${value}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function appOrigin(env: Env): string {
  return (env.QUIZ_APP_ORIGIN || "http://localhost:3000").replace(/\/+$/u, "");
}

function allowedOrigins(env: Env): string[] {
  return [appOrigin(env), ...(env.QUIZ_ALLOWED_ORIGINS ?? "").split(",")]
    .map((origin) => origin.trim().replace(/\/+$/u, ""))
    .filter(Boolean);
}

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get("origin");
  if (!origin || !allowedOrigins(env).includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    Vary: "Origin",
  };
}

async function readJson(request: Request): Promise<unknown> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > MAX_SUBMISSION_BYTES) {
    throw new Error("Request is too large.");
  }
  try {
    return await request.json();
  } catch {
    throw new Error("Invalid JSON.");
  }
}

function senderIdentity(env: Env): { address: string; name: string } {
  const raw = (env.QUIZ_FROM_EMAIL || "Kids Bible <noreply@example.com>").trim();
  const match = raw.match(/^(.*?)\s*<([^>]+)>$/u);
  if (match) {
    return {
      name: match[1].trim() || "Kids Bible",
      address: match[2].trim(),
    };
  }
  return { name: "Kids Bible", address: raw };
}

function authorizationValue(key: string): string {
  return key.trim().startsWith("Zoho-enczapikey")
    ? key.trim()
    : `Zoho-enczapikey ${key.trim()}`;
}

async function sendMagicLink(env: Env, email: string, link: string): Promise<void> {
  const sender = senderIdentity(env);
  const subject = "Your Kids Bible grown-up sign-in link";
  const text = `Use this single-use link within ${MAGIC_LINK_MINUTES} minutes to open the group quiz space:\n\n${link}\n\nIf you did not request this, you can ignore it.`;

  if (env.ZEPTOMAIL_API_KEY) {
    const response = await fetch(
      env.ZEPTOMAIL_API_URL || "https://api.zeptomail.in/v1.1/email",
      {
        method: "POST",
        headers: {
          Authorization: authorizationValue(env.ZEPTOMAIL_API_KEY),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: sender,
          to: [{ email_address: { address: email } }],
          subject,
          textbody: text,
          htmlbody: `<p>Use this single-use link within ${MAGIC_LINK_MINUTES} minutes to open the group quiz space:</p><p><a href="${link}">Open the Kids Bible group space</a></p><p>If you did not request this, you can ignore it.</p>`,
        }),
      },
    );
    if (!response.ok) {
      console.error("ZeptoMail rejected magic-link email", response.status);
      throw new Error("Email sign-in is temporarily unavailable.");
    }
    return;
  }

  if (env.RESEND_API_KEY) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.QUIZ_FROM_EMAIL || "Kids Bible <noreply@example.com>",
        to: [email],
        subject,
        text,
      }),
    });
    if (!response.ok) {
      console.error("Resend rejected magic-link email", response.status);
      throw new Error("Email sign-in is temporarily unavailable.");
    }
    return;
  }

  throw new Error("Email sign-in is not configured.");
}

async function guardianLeagues(env: Env, guardianId: string): Promise<LeagueRow[]> {
  const rows = await env.DB.prepare(
    `SELECT l.id, l.name, l.age_band, l.invite_code,
            lm.learner_id, le.alias,
            (SELECT COUNT(*) FROM league_member m2 WHERE m2.league_id = l.id) AS member_count
       FROM league l
       JOIN league_member lm ON lm.league_id = l.id
       JOIN learner le ON le.id = lm.learner_id
      WHERE le.guardian_id = ?1
        AND l.archived_at IS NULL
      ORDER BY l.created_at DESC`,
  )
    .bind(guardianId)
    .all<LeagueRow>();
  return rows.results ?? [];
}

async function membership(
  env: Env,
  guardianId: string,
  leagueId: string,
): Promise<{ league: LeagueRow; learnerId: string } | null> {
  if (!/^[0-9a-f-]{36}$/u.test(leagueId)) return null;
  const row = await env.DB.prepare(
    `SELECT l.id, l.name, l.age_band, l.invite_code, lm.learner_id, le.alias,
            (SELECT COUNT(*) FROM league_member m2 WHERE m2.league_id = l.id) AS member_count
       FROM league l
       JOIN league_member lm ON lm.league_id = l.id
       JOIN learner le ON le.id = lm.learner_id
      WHERE l.id = ?1 AND le.guardian_id = ?2 AND l.archived_at IS NULL`,
  )
    .bind(leagueId, guardianId)
    .first<LeagueRow>();
  return row ? { league: row, learnerId: row.learner_id } : null;
}

async function ensureLearner(
  env: Env,
  guardianId: string,
  ageBand: RankedAgeBand,
  aliasInput: string,
): Promise<{ id: string; alias: string }> {
  const alias = sanitizeAlias(aliasInput);
  const key = aliasKey(alias);
  const existing = await env.DB.prepare(
    `SELECT id, alias FROM learner
      WHERE guardian_id = ?1 AND alias_key = ?2 AND age_band = ?3`,
  )
    .bind(guardianId, key, ageBand)
    .first<{ id: string; alias: string }>();
  if (existing) return existing;
  await env.DB.prepare(
    `INSERT INTO learner (id, guardian_id, age_band, alias, alias_key, created_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6)
     ON CONFLICT(guardian_id, alias_key, age_band) DO NOTHING`,
  )
    .bind(crypto.randomUUID(), guardianId, ageBand, alias, key, nowIso())
    .run();
  const created = await env.DB.prepare(
    `SELECT id, alias FROM learner
      WHERE guardian_id = ?1 AND alias_key = ?2 AND age_band = ?3`,
  )
    .bind(guardianId, key, ageBand)
    .first<{ id: string; alias: string }>();
  if (!created) throw new Error("Could not create a learner profile.");
  return created;
}

function publicLeague(row: LeagueRow) {
  return {
    id: row.id,
    name: row.name,
    ageBand: row.age_band,
    inviteCode: row.invite_code,
    alias: row.alias,
    memberCount: Number(row.member_count ?? 0),
  };
}

function parseAgeBand(value: unknown): RankedAgeBand {
  if (!isRankedAgeBand(value)) throw new Error("Group challenges are for ages 9–18.");
  return value;
}

function sessionQuestions(questionIds: readonly string[]) {
  const lookup = new Map(PUBLIC_QUESTIONS.map((question) => [question.id, question]));
  return questionIds
    .map((id) => lookup.get(id))
    .filter((question): question is NonNullable<typeof question> => Boolean(question));
}

async function leaderboardPayload(env: Env, league: LeagueRow, learnerId: string) {
  const rows = await env.DB.prepare(
    `SELECT alias, points, correct, total, accuracy
       FROM leaderboard_entry
      WHERE league_id = ?1
      ORDER BY points DESC, accuracy DESC, updated_at ASC
      LIMIT 50`,
  )
    .bind(league.id)
    .all<{ alias: string; points: number; correct: number; total: number; accuracy: number }>();
  const entries = (rows.results ?? []).map((row) => ({
    alias: row.alias,
    points: Number(row.points),
    correct: Number(row.correct),
    total: Number(row.total),
    accuracy: Number(row.accuracy),
    isViewer: row.alias === league.alias,
  }));
  return {
    league: publicLeague(league),
    leaderboard: entries,
    viewer: { alias: league.alias, learnerId },
  };
}

async function authenticate(request: Request, env: Env): Promise<Guardian | null> {
  const raw = cookieValue(request, SESSION_COOKIE);
  if (!raw) return null;
  const tokenHash = await sha256(raw, env.QUIZ_TOKEN_PEPPER ?? "");
  const row = await env.DB.prepare(
    `SELECT gs.id AS session_id, g.id, g.email
       FROM guardian_session gs
       JOIN guardian g ON g.id = gs.guardian_id
      WHERE gs.token_hash = ?1
        AND gs.revoked_at IS NULL
        AND gs.expires_at > ?2`,
  )
    .bind(tokenHash, nowIso())
    .first<Guardian>();
  return row ?? null;
}

async function withCors(request: Request, env: Env, response: Response): Promise<Response> {
  for (const [key, value] of Object.entries(corsHeaders(request, env))) {
    response.headers.set(key, value);
  }
  return response;
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const id = crypto.randomUUID();
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    try {
      if (path === "/health" && request.method === "GET") {
        let database = "ok";
        try {
          await createDatabase(env).prepare("SELECT 1 AS ok").first();
        } catch {
          database = "unavailable";
        }
        const emailConfigured = Boolean(
          env.QUIZ_FROM_EMAIL && (env.ZEPTOMAIL_API_KEY || env.RESEND_API_KEY),
        );
        const healthy = database === "ok" && emailConfigured;
        return withCors(
          request,
          env,
          json(
            {
              service: "kids-bible-quiz",
              status: healthy ? "ok" : "degraded",
              database,
              emailConfigured,
              bankVersion: BANK_VERSION,
              ruleset: RANKED_RULESET_VERSION,
            },
            healthy ? 200 : 503,
            id,
          ),
        );
      }

      try {
        env.DB = createDatabase(env);
      } catch {
        return withCors(
          request,
          env,
          error("Group challenges are not configured on this deployment.", 503, id),
        );
      }

      if (path === "/v1/auth/magic-link" && request.method === "POST") {
        const body = (await readJson(request)) as Record<string, unknown>;
        const email = clampText(body.email, 254).toLowerCase();
        if (!isValidEmail(email)) return error("Enter a grown-up email address.", 400, id);
        if (body.consent !== true) {
          return error("Please confirm the grown-up supervision and privacy notice.", 400, id);
        }
        await env.DB.prepare(
          `INSERT INTO guardian (id, email, created_at)
           VALUES (?1, ?2, ?3)
           ON CONFLICT(email) DO NOTHING`,
        )
          .bind(crypto.randomUUID(), email, nowIso())
          .run();
        const guardian = await env.DB.prepare("SELECT id FROM guardian WHERE email = ?1")
          .bind(email)
          .first<{ id: string }>();
        if (!guardian) return error("Sign-in is temporarily unavailable.", 503, id);
        await env.DB.batch([
          env.DB.prepare(
            "UPDATE guardian SET consent_version = ?1, consented_at = ?2 WHERE id = ?3",
          ).bind(GUARDIAN_CONSENT_VERSION, nowIso(), guardian.id),
          env.DB.prepare(
            `INSERT INTO consent_grant
              (id, guardian_id, scope, policy_version, granted_at)
             VALUES (?1, ?2, 'group-challenge', ?3, ?4)`,
          ).bind(crypto.randomUUID(), guardian.id, GUARDIAN_CONSENT_VERSION, nowIso()),
        ]);

        const recent = await env.DB.prepare(
          `SELECT COUNT(*) AS count FROM auth_token
            WHERE guardian_id = ?1 AND created_at > ?2`,
        )
          .bind(guardian.id, new Date(Date.now() - 15 * 60_000).toISOString())
          .first<{ count: number }>();
        // Always return the same message whether or not a throttle applies.
        if (Number(recent?.count ?? 0) < 5) {
          const token = randomToken();
          await env.DB.prepare(
            `INSERT INTO auth_token (id, guardian_id, token_hash, created_at, expires_at)
             VALUES (?1, ?2, ?3, ?4, ?5)`,
          )
            .bind(
              crypto.randomUUID(),
              guardian.id,
              await sha256(token, env.QUIZ_TOKEN_PEPPER ?? ""),
              nowIso(),
              futureIso(MAGIC_LINK_MINUTES),
            )
            .run();
          const link = `${appOrigin(env)}/api/quiz/v1/auth/verify?token=${encodeURIComponent(token)}`;
          if (env.QUIZ_DEV_MODE === "true") {
            return withCors(
              request,
              env,
              json(
                {
                  kind: "magic-link",
                  message: "Development sign-in link created.",
                  devLink: link,
                },
                202,
                id,
              ),
            );
          }
          await sendMagicLink(env, email, link);
        }
        return withCors(
          request,
          env,
          json(
            {
              kind: "magic-link",
              message: "If that email can be used, a sign-in link is on its way.",
            },
            202,
            id,
          ),
        );
      }

      if (path === "/v1/auth/verify" && request.method === "GET") {
        const token = url.searchParams.get("token") ?? "";
        if (!token || token.length > 120) return error("This sign-in link is invalid.", 400, id);
        const hash = await sha256(token, env.QUIZ_TOKEN_PEPPER ?? "");
        const row = await env.DB.prepare(
          `SELECT id, guardian_id FROM auth_token
            WHERE token_hash = ?1 AND used_at IS NULL AND expires_at > ?2`,
        )
          .bind(hash, nowIso())
          .first<{ id: string; guardian_id: string }>();
        if (!row) return error("This sign-in link has expired or was already used.", 410, id);
        const sessionToken = randomToken();
        await env.DB.batch([
          env.DB.prepare("UPDATE auth_token SET used_at = ?1 WHERE id = ?2 AND used_at IS NULL")
            .bind(nowIso(), row.id),
          env.DB.prepare(
            `INSERT INTO guardian_session (id, guardian_id, token_hash, created_at, expires_at)
             VALUES (?1, ?2, ?3, ?4, ?5)`,
          ).bind(
            crypto.randomUUID(),
            row.guardian_id,
            await sha256(sessionToken, env.QUIZ_TOKEN_PEPPER ?? ""),
            nowIso(),
            futureIso(SESSION_DAYS * 24 * 60),
          ),
        ]);
        return withCors(
          request,
          env,
          new Response(null, {
            status: 303,
            headers: {
              Location: `${appOrigin(env)}/quiz?group=1`,
              "Set-Cookie": sessionCookie(sessionToken, env),
              "Cache-Control": "no-store",
            },
          }),
        );
      }

      if (path === "/v1/auth/session" && request.method === "GET") {
        const current = await authenticate(request, env);
        if (!current) return withCors(request, env, json({ authenticated: false }, 200, id));
        const leagues = await guardianLeagues(env, current.id);
        return withCors(
          request,
          env,
          json(
            {
              authenticated: true,
              guardian: { email: current.email },
              leagues: leagues.map(publicLeague),
            },
            200,
            id,
          ),
        );
      }

      if (path === "/v1/auth/logout" && request.method === "POST") {
        const current = await authenticate(request, env);
        if (current) {
          await env.DB.prepare("UPDATE guardian_session SET revoked_at = ?1 WHERE id = ?2")
            .bind(nowIso(), current.session_id)
            .run();
        }
        return withCors(
          request,
          env,
          new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { ...securityHeaders(), "Set-Cookie": sessionCookie("", env, 0) },
          }),
        );
      }

      const guardian = await authenticate(request, env);
      if (!guardian) {
        return withCors(request, env, error("Please sign in as a grown-up.", 401, id));
      }

      if (path === "/v1/leagues" && request.method === "POST") {
        const body = (await readJson(request)) as Record<string, unknown>;
        const ageBand = parseAgeBand(body.ageBand);
        const name = validateLeagueName(clampText(body.name, 60));
        const owned = await env.DB.prepare(
          "SELECT COUNT(*) AS count FROM league WHERE owner_guardian_id = ?1",
        )
          .bind(guardian.id)
          .first<{ count: number }>();
        if (Number(owned?.count ?? 0) >= 10) {
          return error("This account already owns the maximum of ten groups.", 409, id);
        }
        const learner = await ensureLearner(env, guardian.id, ageBand, clampText(body.alias, 30));
        const leagueId = crypto.randomUUID();
        let code = inviteCode();
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const collision = await env.DB.prepare(
            "SELECT 1 AS found FROM league WHERE invite_code = ?1",
          )
            .bind(code)
            .first<{ found: number }>();
          if (!collision) break;
          code = inviteCode();
        }
        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO league (id, owner_guardian_id, name, age_band, invite_code, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
          ).bind(leagueId, guardian.id, name, ageBand, code, nowIso()),
          env.DB.prepare(
            `INSERT INTO league_member (id, league_id, learner_id, joined_at)
             VALUES (?1, ?2, ?3, ?4)`,
          ).bind(crypto.randomUUID(), leagueId, learner.id, nowIso()),
        ]);
        const row = await membership(env, guardian.id, leagueId);
        if (!row) return error("The group was created but could not be opened.", 500, id);
        return withCors(request, env, json({ league: publicLeague(row.league) }, 201, id));
      }

      if (path === "/v1/leagues/join" && request.method === "POST") {
        const body = (await readJson(request)) as Record<string, unknown>;
        const code = validateInviteCode(clampText(body.inviteCode, 12));
        const league = await env.DB.prepare(
          `SELECT id, age_band FROM league WHERE invite_code = ?1 AND archived_at IS NULL`,
        )
          .bind(code)
          .first<{ id: string; age_band: RankedAgeBand }>();
        if (!league) return error("That invite code was not found.", 404, id);
        const ageBand = parseAgeBand(body.ageBand);
        if (ageBand !== league.age_band) {
          return error("This group is for a different age path.", 409, id);
        }
        const learner = await ensureLearner(env, guardian.id, ageBand, clampText(body.alias, 30));
        const joined = await env.DB.prepare(
          `SELECT COUNT(*) AS count FROM league_member lm
             JOIN learner le ON le.id = lm.learner_id
            WHERE le.guardian_id = ?1`,
        )
          .bind(guardian.id)
          .first<{ count: number }>();
        if (Number(joined?.count ?? 0) >= 20) {
          return error("This account has reached the maximum of twenty group memberships.", 409, id);
        }
        const count = await env.DB.prepare(
          "SELECT COUNT(*) AS count FROM league_member WHERE league_id = ?1",
        )
          .bind(league.id)
          .first<{ count: number }>();
        if (Number(count?.count ?? 0) >= 40) return error("This group is full.", 409, id);
        await env.DB.prepare(
          `INSERT INTO league_member (id, league_id, learner_id, joined_at)
           VALUES (?1, ?2, ?3, ?4)
           ON CONFLICT(league_id, learner_id) DO NOTHING`,
        )
          .bind(crypto.randomUUID(), league.id, learner.id, nowIso())
          .run();
        const row = await membership(env, guardian.id, league.id);
        if (!row) return error("Could not join this group.", 500, id);
        return withCors(request, env, json({ league: publicLeague(row.league) }, 200, id));
      }

      const leagueMatch = path.match(/^\/v1\/leagues\/([0-9a-f-]{36})\/leaderboard$/u);
      if (leagueMatch && request.method === "GET") {
        const row = await membership(env, guardian.id, leagueMatch[1]);
        if (!row) return error("Group not found.", 404, id);
        return withCors(
          request,
          env,
          json(await leaderboardPayload(env, row.league, row.learnerId), 200, id),
        );
      }

      if (path === "/v1/quiz/sessions" && request.method === "POST") {
        const body = (await readJson(request)) as Record<string, unknown>;
        const leagueId = clampText(body.leagueId, 36);
        const row = await membership(env, guardian.id, leagueId);
        if (!row) return error("Group not found.", 404, id);
        await env.DB.prepare(
          `DELETE FROM quiz_session
            WHERE status = 'issued' AND expires_at <= ?1
              AND id IN (
                SELECT id FROM quiz_session
                 WHERE status = 'issued' AND expires_at <= ?1
                 LIMIT 100
              )`,
        )
          .bind(nowIso())
          .run();
        const active = await env.DB.prepare(
          `SELECT id, question_ids, expires_at FROM quiz_session
            WHERE learner_id = ?1 AND status = 'issued' AND expires_at > ?2
            ORDER BY created_at DESC LIMIT 1`,
        )
          .bind(row.learnerId, nowIso())
          .first<{ id: string; question_ids: string; expires_at: string }>();
        if (active) {
          const questionIds = JSON.parse(active.question_ids) as string[];
          return withCors(
            request,
            env,
            json(
              {
                session: {
                  id: active.id,
                  leagueId: row.league.id,
                  ageBand: row.league.age_band,
                  questions: sessionQuestions(questionIds),
                  expiresAt: active.expires_at,
                  rulesetVersion: rankedRuleset(),
                },
              },
              200,
              id,
            ),
          );
        }
        const questions = selectRankedQuestions(row.league.age_band);
        const sessionId = crypto.randomUUID();
        const expiresAt = futureIso(SESSION_TTL_MINUTES);
        await env.DB.prepare(
          `INSERT INTO quiz_session
            (id, league_id, learner_id, question_ids, ruleset_version, created_at, expires_at, status)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'issued')`,
        )
          .bind(
            sessionId,
            row.league.id,
            row.learnerId,
            JSON.stringify(questions.map((question) => question.id)),
            rankedRuleset(),
            nowIso(),
            expiresAt,
          )
          .run();
        return withCors(
          request,
          env,
          json(
            {
              session: {
                id: sessionId,
                leagueId: row.league.id,
                ageBand: row.league.age_band,
                questions,
                expiresAt,
                rulesetVersion: rankedRuleset(),
              },
            },
            201,
            id,
          ),
        );
      }

      const submitMatch = path.match(/^\/v1\/quiz\/sessions\/([0-9a-f-]{36})\/submit$/u);
      if (submitMatch && request.method === "POST") {
        const body = await readJson(request);
        const owned = await env.DB.prepare(
          `SELECT qs.id, qs.league_id, qs.learner_id, qs.question_ids, qs.status,
                  qs.expires_at, qs.result_json, l.age_band, le.alias
             FROM quiz_session qs
             JOIN league l ON l.id = qs.league_id
             JOIN learner le ON le.id = qs.learner_id
            WHERE qs.id = ?1 AND le.guardian_id = ?2`,
        )
          .bind(submitMatch[1], guardian.id)
          .first<{
            id: string;
            league_id: string;
            learner_id: string;
            question_ids: string;
            status: string;
            expires_at: string;
            result_json: string | null;
            age_band: RankedAgeBand;
            alias: string;
          }>();
        if (!owned) return error("Challenge not found.", 404, id);
        if (owned.status === "submitted" && owned.result_json) {
          return withCors(
            request,
            env,
            json(
              { result: JSON.parse(owned.result_json), accepted: false, idempotent: true },
              200,
              id,
            ),
          );
        }
        if (owned.status === "expired" || owned.expires_at <= nowIso()) {
          await env.DB.prepare(
            "UPDATE quiz_session SET status = 'expired' WHERE id = ?1 AND status = 'issued'",
          )
            .bind(owned.id)
            .run();
          return error("This challenge expired. Start a fresh one.", 410, id);
        }

        let parsed: ReturnType<typeof scoreIssuedSession>;
        try {
          const questionIds = JSON.parse(owned.question_ids) as string[];
          parsed = scoreIssuedSession(questionIds, body);
        } catch (caught) {
          return error(caught instanceof Error ? caught.message : "Invalid submission.", 400, id);
        }
        const result = {
          sessionId: owned.id,
          leagueId: owned.league_id,
          points: parsed.score.points,
          correct: parsed.score.correct,
          total: parsed.score.total,
          accuracy: parsed.score.accuracy,
          stars: parsed.score.stars,
          answers: parsed.score.answers,
          verified: true,
          finishedAt: nowIso(),
        };
        await env.DB.batch([
          env.DB.prepare(
            `INSERT OR IGNORE INTO score_submission
              (id, session_id, league_id, learner_id, points, correct, total, accuracy, stars,
               answers_json, idempotency_key, created_at)
             SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12
              WHERE EXISTS (SELECT 1 FROM quiz_session WHERE id = ?2 AND status = 'issued')`,
          ).bind(
            crypto.randomUUID(),
            owned.id,
            owned.league_id,
            owned.learner_id,
            result.points,
            result.correct,
            result.total,
            result.accuracy,
            result.stars,
            JSON.stringify(result.answers),
            parsed.idempotencyKey,
            result.finishedAt,
          ),
          env.DB.prepare(
            `UPDATE quiz_session
                SET status = 'submitted', result_json = ?1, submitted_at = ?2
              WHERE id = ?3 AND status = 'issued'
                AND EXISTS (SELECT 1 FROM score_submission WHERE session_id = ?3)`,
          ).bind(JSON.stringify(result), result.finishedAt, owned.id),
          env.DB.prepare(
            `INSERT INTO leaderboard_entry
              (id, league_id, learner_id, alias, points, correct, total, accuracy, updated_at)
             SELECT ?1, s.league_id, s.learner_id, le.alias,
                    s.points, s.correct, s.total, s.accuracy, s.created_at
               FROM score_submission s
               JOIN learner le ON le.id = s.learner_id
              WHERE s.session_id = ?2
             ON CONFLICT(league_id, learner_id) DO UPDATE SET
               alias = excluded.alias,
               points = excluded.points,
               correct = excluded.correct,
               total = excluded.total,
               accuracy = excluded.accuracy,
               updated_at = excluded.updated_at
             WHERE excluded.points > leaderboard_entry.points
                OR (excluded.points = leaderboard_entry.points
                    AND excluded.accuracy > leaderboard_entry.accuracy)`,
          ).bind(
            crypto.randomUUID(),
            owned.id,
          ),
        ]);

        const stored = await env.DB.prepare(
          "SELECT result_json FROM quiz_session WHERE id = ?1 AND status = 'submitted'",
        )
          .bind(owned.id)
          .first<{ result_json: string | null }>();
        const persisted = stored?.result_json ? JSON.parse(stored.result_json) : result;
        return withCors(
          request,
          env,
          json({ result: persisted, accepted: true, idempotent: false }, 201, id),
        );
      }

      const resultMatch = path.match(/^\/v1\/quiz\/sessions\/([0-9a-f-]{36})\/result$/u);
      if (resultMatch && request.method === "GET") {
        const row = await env.DB.prepare(
          `SELECT qs.result_json
             FROM quiz_session qs
             JOIN league_member lm ON lm.league_id = qs.league_id
             JOIN learner le ON le.id = lm.learner_id
            WHERE qs.id = ?1 AND le.guardian_id = ?2`,
        )
          .bind(resultMatch[1], guardian.id)
          .first<{ result_json: string | null }>();
        if (!row?.result_json) return error("Result not found.", 404, id);
        return withCors(request, env, json({ result: JSON.parse(row.result_json) }, 200, id));
      }
      if (path === "/v1/reports" && request.method === "POST") {
        const body = (await readJson(request)) as Record<string, unknown>;
        const leagueId = clampText(body.leagueId, 36);
        const row = await membership(env, guardian.id, leagueId);
        if (!row) return error("Group not found.", 404, id);
        const targetAlias = sanitizeAlias(clampText(body.targetAlias, 30));
        const reason = clampText(body.reason, 500);
        if (reason.length < 10) return error("Please add a short reason.", 400, id);
        await env.DB.prepare(
          `INSERT INTO moderation_report
            (id, guardian_id, league_id, target_alias, reason, created_at, status)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'open')`,
        )
          .bind(crypto.randomUUID(), guardian.id, leagueId, targetAlias, reason, nowIso())
          .run();
        return withCors(request, env, json({ ok: true }, 201, id));
      }

      if (path === "/v1/privacy/export" && request.method === "GET") {
        const [leagues, learners, submissions, consents] = await Promise.all([
          guardianLeagues(env, guardian.id),
          env.DB.prepare(
            "SELECT id, age_band, alias, created_at FROM learner WHERE guardian_id = ?1",
          )
            .bind(guardian.id)
            .all(),
          env.DB.prepare(
            `SELECT s.points, s.correct, s.total, s.accuracy, s.stars, s.created_at
               FROM score_submission s
               JOIN learner le ON le.id = s.learner_id
              WHERE le.guardian_id = ?1
              ORDER BY s.created_at DESC`,
          )
            .bind(guardian.id)
            .all(),
          env.DB.prepare(
            `SELECT scope, policy_version, granted_at, revoked_at
               FROM consent_grant
              WHERE guardian_id = ?1
              ORDER BY granted_at DESC`,
          )
            .bind(guardian.id)
            .all(),
        ]);
        return withCors(
          request,
          env,
          json(
            {
              exportedAt: nowIso(),
              guardian: { email: guardian.email },
              leagues: leagues.map(publicLeague),
              learners: learners.results ?? [],
              scores: submissions.results ?? [],
              consents: consents.results ?? [],
            },
            200,
            id,
          ),
        );
      }

      if (path === "/v1/privacy/deletion" && request.method === "POST") {
        // Explicit deletes keep this safe even if a runtime connection does not
        // enforce foreign keys. The batch is one transaction.
        await env.DB.batch([
          env.DB.prepare(
            "DELETE FROM moderation_report WHERE guardian_id = ?1 OR league_id IN (SELECT id FROM league WHERE owner_guardian_id = ?1)",
          ).bind(guardian.id),
          env.DB.prepare(
            "DELETE FROM score_submission WHERE learner_id IN (SELECT id FROM learner WHERE guardian_id = ?1) OR league_id IN (SELECT id FROM league WHERE owner_guardian_id = ?1)",
          ).bind(guardian.id),
          env.DB.prepare(
            "DELETE FROM leaderboard_entry WHERE learner_id IN (SELECT id FROM learner WHERE guardian_id = ?1) OR league_id IN (SELECT id FROM league WHERE owner_guardian_id = ?1)",
          ).bind(guardian.id),
          env.DB.prepare(
            "DELETE FROM quiz_session WHERE learner_id IN (SELECT id FROM learner WHERE guardian_id = ?1) OR league_id IN (SELECT id FROM league WHERE owner_guardian_id = ?1)",
          ).bind(guardian.id),
          env.DB.prepare(
            "DELETE FROM league_member WHERE learner_id IN (SELECT id FROM learner WHERE guardian_id = ?1) OR league_id IN (SELECT id FROM league WHERE owner_guardian_id = ?1)",
          ).bind(guardian.id),
          env.DB.prepare(
            "DELETE FROM league WHERE owner_guardian_id = ?1",
          ).bind(guardian.id),
          env.DB.prepare(
            "DELETE FROM learner WHERE guardian_id = ?1",
          ).bind(guardian.id),
          env.DB.prepare("DELETE FROM consent_grant WHERE guardian_id = ?1").bind(guardian.id),
          env.DB.prepare("DELETE FROM auth_token WHERE guardian_id = ?1").bind(guardian.id),
          env.DB.prepare("DELETE FROM guardian_session WHERE guardian_id = ?1").bind(guardian.id),
          env.DB.prepare("DELETE FROM guardian WHERE id = ?1").bind(guardian.id),
        ]);
        return withCors(
          request,
          env,
          new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { ...securityHeaders(), "Set-Cookie": sessionCookie("", env, 0) },
          }),
        );
      }

      return withCors(request, env, error("Not found.", 404, id));
    } catch (caught) {
      console.error("quiz-api-error", path, caught instanceof Error ? caught.message : "unknown");
      return withCors(request, env, error("The group quiz service is unavailable.", 500, id));
    }
  },
} satisfies { fetch(request: Request, env: Env): Promise<Response> };

export { PUBLIC_QUESTIONS };

