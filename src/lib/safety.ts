import type { AgeId } from "@/content/types";

export type SafetyKind = "self-harm" | "abuse" | "immediate-danger";

const PATTERNS: Array<{ kind: SafetyKind; pattern: RegExp }> = [
  {
    kind: "self-harm",
    pattern:
      /\b(kill myself|suicide|suicidal|want to die|end my life|hurt myself|self[-\s]?harm|cut myself)\b/i,
  },
  {
    kind: "abuse",
    pattern:
      /\b(hits me|hitting me|abusing me|abused me|touches me|touched me inappropriately|afraid to go home|hurts me at home)\b/i,
  },
  {
    kind: "immediate-danger",
    pattern:
      /\b(threatening to kill|going to kill|has a gun|has a knife|immediate danger|not safe right now)\b/i,
  },
];

export function detectSafetyConcern(input: string): SafetyKind | null {
  const match = PATTERNS.find(({ pattern }) => pattern.test(input));
  return match?.kind ?? null;
}

export function getSafetyMessage(ageId: AgeId): string {
  if (ageId === "3-5" || ageId === "6-8") {
    return "This sounds important and too big to carry alone. Please go to a safe grown-up right now and show them this. If you are in danger, ask them to call your local emergency number.";
  }

  return "What you have shared sounds serious, and you deserve immediate support from a real person. Tell a trusted adult nearby right now. If you might hurt yourself or someone else, or you are in immediate danger, contact your local emergency services or a crisis service in your country. This app cannot provide emergency help or keep you safe on its own.";
}

export const TRUSTED_ADULT_NOTICE =
  "The companion offers structured biblical encouragement, not therapy, emergency support, or a replacement for trusted adults and professionals.";
