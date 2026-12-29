import { readFileSync, statSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { CAST_SLUGS } from "@/components/scene/cast";
import { sceneSpecFor } from "@/components/scene/spec";
import { once } from "@/cinema/actors";
import { backdropFor, litForTheme } from "@/cinema/backdrops";
import { buildFilm, splitLines } from "@/cinema/film";
import { ambienceFor, moodFor } from "@/cinema/score";
import { sculpt } from "@/cinema/sculpt";
import { nextInSaga, SAGAS } from "@/content/sagas";
import { AGE_IDS } from "@/content/types";
import { getStory } from "@/content/stories";
import { LIBRARY_CATALOG } from "@/content/stories/catalog";
import { withBrief } from "@/content/stories/briefs";

describe("story films", () => {
  it("turns every library story into a film for every age without losing words", () => {
    expect(LIBRARY_CATALOG.length).toBeGreaterThan(480);
    for (const entry of LIBRARY_CATALOG) {
      const story = withBrief(getStory(entry.slug)!);
      const spec = sceneSpecFor(entry);
      for (const age of AGE_IDS) {
        const { pages } = story.variants[age];
        const film = buildFilm(spec, pages, entry.slug);
        expect(film.length, entry.slug).toBeGreaterThan(0);
        expect(film.map((line) => line.text).join(" ").replace(/\s+/gu, ""), entry.slug).toBe(pages.join(" ").replace(/\s+/gu, ""));
        for (const line of film) {
          expect(line.prop === undefined || line.prop < spec.props.length).toBe(true);
          expect(line.figure === undefined || line.figure < Math.max(1, spec.figs.length)).toBe(true);
        }
      }
    }
  });

  it("gives every figure in every scene a known character type", () => {
    const kinds = ["man", "woman", "child", "king", "angel", "shepherd", "warrior", "prophet", "jesus"];
    for (const entry of LIBRARY_CATALOG) for (const [kind] of sceneSpecFor(entry).figs) expect(kinds, entry.slug).toContain(kind);
  });

  it("casts by hand only stories that exist, and never an adult Jesus at the nativity", () => {
    const slugs = new Set(LIBRARY_CATALOG.map((item) => item.slug));
    expect(CAST_SLUGS.filter((slug) => !slugs.has(slug))).toEqual([]);
    const kinds = (slug: string) => sceneSpecFor(LIBRARY_CATALOG.find((item) => item.slug === slug)!).figs.map(([kind]) => kind);
    for (const slug of ["josephs-dream", "the-birth-of-jesus", "the-magi-follow-the-star", "the-shepherds-hear-good-news", "marys-visit-from-gabriel"]) expect(kinds(slug)).not.toContain("jesus");
    expect(kinds("david-and-goliath")).toContain("warrior");
  });

  it("opens wide and keeps quotations whole", () => {
    const entry = LIBRARY_CATALOG.find((item) => item.slug === "jesus-calms-the-storm")!;
    expect(buildFilm(sceneSpecFor(entry), ["One. Two."], entry.slug)[0].move).toBe("crane");
    expect(splitLines("He said, “Peace! Be still!” Then calm.")).toEqual(["He said, “Peace! Be still!”", "Then calm."]);
  });
});

describe("storms that pass", () => {
  const specOf = (slug: string) => sceneSpecFor(LIBRARY_CATALOG.find((item) => item.slug === slug)!);

  it("calms the sea when Jesus speaks, not before, and it stays calm", () => {
    const film = buildFilm(specOf("jesus-calms-the-storm"), ["Waves broke over the boat. They woke him. “Peace! Be still!” he said. They were amazed."], "jesus-calms-the-storm");
    expect(film.map((line) => line.calm)).toEqual([false, false, true, true]);
  });

  it("leaves scenes without a storm alone", () => {
    expect(buildFilm(specOf("the-good-shepherd"), ["One. Be still. Two."], "the-good-shepherd").some((line) => line.calm)).toBe(false);
  });

  it("gives storms a tense score with rain, and gentle places birds", () => {
    const storm = specOf("jesus-calms-the-storm");
    expect(moodFor(storm)).toBe("tense");
    expect(ambienceFor(storm)).toMatchObject({ water: 1, rain: 1, birds: false });
    expect(ambienceFor({ sky: "day", land: "garden", fx: [], props: [] })).toMatchObject({ rain: 0, birds: true, crickets: false });
  });
});

describe("film collections", () => {
  it("uses hand-cast library stories, each in one collection only", () => {
    const slugs = SAGAS.flatMap((saga) => saga.slugs);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.filter((slug) => !CAST_SLUGS.includes(slug))).toEqual([]);
  });

  it("leads from each story to the next and stops at the end", () => {
    expect(nextInSaga("the-burning-bush")?.slug).toBe("moses-before-pharaoh");
    expect(nextInSaga("the-ascension")).toBeNull();
    expect(nextInSaga("not-in-a-saga")).toBeNull();
  });
});

describe("3D backdrops", () => {
  it("follows the real time of day inside the chosen theme", () => {
    expect([7, 12, 17, 23].map((hour) => backdropFor("/stories", false, hour).spec.sky)).toEqual(["dawn", "day", "gold", "gold"]);
    expect([7, 18, 23].map((hour) => backdropFor("/stories", true, hour).spec.sky)).toEqual(["night", "dusk", "night"]);
  });

  it("matches the theme and keeps storms away from readable pages", () => {
    for (const path of ["/", "/home", "/bible", "/bible/genesis", "/stories", "/companion", "/parent", "/quiz", "/nowhere"]) {
      expect(backdropFor(path, true).spec.sky).toBe("night");
      expect(backdropFor(path, false).spec.sky).not.toBe("night");
    }
    const storm = sceneSpecFor(LIBRARY_CATALOG.find((item) => item.slug === "the-flood")!);
    expect(litForTheme(storm, false).fx).not.toContain("rain");
  });
});

describe("sculpting", () => {
  it("makes a closed, outward-facing surface", () => {
    const ball = sculpt([{ a: [0, 0, 0], r: 0.5, color: "#fff" }], 0.08);
    const position = ball.attributes.position;
    const index = ball.index!;
    const edges = new Map<string, number>();
    let volume = 0;
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      for (const [p, q] of [[a, b], [b, c], [c, a]]) edges.set(`${Math.min(p, q)}-${Math.max(p, q)}`, (edges.get(`${Math.min(p, q)}-${Math.max(p, q)}`) ?? 0) + 1);
      const [ax, ay, az] = [position.getX(a), position.getY(a), position.getZ(a)];
      const [bx, by, bz] = [position.getX(b), position.getY(b), position.getZ(b)];
      const [cx, cy, cz] = [position.getX(c), position.getY(c), position.getZ(c)];
      volume += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
    }
    expect([...edges.values()].every((count) => count === 2)).toBe(true);
    expect(volume).toBeGreaterThan(0.45);
    expect(volume).toBeLessThan(0.6);
  });
});

describe("3D figures", () => {
  const model = (name: string) => {
    const file = readFileSync(`public/actors/${name}.glb`);
    return JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12))) as { animations?: { name: string }[]; materials: { name: string }[]; images?: unknown[] };
  };

  it("has a small model for everyone and everything the stories call for", () => {
    const people = ["man", "woman", "child", "king", "angel", "shepherd", "warrior", "prophet", "jesus"];
    for (const name of [...people, "sheep", "lion", "donkey", "camel", "bull", "horse", "house1", "house2", "house3"]) {
      expect(statSync(`public/actors/${name}.glb`).size, name).toBeLessThan(1_100_000);
      // The security policy blocks pictures packed inside a model.
      expect(model(name).images, name).toBeUndefined();
    }
    for (const name of people) expect(model(name).animations?.map((clip) => clip.name), name).toEqual(["idle", "talk"]);
  });

  it("gives up on a stalled download, then uses it if it arrives late", async () => {
    vi.useFakeTimers();
    try {
      let arrive: (value: string) => void = () => {};
      const stalled = once("/slow", () => new Promise<string>((resolve) => { arrive = resolve; }));
      const failed = expect(stalled).rejects.toThrow("too long");
      await vi.advanceTimersByTimeAsync(9000);
      await failed;
      arrive("late");
      await vi.advanceTimersByTimeAsync(0);
      await expect(once("/slow", async () => "again")).resolves.toBe("late");
    } finally {
      vi.useRealTimers();
    }
  });

  it("can always leave the eyes and brows off Jesus", () => {
    const parts = model("jesus").materials.map(({ name }) => name);
    expect(parts).toEqual(expect.arrayContaining(["eyes", "brow", "skin"]));
  });
});
