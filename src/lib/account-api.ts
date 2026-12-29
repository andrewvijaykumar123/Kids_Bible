export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

const RETRYABLE = new Set([0, 429, 502, 503, 504]);
// A PUT carries the version it replaces, so repeating one that did arrive would look like a conflict.
const IDEMPOTENT = new Set(["GET", "DELETE"]);
const TIMEOUT_MS = 12_000;
const MAX_RETRIES = 2;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function attempt<T>(method: string, path: string, body?: unknown): Promise<ApiResult<T> & { retryAfter?: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`/api/v2/${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const json = (await response.json().catch(() => ({}))) as T & { error?: string };
    if (response.ok) return { ok: true, data: json };
    const header = Number(response.headers.get("retry-after"));
    return {
      ok: false,
      status: response.status,
      error: json.error ?? "Something went wrong. Please try again.",
      retryAfter: Number.isFinite(header) && header > 0 ? header : undefined,
    };
  } catch {
    return { ok: false, status: 0, error: "We could not reach Kids Bible. Check your connection." };
  } finally {
    clearTimeout(timer);
  }
}

/** Retries idempotent calls on network faults and 429/5xx with jittered backoff. */
async function call<T>(method: string, path: string, body?: unknown): Promise<ApiResult<T>> {
  for (let tries = 0; ; tries += 1) {
    const result = await attempt<T>(method, path, body);
    // The first DELETE worked and only its reply was lost.
    if (method === "DELETE" && tries > 0 && !result.ok && result.status === 401) return { ok: true, data: { ok: true } as T };
    if (result.ok || tries >= MAX_RETRIES || !IDEMPOTENT.has(method) || !RETRYABLE.has(result.status)) {
      if (result.ok) return result;
      return { ok: false, status: result.status, error: result.error };
    }
    const base = result.retryAfter ? Math.min(result.retryAfter, 5) * 1000 : 300 * 2 ** tries;
    await wait(base + Math.random() * 200);
  }
}

export interface SessionInfo {
  authenticated: boolean;
  guardian?: { email: string };
}

export interface SyncSnapshot {
  version: number;
  data: unknown;
}

export const accountApi = {
  session: () => call<SessionInfo>("GET", "session"),
  requestLink: (email: string) => call<{ message: string }>("POST", "auth/request", { email, consent: true }),
  logout: () => call<{ ok: true }>("POST", "auth/logout", {}),
  pull: () => call<SyncSnapshot>("GET", "sync"),
  push: (expectedVersion: number, data: unknown) =>
    call<{ version: number }>("PUT", "sync", { expectedVersion, data }),
  exportData: () => call<Record<string, unknown>>("GET", "account/export"),
  deleteAccount: () => call<{ ok: true }>("DELETE", "account"),
};
