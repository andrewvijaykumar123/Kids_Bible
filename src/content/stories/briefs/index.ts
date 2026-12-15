import type { Story } from "../../types";
import { BRIEFS_ACTS_LETTERS } from "./acts-letters";
import { BRIEFS_GENESIS_EXODUS } from "./genesis-exodus";
import { BRIEFS_GOSPELS } from "./gospels";
import { BRIEFS_HISTORY } from "./history-poetry";
import { BRIEFS_MORE_NT } from "./more-nt";
import { BRIEFS_MORE_OT } from "./more-ot";
import { BRIEFS_PROPHETS } from "./prophets";

export const BRIEFS: Readonly<Record<string, string>> = {
  ...BRIEFS_GENESIS_EXODUS,
  ...BRIEFS_HISTORY,
  ...BRIEFS_PROPHETS,
  ...BRIEFS_GOSPELS,
  ...BRIEFS_ACTS_LETTERS,
  ...BRIEFS_MORE_OT,
  ...BRIEFS_MORE_NT,
};

export function getBrief(slug: string): string | undefined {
  return BRIEFS[slug];
}

const TARGET_WORDS_PER_PAGE = 48;

const wordCount = (text: string) => text.split(/\s+/u).filter(Boolean).length;

/** Splits a summary at sentence ends into two to four reading pages of similar length. */
export function briefToPages(brief: string): string[] {
  const sentences = brief.match(/[^.!?]+(?:[.!?]+['"\u2019\u201d)]*|$)/gu)?.map((s) => s.trim()).filter(Boolean) ?? [brief];
  const total = wordCount(brief);
  const pages = Math.min(4, Math.max(2, Math.round(total / TARGET_WORDS_PER_PAGE)));
  if (sentences.length < pages) return [brief];
  const goal = total / pages;
  const out: string[] = [];
  let current: string[] = [];
  let words = 0;
  sentences.forEach((sentence, index) => {
    current.push(sentence);
    words += wordCount(sentence);
    const next = sentences[index + 1] ? wordCount(sentences[index + 1]) : 0;
    const remainingSentences = sentences.length - index - 1;
    const remainingPages = pages - out.length - 1;
    if (out.length < pages - 1 && words + next / 2 >= goal && remainingSentences >= remainingPages) {
      out.push(current.join(" "));
      current = [];
      words = 0;
    }
  });
  if (current.length) out.push(current.join(" "));
  return out;
}

const LITTLE_MAX_WORDS = 20;

/** Ages 3-5: the opening two sentences and the closing one, one short sentence per page. */
export function briefToLittlePages(brief: string): string[] {
  const sentences = brief.match(/[^.!?]+[.!?]+['"\u2019\u201d)]*/gu)?.map((s) => s.trim()) ?? [brief];
  const picked = sentences.length <= 3 ? sentences : [sentences[0], sentences[1], sentences[sentences.length - 1]];
  return picked.map((sentence) => {
    const words = sentence.split(/\s+/u);
    if (words.length <= LITTLE_MAX_WORDS) return sentence;
    const head = words.slice(0, LITTLE_MAX_WORDS).join(" ");
    const cut = Math.max(head.lastIndexOf(", "), head.lastIndexOf("; "));
    return (cut > 25 ? head.slice(0, cut) : head.replace(/[,;:]$/u, "")) + ".";
  });
}

/** Shows each story as its summary, split into short pages; ages 3-5 get a shorter, gentler version. */
export function withBrief(story: Story): Story {
  const brief = getBrief(story.slug);
  if (!brief) return story;
  const pages = briefToPages(brief);
  const littlePages = briefToLittlePages(brief);
  const variants = Object.fromEntries(
    Object.entries(story.variants).map(([age, variant]) => [age, { ...variant, pages: age === "3-5" ? littlePages : pages }]),
  ) as Story["variants"];
  return { ...story, summary: brief, variants };
}
