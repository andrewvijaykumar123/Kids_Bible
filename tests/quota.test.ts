import { afterEach, describe, expect, it, vi } from "vitest";
import { QuotaDO } from "../cloudflare/ai-worker/src/quota";

afterEach(() => vi.useRealTimers());

describe("AI daily allowance", () => {
  it("starts every reader afresh each day", async () => {
    const stored = new Map<string, unknown>();
    const state = { storage: { get: async (key: string) => structuredClone(stored.get(key)), put: async (key: string, value: unknown) => void stored.set(key, structuredClone(value)) } };
    const quota = new QuotaDO(state as never, { AI_PER_CLIENT_DAILY: "2" });
    const ask = async () =>
      ((await (await quota.fetch(new Request("https://quota/reserve", { method: "POST", body: JSON.stringify({ clientKey: "abc", estimatedNeurons: 5, feature: "story_help" }) }))).json()) as { allowed: boolean }).allowed;
    vi.useFakeTimers();
    for (const day of ["2026-01-01", "2026-01-02", "2026-01-03"]) {
      vi.setSystemTime(new Date(`${day}T10:00:00Z`));
      expect([await ask(), await ask(), await ask()], day).toEqual([true, true, false]);
    }
  });
});
