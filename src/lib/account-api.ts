export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

async function call<T>(method: string, path: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`/api/v2/${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = (await response.json().catch(() => ({}))) as T & { error?: string };
    if (response.ok) return { ok: true, data: json };
    return { ok: false, status: response.status, error: json.error ?? "Something went wrong. Please try again." };
  } catch {
    return { ok: false, status: 0, error: "We could not reach Kids Bible. Check your connection." };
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
  deleteAccount: () => call<{ ok: true }>("DELETE", "account"),
};
