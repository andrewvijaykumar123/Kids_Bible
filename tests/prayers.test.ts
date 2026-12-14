import { describe, expect, it } from "vitest";
import { TRADITION_IDS } from "@/content/bible/translations";
import { TRADITION_PRAYERS, prayerFor } from "@/content/prayers";

describe("tradition prayers", () => {
  it("gives every tradition three prayers, each marked for review", () => {
    for (const id of TRADITION_IDS) {
      expect(TRADITION_PRAYERS[id]).toHaveLength(3);
      for (const prayer of TRADITION_PRAYERS[id]) {
        expect(prayer.text.length).toBeGreaterThan(20);
        expect(["draft", "approved"]).toContain(prayer.review);
      }
    }
  });

  it("rotates daily and is stable within a day", () => {
    const days = [100, 101, 102].map((day) => prayerFor("catholic", day).title);
    expect(new Set(days).size).toBe(3);
    expect(prayerFor("orthodox", 500)).toBe(prayerFor("orthodox", 500));
    expect(prayerFor("anglican", -1)).toBeDefined();
  });
});
