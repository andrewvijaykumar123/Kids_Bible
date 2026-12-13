import { getAgeBand } from "@/content/ages";
import { SCRIPTURES } from "@/content/scriptures";
import { SCENARIOS } from "@/content/scenarios";
import { getScheduledStory } from "@/content/stories/catalog";
import { getStory } from "@/content/stories";
import type { AgeId, Scripture, Story, StoryVariant } from "@/content/types";
import { dayKey, stableIndex } from "@/lib/utils";

export interface DailyPlan {
  date: string;
  day: number;
  totalDays: number;
  leapDay: boolean;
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

const THEME_SCRIPTURES: Record<string, string> = {
  Belonging: "psalm-23",
  Calling: "proverbs-3",
  Compassion: "micah-6",
  Courage: "psalm-56",
  Covenant: "1-john-4",
  Faithfulness: "isaiah-41",
  Forgiveness: "1-john-4",
  Freedom: "isaiah-41",
  Healing: "psalm-34",
  Hope: "isaiah-41",
  Identity: "psalm-139",
  Justice: "micah-6",
  Love: "1-john-4",
  Mercy: "psalm-34",
  Mission: "micah-6",
  Peace: "john-14",
  Perseverance: "1-peter-5",
  Prayer: "philippians-4",
  Promise: "isaiah-41",
  Renewal: "isaiah-41",
  Repentance: "psalm-34",
  Rest: "matthew-11",
  Resurrection: "john-14",
  Service: "micah-6",
  Trust: "proverbs-3",
  Waiting: "philippians-4",
  Wisdom: "proverbs-3",
  Wonder: "psalm-139",
  Worship: "psalm-139",
  Worry: "1-peter-5",
};

const THEME_SCENARIOS: Record<string, string> = {
  Belonging: "friendship",
  Calling: "purpose",
  Compassion: "friendship",
  Courage: "fear",
  Covenant: "forgiveness",
  Faithfulness: "purpose",
  Forgiveness: "forgiveness",
  Freedom: "fear",
  Generosity: "friendship",
  Healing: "sadness",
  Hope: "sadness",
  Identity: "purpose",
  Justice: "bullying",
  Love: "friendship",
  Mercy: "forgiveness",
  Mission: "purpose",
  Peace: "fear",
  Perseverance: "purpose",
  Prayer: "loneliness",
  Promise: "purpose",
  Renewal: "sadness",
  Repentance: "honesty",
  Rest: "loneliness",
  Resurrection: "sadness",
  Service: "friendship",
  Trust: "fear",
  Waiting: "loneliness",
  Wisdom: "doubt",
  Wonder: "purpose",
  Worship: "purpose",
  Worry: "fear",
};

function scriptureForTheme(theme: string, seed: string): Scripture {
  const id = THEME_SCRIPTURES[theme];
  return (
    SCRIPTURES.find((scripture) => scripture.id === id) ??
    SCRIPTURES[stableIndex(seed, SCRIPTURES.length)] ??
    SCRIPTURES[0]
  );
}

function scenarioForTheme(theme: string, seed: string) {
  const id = THEME_SCENARIOS[theme];
  return (
    SCENARIOS.find((scenario) => scenario.id === id) ??
    SCENARIOS[stableIndex(seed, SCENARIOS.length)] ??
    SCENARIOS[0]
  );
}

/**
 * Build a fixed calendar plan. Completion history cannot change which story
 * is scheduled for a given local date.
 */
export function buildDailyPlan(
  ageId: AgeId,
  _completedStories: readonly string[] = [],
  date = new Date(),
): DailyPlan {
  const scheduled = getScheduledStory(date, ageId);
  void _completedStories;
  const story = getStory(scheduled.entry.slug);
  if (!story) {
    throw new Error(`The calendar story "${scheduled.entry.slug}" is missing.`);
  }
  const seed = `${scheduled.entry.slug}:${scheduled.day}`;
  const scripture = scriptureForTheme(scheduled.entry.theme, `${seed}:scripture`);
  const scenario = scenarioForTheme(scheduled.entry.theme, `${seed}:life`);

  return {
    date: dayKey(date),
    day: scheduled.day,
    totalDays: 365,
    leapDay: scheduled.leapDay,
    story: {
      slug: story.slug,
      title: story.title,
      subtitle: story.subtitle,
      scripture: story.scripture,
      theme: story.theme,
      minutes: story.variants[ageId].minutes ?? story.minutes,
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
