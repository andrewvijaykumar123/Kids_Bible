import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getScheduledStory, LIBRARY_CATALOG } from "@/content/stories/catalog";
import { addNewReader, loadFamily, switchToReader } from "@/lib/family";
import { makeProfile, parseProfile, PROFILE_KEY, readProfile, STORY_LIMIT, writeProfile } from "@/lib/profile-storage";
import { getReaderData, replaceReaderData, emptyReaderData, setNote } from "@/lib/reader-store";

let full = false;
const data = new Map<string, string>();

beforeEach(() => {
  full = false;
  data.clear();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (full) throw new DOMException("full", "QuotaExceededError");
        data.set(key, value);
      },
      removeItem: (key: string) => data.delete(key),
    },
    dispatchEvent: () => true,
  });
  replaceReaderData(emptyReaderData());
});
afterEach(() => vi.unstubAllGlobals());

describe("several readers on one device", () => {
  it("keeps each child's Bible notes to themselves", () => {
    writeProfile(makeProfile("9-12", "Anna"));
    setNote("john:3:16", "Anna's note");
    expect(addNewReader(makeProfile("6-8", "Ben"))).toBe(true);
    expect(getReaderData().notes).toEqual({});
    const parked = loadFamily().others[0];
    expect(switchToReader(parked.id)).toBe(true);
    expect(getReaderData().notes["john:3:16"].text).toBe("Anna's note");
  });

  it("changes nothing when the device has no room to park the current reader", () => {
    writeProfile(makeProfile("9-12", "Anna"));
    addNewReader(makeProfile("6-8", "Ben"));
    const before = data.get(PROFILE_KEY);
    full = true;
    expect(switchToReader(loadFamily().others[0].id)).toBe(false);
    expect(data.get(PROFILE_KEY)).toBe(before);
    expect(readProfile()?.nickname).toBe("Ben");
  });
});

describe("saved progress", () => {
  it("accepts chapters that only the Greek and Latin Bibles have", () => {
    for (const [bookSlug, chapter] of [["daniel", 14], ["esther", 16], ["psalms", 151], ["joel", 4]] as const) {
      const saved = { ...makeProfile("13-15"), lastBibleReading: { bookSlug, chapter, at: "2026-01-01" }, bibleBookmarks: [`${bookSlug}:${chapter}`] };
      const read = parseProfile(saved);
      expect(read?.lastBibleReading?.chapter, bookSlug).toBe(chapter);
      expect(read?.bibleBookmarks, bookSlug).toHaveLength(1);
    }
    expect(parseProfile({ ...makeProfile("13-15"), bibleBookmarks: ["jude:9"] })?.bibleBookmarks).toEqual([]);
  });

  it("has room for the whole story library", () => {
    expect(STORY_LIMIT).toBeGreaterThan(LIBRARY_CATALOG.length);
  });

  it("schedules every core story once in a leap year", () => {
    const seen = new Set<number>();
    for (let day = 1; day <= 366; day += 1) seen.add(getScheduledStory(new Date(2028, 0, day)).day);
    expect(seen.size).toBe(366);
  });
});
