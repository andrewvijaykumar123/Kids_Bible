import { describe, expect, it } from "vitest";
import {
  ANALYTICS_EVENTS,
  buildPayload,
  isAllowedEvent,
  track,
} from "@/lib/analytics";
import { gardenSlots } from "@/lib/gamify";

describe("analytics", () => {
  it("builds only anonymous aggregate payloads", () => {
    const payload = buildPayload("story_completed", "9-12", new Date("2026-03-04T23:59:59Z"));
    expect(payload).toEqual({ v: 1, event: "story_completed", ageBand: "9-12", day: "2026-03-04" });
    expect(Object.keys(payload).sort()).toEqual(["ageBand", "day", "event", "v"]);
  });

  it("allows only listed events", () => {
    for (const event of ANALYTICS_EVENTS) expect(isAllowedEvent(event)).toBe(true);
    expect(isAllowedEvent("story_slug:creation")).toBe(false);
    expect(isAllowedEvent(42)).toBe(false);
  });

  it("sends nothing without a browser, consent, or a configured endpoint", () => {
    expect(track("quiz_completed", "9-12")).toBe(false);
  });
});

describe("growth garden", () => {
  it("grows a tree per ten stories with a sprout or plant on the way", () => {
    expect(gardenSlots(0).every((s) => s === "empty")).toBe(true);
    expect(gardenSlots(3)[0]).toBe("sprout");
    expect(gardenSlots(7)[0]).toBe("plant");
    expect(gardenSlots(23).slice(0, 3)).toEqual(["tree", "tree", "sprout"]);
    expect(gardenSlots(500).every((s) => s === "tree")).toBe(true);
    expect(gardenSlots(5, 4)).toHaveLength(4);
  });
});
