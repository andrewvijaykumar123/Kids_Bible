import { describe, expect, it } from "vitest";
import { EASE_OUT, MOTION, pageTurnOffset, storyTransitionName } from "../src/lib/motion";

describe("motion design tokens", () => {
  it("keeps scene motion slower than micro-interactions", () => {
    expect(MOTION.fast).toBeLessThan(MOTION.standard);
    expect(MOTION.standard).toBeLessThan(MOTION.scene);
    expect(MOTION.scene).toBeLessThan(MOTION.celebration);
  });

  it("uses a finite expressive easing curve", () => {
    expect(EASE_OUT).toHaveLength(4);
    expect(EASE_OUT.every((value) => Number.isFinite(value))).toBe(true);
  });

  it("creates safe, stable view-transition names", () => {
    expect(storyTransitionName("jesus-calms-storm")).toBe("story-jesus-calms-storm");
    expect(storyTransitionName("A story / with spaces")).toBe("story-A-story---with-spaces");
  });

  it("moves forward and backward in opposite directions", () => {
    expect(pageTurnOffset(1)).toBeGreaterThan(0);
    expect(pageTurnOffset(-1)).toBeLessThan(0);
  });
});
