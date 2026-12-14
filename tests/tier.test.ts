import { describe, expect, it } from "vitest";
import { computeTier } from "../src/lib/tier";

const base = { preference: "system", systemReduced: false, saveData: false, memoryGb: 8, cores: 8, tv: false } as const;

describe("computeTier", () => {
  it("gives capable devices the full tier", () => {
    expect(computeTier(base)).toBe("full");
  });
  it("respects reduced and off preferences", () => {
    expect(computeTier({ ...base, preference: "reduced" })).toBe("minimal");
    expect(computeTier({ ...base, preference: "off" })).toBe("minimal");
    expect(computeTier({ ...base, systemReduced: true })).toBe("minimal");
  });
  it("downgrades weak, data-saving and TV devices to lite", () => {
    expect(computeTier({ ...base, memoryGb: 2 })).toBe("lite");
    expect(computeTier({ ...base, cores: 2 })).toBe("lite");
    expect(computeTier({ ...base, saveData: true })).toBe("lite");
    expect(computeTier({ ...base, tv: true })).toBe("lite");
  });
  it("lets an explicit Full choice override device hints except on TV", () => {
    expect(computeTier({ ...base, preference: "full", memoryGb: 1 })).toBe("full");
    expect(computeTier({ ...base, preference: "full", tv: true })).toBe("lite");
  });
});
