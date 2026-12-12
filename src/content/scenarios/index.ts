import { anger } from "./anger";
import { bullying } from "./bullying";
import { doubt } from "./doubt";
import { fear } from "./fear";
import { forgiveness } from "./forgiveness";
import { friendship } from "./friendship";
import { honesty } from "./honesty";
import { loneliness } from "./loneliness";
import { purpose } from "./purpose";
import { sadness } from "./sadness";
import type { Scenario } from "../types";

export const SCENARIOS: readonly Scenario[] = [
  fear,
  sadness,
  friendship,
  bullying,
  loneliness,
  anger,
  honesty,
  forgiveness,
  purpose,
  doubt,
];

export function getScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((scenario) => scenario.id === id);
}

export function findScenarioByText(input: string): Scenario | undefined {
  const normalized = input.toLowerCase();
  return SCENARIOS.find((scenario) =>
    scenario.keywords.some((keyword) => normalized.includes(keyword)),
  );
}
