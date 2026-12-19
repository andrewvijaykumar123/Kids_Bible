import type { PlanProgress } from "@/content/types";
import { dayKey } from "@/lib/gamify";

export interface ReadingPlan {
  id: string;
  title: string;
  blurb: string;
  emoji: string;
  /** One story per day, in order. */
  slugs: readonly string[];
}

export const PLANS: readonly ReadingPlan[] = [
  {
    id: "first-christmas",
    title: "The First Christmas",
    blurb: "Seven days of wonder, from the angel's promise to the long journey of the wise men.",
    emoji: "⭐",
    slugs: [
      "zechariahs-promise",
      "marys-visit-from-gabriel",
      "mary-visits-elizabeth",
      "josephs-dream",
      "the-birth-of-jesus",
      "the-shepherds-hear-good-news",
      "the-magi-follow-the-star",
    ],
  },
  {
    id: "psalms-hard-days",
    title: "Psalms for Hard Days",
    blurb: "Twelve short songs of comfort for when things feel big, scary or sad.",
    emoji: "🕊️",
    slugs: [
      "psalm-23-shepherd",
      "psalm-46-be-still",
      "psalm-121-my-help",
      "psalm-91-under-his-wings",
      "psalm-139-known-by-god",
      "psalm-51",
      "psalm-1-two-paths",
      "psalm-8",
      "psalm-19-heavens-declare",
      "psalm-103-bless-the-lord",
      "this-is-the-day",
      "psalm-150-let-everything-praise",
    ],
  },
  {
    id: "heroes-of-faith",
    title: "Heroes of Faith",
    blurb: "Eighteen brave people who trusted God, from Noah to Jonah.",
    emoji: "🛡️",
    slugs: [
      "noah-builds-the-ark",
      "abraham-and-isaac-climb",
      "jacob-wrestles",
      "joseph-governs-egypt",
      "the-burning-bush",
      "moses-hands-held-up",
      "the-ten-commandments",
      "rahab-and-the-spies",
      "gideons-small-army",
      "ruth-chooses-loyalty",
      "hannah-prays",
      "samuel-hears-god",
      "david-and-goliath",
      "elijah-on-mount-carmel",
      "esther-goes-to-the-king",
      "the-fiery-furnace",
      "the-lions-den",
      "jonahs-second-chance",
    ],
  },
  {
    id: "life-of-jesus",
    title: "The Life of Jesus",
    blurb: "Follow Jesus from Bethlehem to the first Easter, one story a day.",
    emoji: "✝️",
    slugs: [
      "josephs-dream",
      "the-magi-follow-the-star",
      "the-baptism-of-jesus",
      "the-temptation-of-jesus",
      "the-first-disciples",
      "the-beatitudes",
      "the-lords-prayer",
      "jesus-calms-the-storm",
      "feeding-the-five-thousand",
      "jesus-walks-on-water",
      "the-good-neighbour",
      "the-prodigal-son",
      "zacchaeus-climbs-a-tree",
      "the-bread-of-life",
      "the-good-shepherd",
      "lazarus-comes-out",
      "the-vine-and-branches",
      "the-triumphal-entry",
      "the-last-supper",
      "gethsemane",
      "the-crucifixion",
      "the-first-easter",
      "the-road-to-emmaus",
      "the-great-commission",
    ],
  },
];

export function planById(id: string): ReadingPlan | undefined {
  return PLANS.find((plan) => plan.id === id);
}

/** Whole days since the plan began (0 on the first day). */
export function daysSince(startedOn: string, today: string): number {
  const a = Date.parse(`${startedOn}T00:00:00Z`);
  const b = Date.parse(`${today}T00:00:00Z`);
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

/** Days finished either by ticking them off or by completing that story anywhere in the app. */
export function doneDays(plan: ReadingPlan, progress: PlanProgress | undefined, completed: readonly string[] = []): Set<number> {
  const done = new Set((progress?.done ?? []).filter((day) => day >= 1 && day <= plan.slugs.length));
  const finished = new Set(completed);
  plan.slugs.forEach((slug, index) => {
    if (finished.has(slug) && progress) done.add(index + 1);
  });
  return done;
}

/** The first unfinished day, or null when every day is done. */
export function nextDay(plan: ReadingPlan, progress: PlanProgress | undefined, completed: readonly string[] = []): number | null {
  const done = doneDays(plan, progress, completed);
  for (let day = 1; day <= plan.slugs.length; day += 1) if (!done.has(day)) return day;
  return null;
}

export function percentDone(plan: ReadingPlan, progress: PlanProgress | undefined, completed: readonly string[] = []): number {
  if (!progress) return 0;
  return Math.round((doneDays(plan, progress, completed).size / plan.slugs.length) * 100);
}

export function startPlan(plans: Record<string, PlanProgress>, id: string, today = dayKey(new Date())) {
  if (!planById(id) || plans[id]) return plans;
  return { ...plans, [id]: { startedOn: today, done: [] } };
}

export function markDay(plans: Record<string, PlanProgress>, id: string, day: number, today = dayKey(new Date())) {
  const plan = planById(id);
  if (!plan || day < 1 || day > plan.slugs.length) return plans;
  const current = plans[id] ?? { startedOn: today, done: [] };
  if (current.done.includes(day)) return plans;
  return { ...plans, [id]: { ...current, done: [...current.done, day].sort((a, b) => a - b) } };
}

export function unmarkDay(plans: Record<string, PlanProgress>, id: string, day: number) {
  const current = plans[id];
  if (!current || !current.done.includes(day)) return plans;
  return { ...plans, [id]: { ...current, done: current.done.filter((d) => d !== day) } };
}

/** The story to show on Today: the next unfinished day of the plan started most recently. */
export function currentPlanStep(plans: Record<string, PlanProgress>, completed: readonly string[] = []) {
  const active = Object.entries(plans)
    .map(([id, progress]) => ({ plan: planById(id), progress }))
    .filter((item): item is { plan: ReadingPlan; progress: PlanProgress } => Boolean(item.plan))
    .sort((a, b) => b.progress.startedOn.localeCompare(a.progress.startedOn));
  for (const { plan, progress } of active) {
    const day = nextDay(plan, progress, completed);
    if (day) return { plan, day, slug: plan.slugs[day - 1], progress };
  }
  return null;
}