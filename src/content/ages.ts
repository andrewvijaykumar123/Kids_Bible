import type { AgeBand, AgeId } from "./types";

export const AGE_BANDS: readonly AgeBand[] = [
  {
    id: "3-5",
    years: "3 to 5",
    name: "Little Explorer",
    stage: "Explore together",
    description: "Short, gentle stories with wonder, rhythm, and room to snuggle up.",
    readingTier: "little",
    minutes: "2 to 3 min",
    tone: "Warm and playful",
    accent: "amber",
    speechRate: 0.82,
  },
  {
    id: "6-8",
    years: "6 to 8",
    name: "Brave Discoverer",
    stage: "Discover",
    description: "Read-along adventures, big questions, and one brave next step.",
    readingTier: "little",
    minutes: "4 to 5 min",
    tone: "Bright and curious",
    accent: "coral",
    speechRate: 0.9,
  },
  {
    id: "9-12",
    years: "9 to 12",
    name: "Faithful Adventurer",
    stage: "Grow",
    description: "Real life choices, deeper meaning, and a faith that makes sense.",
    readingTier: "young",
    minutes: "6 to 8 min",
    tone: "Thoughtful and real",
    accent: "sage",
    speechRate: 0.96,
  },
  {
    id: "13-15",
    years: "13 to 15",
    name: "Truth Seeker",
    stage: "Navigate",
    description: "Honest questions about identity, friendship, pressure, and belief.",
    readingTier: "older",
    minutes: "8 to 10 min",
    tone: "Honest and grounded",
    accent: "sky",
    speechRate: 1,
  },
  {
    id: "16-18",
    years: "16 to 18",
    name: "World Changer",
    stage: "Go deeper",
    description: "Nuance, purpose, calling, and a faith you can call your own.",
    readingTier: "older",
    minutes: "9 to 12 min",
    tone: "Reflective and spacious",
    accent: "violet",
    speechRate: 1,
  },
] as const;

export const DEFAULT_AGE: AgeId = "9-12";

export function getAgeBand(id: AgeId): AgeBand {
  return AGE_BANDS.find((band) => band.id === id) ?? AGE_BANDS[2];
}

export function isAgeId(value: unknown): value is AgeId {
  return typeof value === "string" && (AGE_IDS as readonly string[]).includes(value);
}

export const AGE_IDS: readonly AgeId[] = AGE_BANDS.map((band) => band.id);
