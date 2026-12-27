// Runs inside a browser page started by scripts/build-posters.mjs.
import { sceneSpecFor } from "../../src/components/scene/spec";
import { LIBRARY_CATALOG } from "../../src/content/stories/catalog";
import { CinemaEngine } from "../../src/cinema/engine";

let engine: CinemaEngine | null = null;

Object.assign(window, {
  posterSlugs: () => LIBRARY_CATALOG.map((entry) => entry.slug),
  makePoster: async (slug: string) => {
    const entry = LIBRARY_CATALOG.find((item) => item.slug === slug)!;
    engine ??= new CinemaEngine(document.getElementById("host")!, "high", () => {}, () => {});
    const spec = sceneSpecFor(entry);
    await engine.setScene(spec, slug);
    engine.setShot({ move: "poster" }, true);
    engine.poster(640, 400, 4);
    return engine.poster(640, 400, 4.02);
  },
});
