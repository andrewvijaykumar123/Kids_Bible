import type { SceneSpec, SkyName } from "@/world/types";

export function skyForHour(hour: number): SkyName {
  if (hour < 5 || hour >= 20) return "night";
  if (hour < 9) return "dawn";
  return hour < 17 ? "day" : "dusk";
}

export function placeFor(pathname: string, hour: number, bedtime: boolean): SceneSpec {
  const sky = bedtime ? "night" : skyForHour(hour);
  const effects: SceneSpec["effects"] = sky === "night" ? ["stars"] : ["motes"];
  const base = { sky, effects, ground: "hills" as const, sound: (sky === "night" ? "night" : "wind") as SceneSpec["sound"] };

  if (pathname.startsWith("/bible") || pathname === "/scripture") {
    return { ...base, key: "library", camera: { at: [-4, 3, 9], look: [0, 1.4, 0] }, props: [{ kind: "tent", at: [3, 0, -2], scale: 1.8 }, { kind: "shelf", at: [-3, 0, -2], turn: 0.4 }, { kind: "lantern", at: [1, 1, 0] }, { kind: "tree", at: [-7, 0, -5] }] };
  }
  if (pathname.startsWith("/companion")) {
    return { ...base, key: "campfire", sound: "fire", camera: { at: [0, 2.6, 7], look: [0, 0.8, 0] }, props: [{ kind: "campfire", at: [0, 0, 0], scale: 1.4 }, { kind: "rock", at: [-2.4, 0, 0.4] }, { kind: "rock", at: [2.4, 0, 0.2] }, { kind: "tree", at: [-5, 0, -4] }, { kind: "tree", at: [5, 0, -4] }] };
  }
  return {
    ...base,
    key: pathname === "/" ? "landing" : "hilltop",
    camera: pathname === "/" ? { at: [0, 4, 13], look: [0, 2, 0] } : { at: [3, 3.5, 10], look: [0, 1.2, 0] },
    props: [
      { kind: sky === "night" ? "moon" : "sun", at: [-5, 5, -14] },
      { kind: "tree", at: [-4, 0, -2], scale: 1.4 },
      { kind: "palm", at: [5, 0, -4] },
      { kind: "sheep", at: [-1.5, 0, 0.5], turn: 0.7 },
      { kind: "sheep", at: [1.8, 0, -1], turn: 3.6 },
      { kind: "sheep", at: [0.4, 0, 1.8], turn: 2 },
      { kind: "flowers", at: [2.5, 0, 1] },
    ],
  };
}
