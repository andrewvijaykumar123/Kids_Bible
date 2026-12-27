import type { Ambience } from "@/lib/sound";

export type Vec3 = [number, number, number];

export type SkyName = "dawn" | "day" | "dusk" | "night" | "storm" | "void";
export type GroundName = "hills" | "sea" | "road" | "valley" | "garden" | "none";

export type Pose = "stand" | "walk" | "run" | "sit" | "lie" | "kneel" | "raise";

export type PropKind =
  | "boat" | "tree" | "palm" | "rock" | "stones" | "sheep" | "donkey" | "lion" | "bird" | "fish"
  | "house" | "tomb" | "boulder" | "campfire" | "lantern" | "flowers" | "stream" | "tent" | "shelf" | "sun" | "moon";

export interface PropSpec {
  kind: PropKind;
  at: Vec3;
  scale?: number;
  turn?: number;
}

export interface ActorSpec {
  /** Character id; a delivered model with this id in public/models/manifest.json replaces the stand-in. */
  id: string;
  at: Vec3;
  pose?: Pose;
  turn?: number;
  scale?: number;
  /** Shown as light rather than a face. */
  glow?: boolean;
}

export interface SceneSpec {
  key: string;
  sky: SkyName;
  ground: GroundName;
  camera: { at: Vec3; look: Vec3 };
  props?: PropSpec[];
  actors?: ActorSpec[];
  effects?: Array<"rain" | "stars" | "motes" | "lightning">;
  sound?: Ambience;
}

export interface Shot extends SceneSpec {
  /** Verses the shot depicts. */
  ref: string;
  /** Spoken to screen readers. */
  description: string;
  /** Optional one-touch moment; `after` is the scene shown once touched. */
  touch?: { label: string; after: Partial<SceneSpec> };
}
