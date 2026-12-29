import { afterEach, describe, expect, it, vi } from "vitest";
import { accountApi } from "@/lib/account-api";

const reply = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

afterEach(() => vi.unstubAllGlobals());

describe("account API client", () => {
  it("returns data on success and sends JSON for writes", async () => {
    const fetchMock = reply(200, { version: 3 });
    vi.stubGlobal("fetch", fetchMock);

    const result = await accountApi.push(2, { ageId: "9-12" });
    expect(result).toEqual({ ok: true, data: { version: 3 } });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v2/sync");
    expect(init.method).toBe("PUT");
    expect(JSON.parse(String(init.body))).toEqual({ expectedVersion: 2, data: { ageId: "9-12" } });
  });

  it("surfaces the server's error message and status", async () => {
    vi.stubGlobal("fetch", reply(409, { error: "Another device saved first." }));
    expect(await accountApi.push(0, {})).toEqual({ ok: false, status: 409, error: "Another device saved first." });
  });

  it("never repeats a save, and treats a repeated delete as done", async () => {
    const lost = vi.fn().mockRejectedValue(new TypeError("reply lost"));
    vi.stubGlobal("fetch", lost);
    expect((await accountApi.push(1, {})).ok).toBe(false);
    expect(lost).toHaveBeenCalledTimes(1);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new TypeError("reply lost")).mockResolvedValueOnce(new Response("{}", { status: 401 })));
    expect((await accountApi.deleteAccount()).ok).toBe(true);
  });

  it("degrades to a friendly message when the network fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    const result = await accountApi.session();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.status).toBe(0);
  });

  it("retries a read after a transient failure but never repeats a sign-in request", async () => {
    const flaky = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ authenticated: false }), { status: 200 }));
    vi.stubGlobal("fetch", flaky);
    expect(await accountApi.session()).toEqual({ ok: true, data: { authenticated: false } });
    expect(flaky).toHaveBeenCalledTimes(2);

    const down = vi.fn().mockResolvedValue(new Response("{}", { status: 503 }));
    vi.stubGlobal("fetch", down);
    await accountApi.requestLink("parent@example.com");
    expect(down).toHaveBeenCalledTimes(1);
  });

  it("always sends consent with a sign-in request", async () => {
    const fetchMock = reply(202, { message: "ok" });
    vi.stubGlobal("fetch", fetchMock);
    await accountApi.requestLink("parent@example.com");
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(init.body))).toEqual({ email: "parent@example.com", consent: true });
  });
});
