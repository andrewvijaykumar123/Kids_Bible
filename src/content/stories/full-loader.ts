import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { AGE_IDS, type AgeId, type Story, type StoryVariant } from "../types";

interface FullStoryFile {
  slug: string;
  /** Where the text came from, kept for later review. */
  source: string;
  summary?: string;
  quiz?: Story["quiz"];
  variants: Record<AgeId, StoryVariant>;
}

const DIR = path.join(process.cwd(), "src", "content", "stories", "full");
const SAFE_SLUG = /^[a-z0-9-]{3,80}$/u;

function isVariant(value: unknown): value is StoryVariant {
  const v = value as StoryVariant | undefined;
  return Boolean(
    v &&
      typeof v.title === "string" &&
      Array.isArray(v.pages) &&
      v.pages.length >= 2 &&
      v.pages.every((page) => typeof page === "string" && page.length > 20) &&
      typeof v.wonder === "string" &&
      typeof v.practice === "string" &&
      typeof v.prayer === "string",
  );
}

export function readFullStoryFile(slug: string): FullStoryFile | null {
  if (!SAFE_SLUG.test(slug)) return null;
  const file = path.join(DIR, `${slug}.json`);
  if (!existsSync(file)) return null;
  try {
    const data = JSON.parse(readFileSync(file, "utf8")) as FullStoryFile;
    if (data.slug !== slug || !AGE_IDS.every((age) => isVariant(data.variants?.[age]))) return null;
    return data;
  } catch {
    return null;
  }
}

/** Replaces a story's template text with its hand-written retelling when one exists. */
export function withFullText(story: Story): Story {
  const full = readFullStoryFile(story.slug);
  if (!full) return story;
  return {
    ...story,
    summary: full.summary ?? story.summary,
    quiz: full.quiz ?? story.quiz,
    variants: full.variants,
  };
}

export function listFullStorySlugs(): string[] {
  try {
    return readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
  } catch {
    return [];
  }
}
