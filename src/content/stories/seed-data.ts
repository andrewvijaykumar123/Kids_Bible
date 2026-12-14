import type { CalendarSeed, StorySeed } from "./seed-types";
import { actsLettersSeeds } from "./seeds/acts-letters";
import { leapDaySeed } from "./seeds/bonus";
import { genesisExodusSeeds } from "./seeds/genesis-exodus";
import { gospelSeeds } from "./seeds/gospels";
import { historyPoetrySeeds } from "./seeds/history-poetry";
import { prophetSeeds } from "./seeds/prophets";

const coreSeeds: readonly StorySeed[] = [
  ...genesisExodusSeeds,
  ...historyPoetrySeeds,
  ...prophetSeeds,
  ...gospelSeeds,
  ...actsLettersSeeds,
];

export const STORY_SEEDS: readonly CalendarSeed[] = coreSeeds.map((seed, index) => ({
  ...seed,
  day: index + 1,
}));

export const LEAP_DAY_STORY_SEED: CalendarSeed = {
  ...leapDaySeed,
  day: 366,
};

export const ALL_STORY_SEEDS: readonly CalendarSeed[] = [
  ...STORY_SEEDS,
  LEAP_DAY_STORY_SEED,
];
