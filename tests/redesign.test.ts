import { describe, expect, it } from "vitest";
import { AGE_IDS } from "@/content/ages";
import { STORIES } from "@/content/stories";
import { pickInDirection } from "@/input/spatial";
import { assetPaths } from "@/lib/offline";
import { makeProfile } from "@/lib/profile-storage";
import { parseBackup, parseRoster } from "@/lib/roster";
import { DEFAULT_SETTINGS, parseSettings } from "@/lib/settings";
import { buildSteps, cuedSteps, paginate, splitSentences } from "@/player/timeline";
import { STORY_CUES } from "@/scenes/cues";
import { STORY_SHOTS } from "@/scenes/stories";
import { chooseTier } from "@/world/quality";

describe("story scenes", () => {
  it("gives every story shots that each name verses, a description and a unique key", () => {
    for (const story of STORIES) {
      const shots = STORY_SHOTS[story.slug];
      expect(shots?.length, story.slug).toBeGreaterThanOrEqual(5);
      expect(new Set(shots.map((shot) => shot.key)).size).toBe(shots.length);
      for (const shot of shots) {
        expect(shot.ref).toMatch(/\d+:\d+/u);
        expect(shot.description.length).toBeGreaterThan(10);
      }
    }
  });

  it("cues every sentence of every age version to a real shot", () => {
    for (const story of STORIES) {
      const shots = STORY_SHOTS[story.slug].length;
      for (const age of AGE_IDS) {
        const lines = splitSentences(story.variants[age].pages);
        const cue = STORY_CUES[story.slug][age];
        expect(cue.length, `${story.slug} ${age}`).toBe(lines.length);
        expect(cuedSteps(lines.length, shots, cue).every((step) => step.shot >= 0 && step.shot < shots)).toBe(true);
        expect(new Set(cue).size).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("spreads sentences evenly when a cue is out of date", () => {
    expect(cuedSteps(2, 4, "0")).toEqual(buildSteps(2, 4));
  });

  it("loses no text when splitting sentences", () => {
    const pages = ["God said, “Light!” and light came. Then what? More"];
    expect(splitSentences(pages).join(" ")).toBe(pages[0]);
    expect(splitSentences(["He said, “Peace! Be still!” Then calm."])).toEqual(["He said, “Peace! Be still!”", "Then calm."]);
  });
});

describe("page-turn reading", () => {
  it("keeps every verse, in order", () => {
    const verses = [{ text: "a".repeat(200) }, { text: "b".repeat(200) }, { text: "c".repeat(900) }, { text: "d" }];
    const pages = paginate(verses, 450);
    expect(pages.flat()).toEqual(verses);
    expect(pages.map((page) => page.length)).toEqual([2, 1, 1]);
  });
});

describe("remote control focus", () => {
  const box = (left: number, top: number) => ({ left, top, width: 10, height: 10 });
  it("moves to the nearest control in the pressed direction", () => {
    const others = [box(40, 0), box(20, 0), box(0, 30)];
    expect(pickInDirection(box(0, 0), others, "right")).toBe(1);
    expect(pickInDirection(box(0, 0), others, "down")).toBe(2);
    expect(pickInDirection(box(0, 0), others, "left")).toBe(-1);
  });
});

describe("device settings and family data", () => {
  it("falls back safely on bad settings", () => {
    expect(parseSettings({ quality: "ultra", dailyLimit: 7, voice: "no" })).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ quality: "low", dailyLimit: 30, voice: false })).toMatchObject({ quality: "low", dailyLimit: 30, voice: false });
  });

  it("drops invalid profiles from the roster and rejects foreign files", () => {
    expect(parseRoster({ others: [makeProfile("6-8", "A"), { junk: true }] }).others).toHaveLength(1);
    expect(parseBackup("not json")).toBeNull();
    expect(parseBackup(JSON.stringify({ active: makeProfile("6-8") }))).toBeNull();
    expect(parseBackup(JSON.stringify({ kind: "kids-bible-backup", active: makeProfile("6-8", "Ada"), others: [] }))?.active.nickname).toBe("Ada");
  });

  it("finds the files a saved page needs", () => {
    expect(assetPaths('<script src="/_next/static/chunks/a.js"></script><link href="/_next/static/css/b.css">')).toEqual(["/_next/static/chunks/a.js", "/_next/static/css/b.css"]);
  });
});

describe("quality selection", () => {
  const device = { webgl2: true, cores: 8, memory: 8, saveData: false, touch: false, tv: false };
  it("matches quality to the device", () => {
    expect(chooseTier(device)).toBe("high");
    expect(chooseTier({ ...device, touch: true })).toBe("medium");
    expect(chooseTier({ ...device, tv: true })).toBe("low");
    expect(chooseTier({ ...device, webgl2: false })).toBe("still");
  });
});
