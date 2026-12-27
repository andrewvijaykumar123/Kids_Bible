import type { SceneSpec } from "@/components/scene/spec";
import type { Shot } from "@/cinema/film";

export interface Backdrop {
  key: string;
  spec: SceneSpec;
  shot: Shot;
}

const base: SceneSpec = { sky: "gold", land: "field", hue: 0, figs: [], props: [], fx: [] };

const PLACES: Array<[RegExp, Omit<Partial<SceneSpec>, "hue">, Shot]> = [
  [/^\/$/u, { land: "field", figs: [["shepherd", 40]], props: ["sheep", "tree"], fx: ["rays"] }, { move: "track" }],
  [/^\/(bible|scripture|my-bible|plans|cards)/u, { land: "temple", props: ["scroll", "lamp"], fx: ["rays"] }, { move: "track" }],
  [/^\/(companion|journal|devotion|bedtime)/u, { land: "wilderness", props: ["fire", "tent"], fx: ["embers"] }, { move: "two" }],
  [/^\/(quiz|memory|scramble)/u, { land: "garden", props: ["tree", "dove"], fx: ["sparkles"] }, { move: "track" }],
  [/^\/(parent|who|privacy|grown-ups|welcome)/u, { land: "village", props: ["lamp", "jar"] }, { move: "track" }],
  [/^\/(journey|offline)/u, { land: "mountain", props: ["tree"], fx: ["rays"] }, { move: "aerial" }],
  [/^\/stories/u, { land: "sea", props: ["boat", "net"] }, { move: "track" }],
];

/** The living landscape behind each section, matched to the light or dark theme. */
export function backdropFor(pathname: string, dark: boolean): Backdrop {
  const [, spec, shot] = PLACES.find(([pattern]) => pattern.test(pathname)) ?? [null, { land: "field", props: ["sheep", "tree"] } as Partial<SceneSpec>, { move: "track" } as Shot];
  const land = spec.land ?? "field";
  return { key: `${land}-${spec.props?.join("-")}-${dark ? "night" : "day"}`, spec: { ...base, ...spec, sky: dark ? "night" : "gold", fx: dark ? (spec.fx ?? []).filter((id) => id !== "rays") : (spec.fx ?? []) }, shot };
}

/** Today's story, lit to suit the theme so headings stay readable. */
export function litForTheme(spec: SceneSpec, dark: boolean): SceneSpec {
  if (dark) return { ...spec, sky: "night", fx: spec.fx.filter((id) => id !== "rain" && id !== "flash" && id !== "shake") };
  return { ...spec, sky: ["day", "gold", "dawn", "desert"].includes(spec.sky) ? spec.sky : "gold", fx: spec.fx.filter((id) => id !== "rain" && id !== "flash" && id !== "shake") };
}
