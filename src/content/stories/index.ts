import { creation } from "./creation";
import { davidAndGoliath } from "./david-and-goliath";
import { goodNeighbour } from "./good-neighbour";
import { goodShepherd } from "./good-shepherd";
import { storm } from "./jesus-calms-storm";
import { easter } from "./the-first-easter";
import { buildGeneratedStory } from "./generated";
import { ALL_STORY_SEEDS, EXTRA_STORY_SEEDS } from "./seed-data";
import { MERGED_STORY_SLUGS } from "./merged";
import type { Story } from "../types";

const HANDWRITTEN_STORIES: readonly Story[] = [
  creation,
  goodShepherd,
  davidAndGoliath,
  storm,
  goodNeighbour,
  easter,
];

const HANDWRITTEN_BY_SLUG = new Map(
  HANDWRITTEN_STORIES.map((story) => [story.slug, story]),
);

const LIBRARY_SEEDS = [...ALL_STORY_SEEDS, ...EXTRA_STORY_SEEDS];

const GENERATED_BY_SLUG = new Map(
  LIBRARY_SEEDS.map((seed) => {
    const handwritten = HANDWRITTEN_BY_SLUG.get(seed.slug);
    return [
      seed.slug,
      handwritten ?? buildGeneratedStory(seed, LIBRARY_SEEDS),
    ] as const;
  }),
);

export const STORIES: readonly Story[] = ALL_STORY_SEEDS.map(
  (seed) => GENERATED_BY_SLUG.get(seed.slug)!,
);

export function getStory(slug: string): Story | undefined {
  return GENERATED_BY_SLUG.get(MERGED_STORY_SLUGS[slug] ?? slug);
}
