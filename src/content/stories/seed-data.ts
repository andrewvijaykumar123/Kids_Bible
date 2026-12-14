import type { CalendarSeed, StorySeed } from "./seed-types";
import { MERGED_DAY_REPLACEMENTS } from "./merged";
import { actsLettersSeeds } from "./seeds/acts-letters";
import { leapDaySeed } from "./seeds/bonus";
import { deuterocanonicalSeeds } from "./seeds/deutero";
import { genesisExodusSeeds } from "./seeds/genesis-exodus";
import { gospelSeeds } from "./seeds/gospels";
import { historyPoetrySeeds } from "./seeds/history-poetry";
import { moreNewTestamentSeeds } from "./seeds/more-nt";
import { moreOldTestamentSeeds } from "./seeds/more-ot";
import { prophetSeeds } from "./seeds/prophets";

const libraryExtras: readonly StorySeed[] = [
  ...moreOldTestamentSeeds,
  ...moreNewTestamentSeeds,
  ...deuterocanonicalSeeds,
];

const extraBySlug = new Map(libraryExtras.map((seed) => [seed.slug, seed]));

const coreSeeds: readonly StorySeed[] = [
  ...genesisExodusSeeds,
  ...historyPoetrySeeds,
  ...prophetSeeds,
  ...gospelSeeds,
  ...actsLettersSeeds,
].map((seed) => {
  const replacement = MERGED_DAY_REPLACEMENTS[seed.slug];
  return replacement ? (extraBySlug.get(replacement) ?? seed) : seed;
});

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

const onPlan = new Set(Object.values(MERGED_DAY_REPLACEMENTS));

/** Stories in the library but not on the 365-day plan. */
export const EXTRA_STORY_SEEDS: readonly StorySeed[] = libraryExtras.filter(
  (seed) => !onPlan.has(seed.slug),
);
