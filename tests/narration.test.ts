import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { STORIES } from "../src/content/stories";
import { withBrief } from "../src/content/stories/briefs";
import { narrationLines, narrationUrl } from "../src/lib/narration";

const passages = new Set(STORIES.map(withBrief).flatMap((story) => Object.values(story.variants).flatMap((variant) => variant.pages)));
const lines = new Set([...passages].flatMap((text) => narrationLines(text).map((line) => line.text)));

describe("story narration", () => {
  it("has a recording for every line; if this fails after a story changed, run scripts/narration/record.mjs", () => {
    expect([...lines].filter((line) => !existsSync(path.join("public", narrationUrl(line))))).toEqual([]);
  });

  it("gives every line its own recording and keeps none that are unused", () => {
    const urls = new Set([...lines].map(narrationUrl));
    expect(urls.size).toBe(lines.size);
    const folder = path.dirname([...urls][0]);
    expect(readdirSync(path.join("public", folder)).filter((file) => !urls.has(`${folder}/${file}`))).toEqual([]);
  });

  it("can be heard: a silent recording is mostly zeros", () => {
    const silent = [...lines].filter((line) => {
      const mp3 = readFileSync(path.join("public", narrationUrl(line)));
      return mp3.reduce((zeros, byte) => zeros + (byte === 0 ? 1 : 0), 0) > mp3.length / 2;
    });
    expect(silent).toEqual([]);
  });

  it("splits film captions no further, and places each line in its passage", () => {
    for (const text of passages)
      for (const line of narrationLines(text)) {
        expect(text.slice(line.offset, line.offset + line.text.length)).toBe(line.text);
        expect(narrationLines(line.text)).toEqual([{ text: line.text, offset: 0 }]);
      }
  });
});
