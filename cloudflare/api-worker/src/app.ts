import type { Db } from "./db";

export interface AppConfig {
  appOrigin: string;
  /** Extra secret mixed into every stored token hash. Required. */
  pepper: string;
  /** Base64 of 32 random bytes; encrypts synced profiles at rest. Required. */
  syncKey: string;
  secureCookie: boolean;
  /** Shared with the Vercel proxy; lets it pass the real visitor IP for rate limits. */
  proxyKey?: string;
}

export interface Deps {
  db: Db;
  config: AppConfig;
  sendEmail: (to: string, link: string) => Promise<void>;
  now?: () => Date;
}

export const CONSENT_VERSION = "guardian-v1";
const COOKIE = "__Host-kb_session";
const CHALLENGE_MINUTES = 15;
const SESSION_DAYS = 30;
const MAX_SYNC_BYTES = 65_536;
const EMAIL_PATTERN = /^[^\s@<>()]{1,64}@[^\s@<>()]{1,255}\.[^\s@<>()]{2,}$/u;

const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

function json(value: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(value), { status, headers: { ...HEADERS, ...extra } });
}

const ERROR_CODES: Record<number, string> = {
  400: "bad_request", 401: "unauthorized", 403: "forbidden", 404: "not_found", 410: "gone",
  413: "too_large", 429: "rate_limited", 503: "unavailable",
};

const fail = (message: string, status: number) =>
  json(
    { error: message, code: ERROR_CODES[status] ?? "server_error", ...(status === 429 ? { retryAfter: 60 } : {}) },
    status,
    status === 429 ? { "Retry-After": "60" } : {},
  );

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function digest(pepper: string, value: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${pepper}:${value}`)));
}

/** Compares secrets without revealing, through timing, how much of a guess was right. */
function sameSecret(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

function randomToken(bytes = 32): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(bytes))).toString("base64url");
}

async function syncKey(config: AppConfig): Promise<CryptoKey> {
  const raw = Buffer.from(config.syncKey, "base64");
  if (raw.length !== 32) throw new Error("SYNC_KEY must be 32 bytes, base64 encoded.");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

async function readSync(db: Db, config: AppConfig, guardianId: string): Promise<{ version: number; data: unknown }> {
  const row = (await db.execute("SELECT version, iv, ciphertext FROM sync_blob WHERE guardian_id = ?", [guardianId])).rows[0];
  if (!row) return { version: 0, data: null };
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: Buffer.from(String(row.iv), "base64") },
    await syncKey(config),
    Buffer.from(String(row.ciphertext), "base64"),
  );
  return { version: Number(row.version), data: JSON.parse(new TextDecoder().decode(plain)) };
}

function cookieValue(request: Request, name: string): string | null {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=") || null;
  }
  return null;
}

function sessionCookie(value: string, config: AppConfig, maxAge: number): string {
  const name = config.secureCookie ? COOKIE : COOKIE.replace("__Host-", "");
  return `${name}=${value}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${config.secureCookie ? "; Secure" : ""}`;
}

async function allow(db: Db, bucket: string, limit: number, windowMs: number, now: Date): Promise<boolean> {
  const since = new Date(now.getTime() - windowMs).toISOString();
  // Counting and recording in one statement, so requests arriving together cannot slip past the limit.
  const result = await db.execute(
    "INSERT INTO rate_event (bucket, created_at) SELECT ?, ? WHERE (SELECT COUNT(*) FROM rate_event WHERE bucket = ? AND created_at > ?) < ?",
    [bucket, now.toISOString(), bucket, since, limit],
  );
  return result.rowsAffected === 1;
}

const MAX_BODY = 100_000;

async function readBody(request: Request, maxBytes = MAX_BODY): Promise<Record<string, unknown> | null> {
  const text = await request.text();
  return text.length > maxBytes ? null : parseBody(text);
}

function parseBody(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

interface Guardian {
  id: string;
  email: string;
  sessionId: string;
}

async function authenticate(request: Request, deps: Deps, now: Date): Promise<Guardian | null> {
  const raw = cookieValue(request, deps.config.secureCookie ? COOKIE : COOKIE.replace("__Host-", ""));
  if (!raw) return null;
  const result = await deps.db.execute(
    `SELECT s.id AS session_id, g.id, g.email FROM session s JOIN guardian g ON g.id = s.guardian_id
      WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?`,
    [await digest(deps.config.pepper, raw), now.toISOString()],
  );
  const row = result.rows[0];
  return row ? { id: String(row.id), email: String(row.email), sessionId: String(row.session_id) } : null;
}

const ROUTES = new Set([
  "GET /v2/session", "POST /v2/auth/request", "POST /v2/auth/verify", "POST /v2/auth/logout",
  "GET /v2/sync", "PUT /v2/sync", "GET /v2/account/export", "DELETE /v2/account",
]);

export async function handle(request: Request, deps: Deps): Promise<Response> {
  const { db, config } = deps;
  if (!config.pepper || !config.syncKey) return fail("Service is not configured.", 503);

  const now = deps.now?.() ?? new Date();
  const nowIso = now.toISOString();
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/u, "");
  const method = request.method;

  if (path === "/health" && method === "GET") return json({ status: "ok" });

  // Unknown routes are 404 for everyone; only real routes reveal whether you are signed in.
  if (!ROUTES.has(`${method} ${path}`)) return fail("Not found.", 404);

  // Cookie-authenticated, state-changing calls must come from our own site.
  if (method !== "GET" && request.headers.get("origin") !== config.appOrigin) {
    return fail("Origin not allowed.", 403);
  }

  const trustedProxy =
    Boolean(config.proxyKey) && sameSecret(request.headers.get("x-kb-proxy-key") ?? "", config.proxyKey ?? "");
  const clientIp =
    (trustedProxy ? request.headers.get("x-kb-client-ip") : null) ?? request.headers.get("cf-connecting-ip") ?? "unknown";
  const ipKey = await digest(config.pepper, clientIp);

  try {
    if (path === "/v2/auth/request" && method === "POST") {
      const body = await readBody(request, 2_000);
      const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!EMAIL_PATTERN.test(email) || email.length > 254) return fail("Enter a grown-up email address.", 400);
      if (body?.consent !== true) return fail("Please confirm the grown-up supervision and privacy notice.", 400);

      const emailKey = await digest(config.pepper, email);
      const allowed =
        (await allow(db, `ip:${ipKey}:request`, 10, 3_600_000, now)) &&
        (await allow(db, `email:${emailKey}:request`, 5, 900_000, now));

      // Identical response whether or not the request was throttled or the email is new.
      if (allowed) {
        const guardianId = crypto.randomUUID();
        await db.execute("INSERT INTO guardian (id, email, created_at) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING", [guardianId, email, nowIso]);
        const guardian = (await db.execute("SELECT id FROM guardian WHERE email = ?", [email])).rows[0];
        const token = randomToken();
        await db.execute(
          "INSERT INTO auth_challenge (id, guardian_id, token_hash, consent_version, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)",
          [crypto.randomUUID(), String(guardian.id), await digest(config.pepper, token), CONSENT_VERSION, nowIso, new Date(now.getTime() + CHALLENGE_MINUTES * 60_000).toISOString()],
        );
        // The token travels in the URL fragment, so link scanners cannot consume it.
        await deps.sendEmail(email, `${config.appOrigin}/grown-ups/confirm#token=${token}`).catch((error: unknown) => {
          // Never log the address or the link.
          console.error("sign-in email failed", error instanceof Error ? error.name : "unknown");
        });
      }
      return json({ message: "If that email can be used, a sign-in link is on its way." }, 202);
    }

    if (path === "/v2/auth/verify" && method === "POST") {
      if (!(await allow(db, `ip:${ipKey}:verify`, 30, 900_000, now))) return fail("Too many attempts. Try again later.", 429);
      const body = await readBody(request, 1_000);
      const token = typeof body?.token === "string" ? body.token : "";
      if (!token || token.length > 120) return fail("This sign-in link is invalid.", 400);

      const hash = await digest(config.pepper, token);
      const challenge = (await db.execute(
        "SELECT id, guardian_id, consent_version FROM auth_challenge WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
        [hash, nowIso],
      )).rows[0];
      if (!challenge) return fail("This sign-in link has expired or was already used.", 410);

      // Conditional update makes the link strictly single-use, even under concurrent requests.
      const claimed = await db.execute("UPDATE auth_challenge SET used_at = ? WHERE id = ? AND used_at IS NULL", [nowIso, String(challenge.id)]);
      if (claimed.rowsAffected !== 1) return fail("This sign-in link has expired or was already used.", 410);

      const sessionToken = randomToken();
      await db.batch([
        { sql: "INSERT INTO consent_grant (id, guardian_id, scope, policy_version, granted_at) VALUES (?, ?, 'guardian-account', ?, ?)", args: [crypto.randomUUID(), String(challenge.guardian_id), String(challenge.consent_version), nowIso] },
        { sql: "INSERT INTO session (id, guardian_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)", args: [crypto.randomUUID(), String(challenge.guardian_id), await digest(config.pepper, sessionToken), nowIso, new Date(now.getTime() + SESSION_DAYS * 86_400_000).toISOString()] },
        { sql: "INSERT INTO audit_event (id, action, created_at) VALUES (?, 'sign_in', ?)", args: [crypto.randomUUID(), nowIso] },
      ]);
      return json({ authenticated: true }, 200, { "Set-Cookie": sessionCookie(sessionToken, config, SESSION_DAYS * 86_400) });
    }

    const guardian = await authenticate(request, deps, now);

    if (path === "/v2/session" && method === "GET") {
      return json(guardian ? { authenticated: true, guardian: { email: guardian.email } } : { authenticated: false });
    }
    if (path === "/v2/auth/logout" && method === "POST") {
      if (guardian) await db.execute("UPDATE session SET revoked_at = ? WHERE id = ?", [nowIso, guardian.sessionId]);
      return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", config, 0) });
    }

    if (!guardian) return fail("Please sign in as a grown-up.", 401);

    if (path === "/v2/sync" && method === "GET") {
      return json(await readSync(db, config, guardian.id));
    }

    if (path === "/v2/sync" && method === "PUT") {
      const text = await request.text();
      if (text.length > MAX_BODY) return fail("Profile is too large to sync.", 413);
      const body = parseBody(text);
      const expected = body?.expectedVersion;
      if (!Number.isInteger(expected) || (expected as number) < 0 || !body?.data || typeof body.data !== "object" || Array.isArray(body.data)) {
        return fail("A version and profile data are required.", 400);
      }
      const serialized = JSON.stringify(body.data);
      if (new TextEncoder().encode(serialized).length > MAX_SYNC_BYTES) return fail("Profile is too large to sync.", 413);

      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await syncKey(config), new TextEncoder().encode(serialized)));
      const ivText = Buffer.from(iv).toString("base64");
      const cipherText = Buffer.from(cipher).toString("base64");

      const written =
        expected === 0
          ? await db.execute("INSERT INTO sync_blob (guardian_id, version, iv, ciphertext, updated_at) VALUES (?, 1, ?, ?, ?) ON CONFLICT(guardian_id) DO NOTHING", [guardian.id, ivText, cipherText, nowIso])
          : await db.execute("UPDATE sync_blob SET version = version + 1, iv = ?, ciphertext = ?, updated_at = ? WHERE guardian_id = ? AND version = ?", [ivText, cipherText, nowIso, guardian.id, expected as number]);
      if (written.rowsAffected !== 1) {
        const current = (await db.execute("SELECT version FROM sync_blob WHERE guardian_id = ?", [guardian.id])).rows[0];
        return json({ error: "Another device saved first.", version: Number(current?.version ?? 0) }, 409);
      }
      return json({ version: (expected as number) + 1 });
    }

    if (path === "/v2/account/export" && method === "GET") {
      const consents = (await db.execute("SELECT scope, policy_version, granted_at FROM consent_grant WHERE guardian_id = ?", [guardian.id])).rows;
      // An export is everything held about the family, including the synced profile.
      const { data: profile } = await readSync(db, config, guardian.id);
      return json({ email: guardian.email, consents, profile });
    }

    if (path === "/v2/account" && method === "DELETE") {
      // Each table is cleared by name: cascading deletes only run where the database enforces foreign keys.
      await db.batch([
        ...["sync_blob", "consent_grant", "auth_challenge", "session"].map((table) => ({ sql: `DELETE FROM ${table} WHERE guardian_id = ?`, args: [guardian.id] })),
        { sql: "DELETE FROM guardian WHERE id = ?", args: [guardian.id] },
        { sql: "INSERT INTO audit_event (id, action, created_at) VALUES (?, 'account_deleted', ?)", args: [crypto.randomUUID(), nowIso] },
      ]);
      return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", config, 0) });
    }

    return fail("Not found.", 404);
  } catch {
    return fail("Something went wrong. Please try again.", 500);
  }
}

/** Removes expired or spent security records and unconfirmed emails. Safe to run repeatedly. */
export async function purgeExpired(db: Db, now = new Date()): Promise<void> {
  const nowIso = now.toISOString();
  const dayAgo = new Date(now.getTime() - 86_400_000).toISOString();
  await db.batch([
    { sql: "DELETE FROM auth_challenge WHERE expires_at < ? OR used_at < ?", args: [nowIso, dayAgo] },
    { sql: "DELETE FROM session WHERE expires_at < ? OR revoked_at < ?", args: [nowIso, dayAgo] },
    { sql: "DELETE FROM rate_event WHERE created_at < ?", args: [dayAgo] },
    // An email typed in but never confirmed is not kept.
    {
      sql: "DELETE FROM guardian WHERE created_at < ? AND id NOT IN (SELECT guardian_id FROM consent_grant) AND id NOT IN (SELECT guardian_id FROM auth_challenge)",
      args: [dayAgo],
    },
  ]);
}
