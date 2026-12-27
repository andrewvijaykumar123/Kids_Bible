import { describe, expect, it } from "vitest";
import { AGE_IDS } from "@/content/ages";
import { detectSafetyConcern, getSafetyMessage } from "@/lib/safety";
import { detectSafetyConcern as detectInWorker } from "../cloudflare/ai-worker/src/core";

describe("safety routing", () => {
  it("recognises self-harm language", () => {
    expect(detectSafetyConcern("Sometimes I want to hurt myself")).toBe("self-harm");
    expect(detectSafetyConcern("I have been feeling suicidal")).toBe("self-harm");
  });

  it("recognises abuse and immediate danger", () => {
    expect(detectSafetyConcern("Someone at home hits me")).toBe("abuse");
    expect(detectSafetyConcern("He has a knife and says he is coming")).toBe("immediate-danger");
  });

  it("recognises the ways children really say it, in the app and in the AI worker", () => {
    const cases: [string, string][] = [
      ["i dont want to live anymore", "self-harm"],
      ["I wish I was dead", "self-harm"],
      ["I keep cutting myself", "self-harm"],
      ["my dad beats me", "abuse"],
      ["my uncle touched me", "abuse"],
      ["she is hurting me", "abuse"],
      ["I'm scared to go home", "abuse"],
    ];
    for (const [text, kind] of cases) {
      expect(detectSafetyConcern(text), text).toBe(kind);
      expect(detectInWorker(text), text).toBe(kind);
    }
  });

  it("does not treat ordinary worry as a crisis", () => {
    expect(detectSafetyConcern("I am nervous about my test tomorrow")).toBeNull();
    expect(detectSafetyConcern("My friend was unkind today")).toBeNull();
  });

  it("always directs a child toward a real person", () => {
    for (const age of AGE_IDS) {
      const message = getSafetyMessage(age);
      expect(message.toLowerCase()).toMatch(/grownup|trusted adult/);
      expect(message.toLowerCase()).toMatch(/emergency|safe/);
    }
  });
});
