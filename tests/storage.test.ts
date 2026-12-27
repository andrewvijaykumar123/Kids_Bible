import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newEntry } from "@/lib/journal";
import { clearProfile, makeProfile, mergeRestored, profileForSync, readProfile, writeProfile } from "@/lib/profile-storage";
import { getReaderData, setNote, STORAGE_KEY } from "@/lib/reader-store";

let store: Map<string, string>;
let full = false;

beforeEach(() => {
  store = new Map();
  full = false;
  const target = new EventTarget();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (full) throw new DOMException("full", "QuotaExceededError");
        store.set(key, value);
      },
      removeItem: (key: string) => store.delete(key),
    },
    dispatchEvent: target.dispatchEvent.bind(target),
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
  });
});

afterEach(() => vi.unstubAllGlobals());

describe("saving on this device", () => {
  it("keeps working for the visit when storage is full, then saves again", () => {
    writeProfile(makeProfile("6-8", "Ada"));
    full = true;
    expect(() => writeProfile(makeProfile("6-8", "Ben"))).not.toThrow();
    expect(readProfile()?.nickname).toBe("Ben");
    full = false;
    writeProfile(makeProfile("6-8", "Cy"));
    expect(readProfile()?.nickname).toBe("Cy");
    expect([...store.values()].join()).toContain("Cy");
  });

  it("erases Bible notes, consent and every reader on reset", () => {
    writeProfile(makeProfile("6-8", "Ada"));
    setNote("john:3:16", "my note");
    store.set("kids-bible:analytics-consent", "granted");
    store.set("kids-bible:family:v1", "{}");
    expect(store.has(STORAGE_KEY)).toBe(true);
    clearProfile();
    expect(store.size).toBe(0);
    expect(readProfile()).toBeNull();
    expect(getReaderData().notes).toEqual({});
  });
});

describe("grownup account sync", () => {
  const note = newEntry("prayer", "Please help my friend")!;

  it("never includes journal notes or screen time", () => {
    const profile = { ...makeProfile("9-12", "Ada"), journal: [note], usage: { "2026-01-01": 5 } };
    expect(JSON.stringify(profileForSync(profile))).not.toContain("help my friend");
    expect(profileForSync(profile).usage).toEqual({});
    expect(profile.journal).toHaveLength(1);
  });

  it("keeps notes on this device when progress is restored", () => {
    const local = { ...makeProfile("9-12", "Ada"), journal: [note] };
    const restored = { ...makeProfile("9-12", "Ada"), completedStories: ["the-good-shepherd"] };
    const merged = mergeRestored(restored, local);
    expect(merged.journal).toEqual([note]);
    expect(merged.completedStories).toEqual(["the-good-shepherd"]);
    expect(mergeRestored(restored, null)).toBe(restored);
  });
});
