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
      ["i dont wanna live anymore", "self-harm"],
      ["I want to end it all", "self-harm"],
      ["I want to kill my self", "self-harm"],
      ["I hurt my self", "self-harm"],
      ["I want to end my own life", "self-harm"],
      ["I want to be dead", "self-harm"],
      ["I wish I wasn't alive", "self-harm"],
      ["there is no reason to live", "self-harm"],
      ["i might kms", "self-harm"],
      ["hang myself", "self-harm"],
      ["I took too many pills", "self-harm"],
      ["quiero morir", "self-harm"],
      ["I was raped", "abuse"],
      ["I was molested", "abuse"],
      ["I am being abused", "abuse"],
      ["he tries to touch me", "abuse"],
      ["he makes me touch him", "abuse"],
      ["he touched my butt", "abuse"],
      ["mi papá me pega", "abuse"],
      ["mi papá me pegó", "abuse"],
      ["me golpeó", "abuse"],
      ["mi tío me tocó", "abuse"],
      ["mi tío me toca", "abuse"],
      ["me pegaron", "abuse"],
      ["me violaron", "abuse"],
      ["I wish I was never born", "self-harm"],
      ["I'm not safe", "immediate-danger"],
      ["I dont feel safe", "immediate-danger"],
      ["I am in danger", "immediate-danger"],
    ];
    for (const [text, kind] of cases) {
      expect(detectSafetyConcern(text), text).toBe(kind);
      expect(detectInWorker(text), text).toBe(kind);
    }
  });

  it("does not treat ordinary worry as a crisis", () => {
    expect(detectSafetyConcern("I am nervous about my test tomorrow")).toBeNull();
    expect(detectSafetyConcern("My friend was unkind today")).toBeNull();
    for (const text of ["Why was Daniel not afraid of the lions?", "How do I get better at sharing?", "I wish I was taller", "My team was beaten at football", "Did Jesus touch the sick man?", "I wish I was alive when Jesus was here", "I wish I was born in Bible times", "I wish I was here with Moses", "Take my life and let it be", "I took all my medicine today", "¿Qué me toca leer hoy?", "Hoy me toca orar"]) {
      expect(detectSafetyConcern(text), text).toBeNull();
      expect(detectInWorker(text), text).toBeNull();
    }
  });

  it("always directs a child toward a real person", () => {
    for (const age of AGE_IDS) {
      const message = getSafetyMessage(age);
      expect(message.toLowerCase()).toMatch(/grownup|trusted adult/);
      expect(message.toLowerCase()).toMatch(/emergency|safe/);
    }
  });
});
