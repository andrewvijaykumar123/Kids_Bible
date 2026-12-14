import { describe, expect, it } from "vitest";
import { makeProfile, parseProfile } from "@/lib/profile-storage";

describe("local profile validation", () => {
  it("defaults older profiles and invalid values to protestant, and keeps a valid tradition", () => {
    const legacy = { ...makeProfile("9-12", "Ada") } as Record<string, unknown>;
    delete legacy.tradition;
    expect(parseProfile(legacy)?.tradition).toBe("protestant");
    expect(parseProfile({ ...legacy, tradition: "martian" })?.tradition).toBe("protestant");
    expect(parseProfile({ ...legacy, tradition: "catholic" })?.tradition).toBe("catholic");
    expect(makeProfile("6-8", "", "orthodox").tradition).toBe("orthodox");
  });

  it("creates a minimal privacy-preserving profile", () => {
    const profile = makeProfile("13-15", "  Sam  ");
    expect(profile.ageId).toBe("13-15");
    expect(profile.nickname).toBe("Sam");
    expect(profile.moments).toBe(0);
    expect(profile.completedStories).toEqual([]);
  });

  it("round-trips a valid profile", () => {
    const profile = makeProfile("6-8", "Ada");
    profile.completedStories.push("the-good-shepherd");
    profile.moments = 2;
    expect(parseProfile(JSON.parse(JSON.stringify(profile)))).toEqual(profile);
  });

  it("rejects malformed or unsupported profiles", () => {
    expect(parseProfile(null)).toBeNull();
    expect(parseProfile({ version: 2, ageId: "9-12" })).toBeNull();
    expect(parseProfile({ version: 1, ageId: "25-30" })).toBeNull();
  });

  it("keeps Bible reading state local and validates it", () => {
    const profile = makeProfile("9-12", "Ada");
    expect(profile.lastBibleReading).toBeNull();
    expect(profile.bibleBookmarks).toEqual([]);

    profile.lastBibleReading = {
      bookSlug: "genesis",
      chapter: 2,
      at: "2026-12-12T00:00:00.000Z",
    };
    profile.bibleBookmarks = ["genesis:2", "revelation:22"];
    expect(parseProfile(JSON.parse(JSON.stringify(profile)))).toEqual(profile);

    const invalid = parseProfile({
      ...profile,
      lastBibleReading: { bookSlug: "not-a-book", chapter: 1, at: "now" },
      bibleBookmarks: ["genesis:999", "bad", "revelation:22", 42],
    });
    expect(invalid?.lastBibleReading).toBeNull();
    expect(invalid?.bibleBookmarks).toEqual(["revelation:22"]);
  });

  it("keeps a full year of story progress without truncating at 100", () => {
    const profile = makeProfile("13-15", "Ada");
    profile.completedStories = Array.from({ length: 365 }, (_, index) => `story-${index + 1}`);
    profile.savedStories = profile.completedStories.slice(0, 200);
    const parsed = parseProfile(JSON.parse(JSON.stringify(profile)));
    expect(parsed?.completedStories).toHaveLength(365);
    expect(parsed?.savedStories).toHaveLength(200);
    expect(parsed?.completedStories.at(-1)).toBe("story-365");
  });

  it("stores a safe reading position and motion preference", () => {
    const profile = makeProfile("6-8", "Ada");
    profile.lastStory = {
      slug: "the-good-shepherd",
      page: 2,
      at: "2026-12-12T00:00:00.000Z",
    };
    profile.motion = "reduced";
    expect(parseProfile(JSON.parse(JSON.stringify(profile)))).toEqual(profile);

    const invalid = parseProfile({
      ...profile,
      motion: "chaotic",
      lastStory: { slug: "../not-safe", page: 9999, at: "now" },
    });
    expect(invalid?.motion).toBe("system");
    expect(invalid?.lastStory).toBeNull();
  });

  it("clamps untrusted persisted values", () => {
    const profile = parseProfile({
      version: 1,
      ageId: "9-12",
      nickname: "x".repeat(100),
      moments: Number.POSITIVE_INFINITY,
      completedStories: [1, "story", null],
      typeScale: "enormous",
      onboardedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(profile?.nickname).toHaveLength(24);
    expect(profile?.moments).toBe(0);
    expect(profile?.completedStories).toEqual(["story"]);
    expect(profile?.typeScale).toBe("comfortable");
    expect(profile?.motion).toBe("system");
    expect(profile?.lastStory).toBeNull();
  });
});
