import { describe, expect, it } from "vitest";
import { CAST_SLUGS } from "@/components/scene/cast";
import { sceneSpecFor } from "@/components/scene/spec";
import { backdropFor, litForTheme } from "@/cinema/backdrops";
import { buildFilm, splitLines } from "@/cinema/film";
import { sculpt } from "@/cinema/sculpt";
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

describe("3D backdrops", () => {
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
