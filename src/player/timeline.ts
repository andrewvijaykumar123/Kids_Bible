export interface Step {
  shot: number;
  line: number;
}

const openQuotes = (text: string) => (text.match(/“/gu)?.length ?? 0) - (text.match(/”/gu)?.length ?? 0);

export function splitSentences(pages: readonly string[]): string[] {
  return pages.flatMap((page) => {
    const lines: string[] = [];
    for (const part of page.match(/[^.!?]+(?:[.!?]+[”’"']*|$)/gu) ?? [page]) {
      const text = part.trim();
      if (!text) continue;
      const previous = lines.at(-1);
      // A quotation, or the rest of a sentence after one, stays with its caption.
      if (previous && (openQuotes(previous) > 0 || /^\p{Ll}/u.test(text))) lines[lines.length - 1] = `${previous} ${text}`;
      else lines.push(text);
    }
    return lines;
  });
}

/**
 * Pairs sentences with shots so every shot is seen and every sentence is read,
 * whichever is more numerous. Age versions differ in length; the shots do not.
 */
export function buildSteps(lines: number, shots: number): Step[] {
  if (lines <= 0 || shots <= 0) return [];
  const total = Math.max(lines, shots);
  return Array.from({ length: total }, (_, index) => ({
    shot: Math.floor((index * shots) / total),
    line: Math.floor((index * lines) / total),
  }));
}

/** Follows the hand-written cue for each sentence, or spreads them evenly if it is out of date. */
export function cuedSteps(lines: number, shots: number, cue = ""): Step[] {
  if (cue.length !== lines) return buildSteps(lines, shots);
  return [...cue].map((digit, line) => ({ shot: Math.min(shots - 1, Number(digit)), line }));
}

export function readingSeconds(text: string, rate: number): number {
  return Math.max(3.5, (text.split(/\s+/u).length * 0.42) / rate);
}

/** Groups verses into screen-sized pages for page-turn reading. */
export function paginate<T extends { text: string }>(items: readonly T[], maxCharacters: number): T[][] {
  const pages: T[][] = [];
  let size = 0;
  for (const item of items) {
    const page = pages.at(-1);
    if (page && size + item.text.length <= maxCharacters) {
      page.push(item);
      size += item.text.length;
    } else {
      pages.push([item]);
      size = item.text.length;
    }
  }
  return pages;
}
