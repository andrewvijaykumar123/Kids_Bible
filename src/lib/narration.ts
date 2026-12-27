import { splitLines } from "@/cinema/film";
import type { StoryVoice } from "@/lib/narrator";
import { tellStory } from "@/lib/storyteller";
import { stableHash } from "@/lib/utils";

/** Change this when recordings are made again, so that devices do not keep the old ones. */
const EDITION = "v1";

/** Address of the recording of one caption line; made by scripts/narration/record.mjs. */
export function narrationUrl(line: string): string {
  return `/narration/${EDITION}/${stableHash(line).toString(36)}.mp3`;
}

/** The lines of a passage with their place in it, one recording each. */
export function narrationLines(text: string): { text: string; offset: number }[] {
  let from = 0;
  return splitLines(text).map((line) => {
    const offset = Math.max(from, text.indexOf(line, from));
    from = offset + line.length;
    return { text: line, offset };
  });
}

/** Given to the narrator by the story pages only, so that other pages do not download it. */
export const storyVoice: StoryVoice = { lines: narrationLines, url: narrationUrl, tell: tellStory };
