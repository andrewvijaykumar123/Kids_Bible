import { describe, expect, it } from "vitest";
import { AGE_IDS } from "@/content/ages";
import { detectSafetyConcern, getSafetyMessage } from "@/lib/safety";

describe("safety routing", () => {
  it("recognises self-harm language", () => {
    expect(detectSafetyConcern("Sometimes I want to hurt myself")).toBe("self-harm");
    expect(detectSafetyConcern("I have been feeling suicidal")).toBe("self-harm");
  });

  it("recognises abuse and immediate danger", () => {
    expect(detectSafetyConcern("Someone at home hits me")).toBe("abuse");
    expect(detectSafetyConcern("He has a knife and says he is coming")).toBe("immediate-danger");
  });

  it("does not treat ordinary worry as a crisis", () => {
    expect(detectSafetyConcern("I am nervous about my test tomorrow")).toBeNull();
    expect(detectSafetyConcern("My friend was unkind today")).toBeNull();
  });

  it("always directs a child toward a real person", () => {
    for (const age of AGE_IDS) {
      const message = getSafetyMessage(age);
      expect(message.toLowerCase()).toMatch(/grown-up|trusted adult/);
      expect(message.toLowerCase()).toMatch(/emergency|safe/);
    }
  });
});
