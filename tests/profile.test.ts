import { describe, expect, it } from "vitest";
import { makeProfile, parseProfile } from "@/lib/profile-storage";

describe("local profile validation", () => {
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
  });
});
