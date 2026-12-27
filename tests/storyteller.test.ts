import { describe, expect, it } from "vitest";
import { splitLines } from "../src/cinema/film";
import { STORIES } from "../src/content/stories";
import { withBrief } from "../src/content/stories/briefs";
import { rankVoices } from "../src/lib/narrator";
import { quotations, tellStory } from "../src/lib/storyteller";

const find = (text: string, words: string) => tellStory(text).find((beat) => beat.text.includes(words))!;

describe("storyteller", () => {
  it("keeps every word of every story, in place, in beats short enough for Chrome", () => {
    const wrong: string[] = [];
    for (const story of STORIES.flatMap((item) => [item, withBrief(item)]))
      for (const variant of Object.values(story.variants))
        for (const text of variant.pages.flatMap((page) => [page, ...splitLines(page)])) {
          const beats = tellStory(text);
          const intact = beats.map((beat) => beat.text).join("") === text && beats.every((beat) => text.startsWith(beat.text, beat.offset));
          if (!intact || beats.some((beat) => beat.text.length > 230 || !/[\p{L}\p{N}]/u.test(beat.text))) wrong.push(text);
        }
    expect(wrong).toEqual([]);
  });

  it("gives Jesus a calm, lower voice than his friends", () => {
    const text = "His friends shouted, “Teacher, help us!” Jesus woke and said, “Peace! Be still!”";
    const friends = find(text, "help us");
    const jesus = find(text, "Be still");
    expect(jesus.pitch).toBeLessThan(friends.pitch);
    expect(jesus.rate).toBeLessThan(friends.rate);
  });

  it("hears single quotes and keeps a whole saying in one caption", () => {
    const page = "The disciples wake him, saying, 'Teacher, don't you care if we drown?' Jesus rebukes the wind and says to the waves, 'Quiet! Be still!' The wind dies down.";
    expect(splitLines(page)).toEqual([
      "The disciples wake him, saying, 'Teacher, don't you care if we drown?'",
      "Jesus rebukes the wind and says to the waves, 'Quiet! Be still!'",
      "The wind dies down.",
    ]);
    expect(find(page, "Be still").pitch).toBe(0.9);
    expect(find(page, "Teacher").pitch).toBeGreaterThan(1);
  });

  it("listens to the nearest speaker", () => {
    expect(find("God asks where Abel is, and Cain answers, 'Am I my brother's keeper?'", "Am I").pitch).toBeGreaterThan(1);
    expect(find("Jesus sees two brothers casting a net, and he says, 'Follow me.'", "Follow").pitch).toBe(0.9);
    expect(find("Jesus meets a woman, and she says, 'Give me this water.'", "Give").pitch).toBeGreaterThan(1);
    const he = find("He rebukes the wind and says to the waves, 'Quiet! Be still!'", "Quiet");
    expect(he.pitch).toBeLessThan(1);
    expect(he.rate).toBeLessThan(1);
  });

  it("ends a quotation after a plural, but not at the apostrophe of one", () => {
    const parts = (text: string) => quotations(text).map(({ start, end }) => text.slice(start, end));
    expect(parts("The charge 'King of the Jews' above him. He says, 'Father, forgive them.'")).toEqual(["'King of the Jews'", "'Father, forgive them.'"]);
    expect(parts("He says, 'Wash the disciples' feet.' They do.")).toEqual(["'Wash the disciples' feet.'"]);
  });

  it("knows a saying that runs on from the page before", () => {
    expect(quotations("Be clean.' Immediately the leprosy leaves.")).toEqual([{ start: 0, end: 10, closed: true }]);
  });

  it("does not take an apostrophe for a quotation", () => {
    expect(tellStory("Pharaoh makes the slaves' work harder at Pharaoh's word.")).toHaveLength(1);
  });

  it("does not mistake someone speaking to Jesus for Jesus", () => {
    expect(find("They said to Jesus, “Please stay with us.”", "Please").pitch).toBeGreaterThan(1);
  });

  it("slows for hushed moments and quickens for exciting ones", () => {
    expect(find("The sea became calm.", "calm").rate).toBeLessThan(find("Suddenly the wind blew.", "Suddenly").rate);
  });

  it("leaves a quoted phrase in the narrator's own voice", () => {
    expect(tellStory("Try a “storm prayer” with a friend.")).toHaveLength(1);
  });

  it("prefers natural voices and never picks a joke voice first", () => {
    const voice = (name: string, localService = true) => ({ name, lang: "en-US", localService, voiceURI: name, default: false }) as SpeechSynthesisVoice;
    const ranked = rankVoices([voice("Albert"), voice("Karen"), voice("Microsoft David"), voice("Microsoft Ava Online (Natural)", false)]).map((v) => v.name);
    expect(ranked[0]).toContain("Ava");
    expect(ranked.at(-1)).toBe("Albert");
  });
});
