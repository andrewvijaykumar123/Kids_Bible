import { AGE_IDS } from "../ages";
import { creation } from "./creation";
import { davidAndGoliath } from "./david-and-goliath";
import { feedingFiveThousand } from "./feeding-five-thousand";
import { goodNeighbour } from "./good-neighbour";
import { goodShepherd } from "./good-shepherd";
import { jesusWelcomesChildren } from "./jesus-welcomes-children";
import { storm } from "./jesus-calms-storm";
import { ruthAndNaomi } from "./ruth-and-naomi";
import { zacchaeus } from "./zacchaeus";
import { easter } from "./the-first-easter";
import { lostSon } from "./the-lost-son";
import type { AgeId, Story, StoryQuiz } from "../types";

export const STORIES: readonly Story[] = [
  goodShepherd,
  davidAndGoliath,
  storm,
  goodNeighbour,
  easter,
  creation,
  jesusWelcomesChildren,
  zacchaeus,
  feedingFiveThousand,
  lostSon,
  ruthAndNaomi,
];

export function getStory(slug: string): Story | undefined {
  return STORIES.find((story) => story.slug === slug);
}

/** Reading time for the selected age path, falling back to the story default. */
export function getStoryMinutes(story: Story, ageId: AgeId): number {
  return story.variants[ageId].minutes ?? story.minutes;
}

/** Quiz written for the selected age path, falling back to the story quiz. */
export function getStoryQuiz(story: Story, ageId: AgeId): StoryQuiz {
  return story.variants[ageId].quiz ?? story.quiz;
}

export interface StoryListItem {
  slug: string;
  title: string;
  subtitle: string;
  theme: string;
  scripture: string;
  minutes: Record<AgeId, number>;
  art: Story["art"];
  variantTitles: Record<AgeId, string>;
}

/**
 * The story library only needs cover data and per-age titles. Keeping this
 * projection separate stops the full story text (every page, reflection, and
 * prayer) from being shipped in the `/stories` client bundle.
 */
export const STORY_LIST: readonly StoryListItem[] = STORIES.map((story) => ({
  slug: story.slug,
  title: story.title,
  subtitle: story.subtitle,
  theme: story.theme,
  scripture: story.scripture,
  minutes: Object.fromEntries(
    AGE_IDS.map((ageId) => [ageId, getStoryMinutes(story, ageId)]),
  ) as Record<AgeId, number>,
  art: story.art,
  variantTitles: Object.fromEntries(
    AGE_IDS.map((ageId) => [ageId, story.variants[ageId].title]),
  ) as Record<AgeId, string>,
}));
