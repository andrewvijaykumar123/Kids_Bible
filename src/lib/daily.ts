import { getAgeBand } from "@/content/ages";
import { SCRIPTURES } from "@/content/scriptures";
import { SCENARIOS } from "@/content/scenarios";
import { STORIES, getStory, getStoryMinutes } from "@/content/stories";
import type { AgeId, Scripture, Story, StoryVariant } from "@/content/types";
import { dayKey, stableIndex } from "@/lib/utils";

export interface DailyPlan {
  date: string;
  story: {
    slug: string;
    title: string;
    subtitle: string;
    scripture: string;
    theme: string;
    minutes: number;
    art: Story["art"];
    accent: string;
  };
  variant: StoryVariant;
  scripture: Scripture;
  scenario: { id: string; title: string; summary: string };
}

export function buildDailyPlan(
  ageId: AgeId,
  completedStories: readonly string[] = [],
  date = new Date(),
): DailyPlan {
  const available = STORIES.filter((story) => !completedStories.includes(story.slug));
  const pool = available.length > 0 ? available : STORIES;
  const seed = `${dayKey(date)}:${ageId}`;
  const story = pool[stableIndex(seed, pool.length)] ?? getStory("the-good-shepherd")!;
  const scripture = SCRIPTURES[stableIndex(`${seed}:scripture`, SCRIPTURES.length)] ?? SCRIPTURES[0];
  const scenario = SCENARIOS[stableIndex(`${seed}:life`, SCENARIOS.length)] ?? SCENARIOS[0];

  return {
    date: dayKey(date),
    story: {
      slug: story.slug,
      title: story.title,
      subtitle: story.subtitle,
      scripture: story.scripture,
      theme: story.theme,
      minutes: getStoryMinutes(story, ageId),
      art: story.art,
      accent: story.accent,
    },
    variant: story.variants[ageId],
    scripture,
    scenario: { id: scenario.id, title: scenario.title, summary: scenario.summary },
  };
}

export function getReadingTier(ageId: AgeId) {
  return getAgeBand(ageId).readingTier;
}
