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
  [/^\/(games|quiz|memory|scramble)/u, { land: "garden", props: ["tree", "dove"], fx: ["sparkles"] }, { move: "track" }],
  [/^\/(parent|who|privacy|grown-ups|welcome)/u, { land: "village", props: ["lamp", "jar"] }, { move: "track" }],
  [/^\/(journey|offline)/u, { land: "mountain", props: ["tree"], fx: ["rays"] }, { move: "aerial" }],
  [/^\/stories/u, { land: "sea", props: ["boat", "net"] }, { move: "track" }],
];

/** The sky outside right now: dawn, day, golden afternoon, dusk or night, within the chosen theme. */
function skyAt(dark: boolean, hour: number | undefined): SceneSpec["sky"] {
  if (dark) return hour !== undefined && hour >= 17 && hour < 20 ? "dusk" : "night";
  if (hour === undefined || hour >= 15 || hour < 5) return "gold";
  return hour < 9 ? "dawn" : "day";
}

/** The living landscape behind each section, matched to the theme and the time of day. */
export function backdropFor(pathname: string, dark: boolean, hour?: number): Backdrop {
  const sky = skyAt(dark, hour);
  const [, spec, shot] = PLACES.find(([pattern]) => pattern.test(pathname)) ?? [null, { land: "field", props: ["sheep", "tree"] } as Partial<SceneSpec>, { move: "track" } as Shot];
  const land = spec.land ?? "field";
  return { key: `${land}-${spec.props?.join("-")}-${sky}`, spec: { ...base, ...spec, sky, fx: dark ? (spec.fx ?? []).filter((id) => id !== "rays") : (spec.fx ?? []) }, shot };
}

/** Today's story, lit to suit the theme so headings stay readable: twilight when dark, so people can still be seen. */
export function litForTheme(spec: SceneSpec, dark: boolean): SceneSpec {
  if (dark) return { ...spec, sky: "dusk", fx: spec.fx.filter((id) => id !== "rain" && id !== "flash" && id !== "shake") };
  return { ...spec, sky: ["day", "gold", "dawn", "desert"].includes(spec.sky) ? spec.sky : "gold", fx: spec.fx.filter((id) => id !== "rain" && id !== "flash" && id !== "shake") };
}
