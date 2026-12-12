import { getAgeBand } from "@/content/ages";
import { getScenario } from "@/content/scenarios";
import type { AgeId, Scenario, ScenarioVariant } from "@/content/types";

export interface CompanionReply {
  topic: {
    id: string;
    title: string;
    summary: string;
    color: string;
    needsAdult: boolean;
  };
  scripture: Scenario["scripture"];
  variant: ScenarioVariant;
  ageLabel: string;
}

export function buildCompanionReply(topicId: string, ageId: AgeId): CompanionReply | null {
  const scenario = getScenario(topicId);
  if (!scenario) return null;

  return {
    topic: {
      id: scenario.id,
      title: scenario.title,
      summary: scenario.summary,
      color: scenario.color,
      needsAdult: scenario.needsAdult,
    },
    scripture: scenario.scripture,
    variant: scenario.variants[ageId],
    ageLabel: getAgeBand(ageId).years,
  };
}
