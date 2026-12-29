import { type AnimationAction, AnimationMixer, Color, DoubleSide, Group, type Material, type Mesh, MeshStandardMaterial, type Object3D, PointLight, Quaternion, type Skeleton, type SkinnedMesh, SRGBColorSpace, TextureLoader, type Texture } from "three";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Trait } from "@/components/scene/cast";
import type { FigKind, Land, PropId } from "@/components/scene/spec";
import { noise, random } from "@/cinema/materials";
import { clock } from "@/cinema/nature";
import { HAIR, MANTLES, type Person, ROBES } from "@/cinema/people";
import type { Prop } from "@/cinema/props";

/** Figures modelled and animated in Blender. People adapted from Quaternius's Universal Base Characters (CC0). */
type Animal = "sheep" | "lion" | "donkey" | "camel" | "bull" | "horse";
const HOMES = ["house1", "house2", "house3"] as const;
type Model = FigKind | Animal | (typeof HOMES)[number];

export interface Actors {
  models: ReadonlyMap<Model, GLTF>;
  /** Face paint for men, for women, children and angels, and the eyes. Without it the simpler people appear. */
  faces: { skin: Texture; soft: Texture; eyes: Texture } | null;
}

const ANIMALS: Partial<Record<PropId, Animal>> = { sheep: "sheep", lion: "lion", donkey: "donkey", camel: "camel", bull: "bull", chariot: "horse" };

const loading = new Map<string, Promise<unknown>>();

/** Longest a story waits for a file before it opens with the simpler figures. */
const PATIENCE = 8000;

/** Each file loads once and is shared. A failed or stalled one is forgotten, so the next story tries again. */
export function once<T>(path: string, load: (path: string) => Promise<T>): Promise<T> {
  const known = loading.get(path) as Promise<T> | undefined;
  if (known) return known;
  const file = load(path);
  const prompt = new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${path} is taking too long`)), PATIENCE);
    file.then(resolve, reject).finally(() => clearTimeout(timer));
  });
  loading.set(path, prompt);
  prompt.catch(() => {
    loading.delete(path);
    // A slow file that arrives in the end is ready for the next story.
    file.then(() => loading.set(path, file), () => {});
  });
  return prompt;
}

const pictures = new Set<Texture>();

/** Frees the graphics memory of the shared pictures. They upload again when next drawn. */
export function restPictures(): void {
  for (const picture of pictures) picture.dispose();
}

async function picture(path: string): Promise<Texture> {
  const texture = await new TextureLoader().loadAsync(path);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  pictures.add(texture);
  return texture;
}

/** Loads the models one story needs. Anything missing falls back to the simpler built-in figures. */
export async function loadActors(figures: readonly FigKind[], props: readonly PropId[], land: Land): Promise<Actors | null> {
  const names = [...new Set<Model>([...figures, ...props.flatMap((id) => ANIMALS[id] ?? []), ...(land === "village" || land === "city" ? HOMES : [])])];
  if (!names.length) return null;
  const models = new Map<Model, GLTF>();
  const faces = async () => {
    try {
      const [skin, soft, eyes] = await Promise.all([once("/actors/skin.webp", picture), once("/actors/skin-soft.webp", picture), once("/actors/eyes.webp", picture)]);
      return { skin, soft, eyes };
    } catch (error) {
      console.warn("3D faces unavailable", error);
      return null;
    }
  };
  const [paints] = await Promise.all([
    figures.length ? faces() : null,
    ...names.map(async (name) => {
      try {
        models.set(name, await once(`/actors/${name}.glb`, (path) => new GLTFLoader().loadAsync(path)));
      } catch (error) {
        console.warn(`3D ${name} unavailable`, error);
      }
    }),
  ]);
  return { models, faces: paints };
}

/** A copy that can be posed on its own. Its parts share one skeleton, so the bones are only worked out once. */
function copy(source: Object3D): Object3D {
  const root = clone(source);
  let shared: Skeleton | null = null;
  root.traverse((object) => {
    const mesh = object as SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    shared ??= mesh.skeleton;
    mesh.bind(shared, mesh.bindMatrix);
  });
  return root;
}

/** Lets loose cloth stir in the wind, more towards the hem. */
function stir(material: MeshStandardMaterial, amount: number): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = clock.time;
    shader.uniforms.uWind = clock.wind;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime, uWind;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
float hang = max(0., 1.25 - position.y); hang *= hang;
transformed.x += (sin(uTime * 1.3 + position.y * 3.1 + position.z * 4.) + .6) * hang * uWind * ${amount.toFixed(4)};
transformed.z += sin(uTime * 1.7 + position.x * 7. + position.y * 2.) * hang * uWind * ${amount.toFixed(4)};`);
  };
  material.customProgramCacheKey = () => `stir-${amount}`;
}

/** Painted light is flatter than Blender's, so darker paints need lifting to read in the shade. */
const LIFT: Record<string, number> = {
  skin: 1.95, robe: 1.12, cloak: 1.5, trim: 1.25, hair: 1.5, hairline: 1.5, beard: 1.5, brow: 1.3, staff: 1.4, band: 1.5, leather: 1.4, face: 2.1, mane: 1.5, hoof: 1.5, coat: 1.2, armour: 1.25, bronze: 1.25,
};

interface Look {
  /** Colours to use instead of the model's own, by the name of the part. */
  paint?: Record<string, string>;
  /** Parts left out. */
  hide?: readonly string[];
  maps?: Record<string, Texture>;
  glow?: number;
}

function dress(root: Object3D, look: Look): void {
  const made = new Map<Material, Material>();
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    const source = mesh.material as MeshStandardMaterial;
    const name = source.name.split(".")[0];
    mesh.visible = !look.hide?.includes(name);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // The pose moves the figure outside the box it was modelled in.
    mesh.frustumCulled = false;
    let own = made.get(source) as MeshStandardMaterial | undefined;
    if (!own) {
      own = source.clone();
      own.userData = { finish: name === "skin" || name === "eyes" ? "skin" : name === "wall" || name === "step" ? "solid" : "cloth" };
      own.map = look.maps?.[name] ?? null;
      if (own.map) own.color.set("#ffffff");
      const color = look.paint?.[name];
      if (color) own.color.set(color);
      own.color.multiplyScalar(LIFT[name] ?? 1);
      if (["robe", "cloak", "trim", "scarf", "leaf", "bloom"].includes(name)) own.side = DoubleSide;
      // A little light of their own keeps the people readable at night, as a painter would.
      if (name !== "eyes") {
        own.emissive.copy(own.color);
        own.emissiveMap = own.map;
        own.emissiveIntensity = look.glow ?? 0;
      }
      if (name === "robe") stir(own, 0.006);
      if (name === "cloak" || name === "trim") stir(own, 0.022);
      made.set(source, own);
    }
    mesh.material = own;
  });
}

/** Washes over the painted face, from fair to deep brown. */
const TONES = ["#ffffff", "#fbeadc", "#ecd2bd", "#d9b89f"];
const SCARVES = ["#e6dac0", "#c9b893", "#a08f76", "#b9c0b4"];
const VEILS = ["#e2d2b2", "#6f8ea8", "#b87068", "#8fa283"];
const SECOND: Partial<Record<FigKind, string[]>> = { man: ["#6d5a4c", "#4f6470", "#7a5a40"], shepherd: ["#7f6a4c", "#6b5842"], king: ["#a5476a", "#4d4a94", "#8a3a3a"] };

export function makeActor(actors: Actors, kind: FigKind, seed: number, trait?: Trait): Person | null {
  const model = actors.models.get(kind);
  const { faces } = actors;
  if (!model || !faces) return null;
  const next = random(seed);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(next() * items.length)];
  const young = trait === "young";
  const holy = kind === "angel" ? 0.16 : kind === "jesus" ? 0.1 : 0;
  const soft = kind === "woman" || kind === "child" || kind === "angel";
  const hair = kind === "prophet" ? "#a59c8f" : new Color(pick(HAIR)).getStyle();
  const hide: string[] = [];
  const paint: Record<string, string> = { robe: pick(ROBES[kind]), hair, hairline: hair, beard: hair, brow: hair, scarf: pick(kind === "woman" ? VEILS : SCARVES), skin: pick(TONES) };
  const cloak = SECOND[kind] ? pick(SECOND[kind]) : MANTLES[kind];
  if (cloak) paint.cloak = cloak;
  if (kind === "shepherd") paint.trim = "#c98f4a";
  const covered = !young && (kind === "shepherd" || (kind === "man" && next() > 0.35));
  if (young) hide.push("beard");
  // The full hair would show through a headscarf, so a close-cut version is worn under it.
  if (kind === "man" || kind === "shepherd") hide.push(...(covered ? ["hair"] : ["scarf", "band", "hairline"]));
  const maps: Record<string, Texture> = { skin: soft ? faces.soft : faces.skin, eyes: faces.eyes };
  if (kind === "jesus") {
    // Never a detailed face, whatever the angle.
    hide.push("eyes", "brow");
    delete maps.skin;
    paint.skin = "#a8744f";
  }

  const group = new Group();
  const figure = copy(model.scene);
  const scale = (kind === "child" ? 0.68 : kind === "woman" ? 0.97 : kind === "warrior" ? 1.04 : young ? 0.9 : 0.97 + next() * 0.06) * (trait === "giant" ? 1.6 : 1);
  figure.scale.setScalar(scale);
  dress(figure, { paint, hide, maps, glow: holy || 0.09 });
  group.add(figure);
  if (holy) {
    const light = new PointLight("#ffe3a8", kind === "angel" ? 5 : 3, 9, 1.6);
    light.position.set(0, 1.9, 1.5);
    group.add(light);
  }

  const mixer = new AnimationMixer(figure);
  const start = (name: string): AnimationAction | null => {
    const clip = model.animations.find((item) => item.name === name);
    return clip ? mixer.clipAction(clip).play() : null;
  };
  const idle = start("idle");
  const talk = start("talk");
  talk?.setEffectiveWeight(0);
  const phase = next() * 12;
  mixer.setTime(phase);
  const head = figure.getObjectByName("Head");
  const posed = head?.quaternion.clone() ?? new Quaternion();
  const lids: Mesh[] = [];
  figure.traverse((object) => {
    if ((object as Mesh).morphTargetInfluences?.length) lids.push(object as Mesh);
  });
  const reach = kind === "jesus" ? 0.5 : 0.85;
  let turn = 0;
  let energy = 0;
  const person: Person = {
    group,
    height: 1.82 * scale,
    gaze: null,
    lively: 0,
    tick: (time, delta) => {
      const t = time + phase;
      const ease = 1 - Math.exp(-delta * 2.2);
      energy += (person.lively - energy) * ease;
      idle?.setEffectiveWeight(1 - energy);
      talk?.setEffectiveWeight(energy);
      // The mixer only writes what changed, so the turn is taken off before it runs and put back after.
      head?.quaternion.copy(posed);
      mixer.update(delta);
      if (head) posed.copy(head.quaternion);
      const wander = (noise(t * 0.22, seed % 97) - 0.5) * (person.gaze === null ? 0.4 : 0.12);
      turn += (Math.max(-reach, Math.min(reach, person.gaze ?? 0)) + wander - turn) * ease;
      head?.rotateY(turn);
      if (kind === "angel") figure.position.y = 0.12 + Math.sin(t * 0.9) * 0.05;
      // A quick blink every few seconds.
      const blink = Math.max(0, 1 - Math.abs(((t * 0.23) % 1) - 0.5) * 42);
      for (const lid of lids) lid.morphTargetInfluences![0] = blink;
    },
  };
  return person;
}

const FLOCK = [
  // x, z, turn, size, clip, seconds in
  [0.1, 0.2, 0.75, 1, "graze", 0], [1.15, -0.8, -0.5, 1.04, "look", 2], [-0.95, 0.55, 1.9, 0.62, "look", 5], [0.5, -2.1, 1.3, 1.02, "graze", 6],
  [-1.0, -2.4, 0.4, 0.98, "look", 8], [2.3, -2.0, -1.4, 1.05, "graze", 3], [1.9, 0.5, -0.9, 0.66, "graze", 4.5],
] as const;

const HERDS: Partial<Record<PropId, { size: number; aim: number; spots: readonly (readonly [x: number, z: number, turn: number, size: number, clip: string, start: number])[] }>> = {
  sheep: { size: 1.6, aim: 0.55, spots: FLOCK },
  lion: { size: 1.5, aim: 0.85, spots: [[0, 0, 1.2, 1.05, "idle", 0], [-1.7, -1.4, 0.75, 0.98, "idle", 5]] },
  donkey: { size: 1.3, aim: 1, spots: [[0, 0, 1.15, 1, "idle", 0]] },
  camel: { size: 2.3, aim: 1.6, spots: [[0, 0, 1.35, 1.05, "idle", 0], [-2.7, -1.6, 1.45, 1, "idle", 4], [-5.2, -3.2, 1.3, 1.08, "idle", 7]] },
};
/** The golden calf: a statue, so every part is gold and nothing moves. */
const GOLD = Object.fromEntries(["coat", "mane", "hoof", "inner", "horn"].map((part) => [part, "#e8b13f"]));

function herd(model: GLTF, spots: readonly (readonly [number, number, number, number, string, number])[], next: () => number): { group: Group; tick: (time: number) => void } {
  const group = new Group();
  const mixers = spots.map(([x, z, turn, size, clip, start]) => {
    const one = copy(model.scene);
    dress(one, { glow: 0.05 });
    // Hooves sink into the grass a little.
    one.position.set(x, -0.05 * size, z);
    one.rotation.y = turn;
    one.scale.setScalar(size);
    group.add(one);
    const mixer = new AnimationMixer(one);
    const action = mixer.clipAction(model.animations.find(({ name }) => name === clip) ?? model.animations[0]);
    action.timeScale = 0.85 + next() * 0.3;
    action.play();
    mixer.setTime(start);
    return mixer;
  });
  let last: number | null = null;
  return {
    group,
    tick: (time) => {
      const delta = last === null ? 0 : Math.max(0, Math.min(0.1, time - last));
      last = time;
      for (const mixer of mixers) mixer.update(delta);
    },
  };
}

/** Animals that stand on their own; null when the model is not there. */
export function makeHerd(actors: Actors, id: PropId, seed: number): Prop | null {
  const flock = HERDS[id];
  const model = flock && actors.models.get(ANIMALS[id]!);
  return model ? { ...herd(model, flock.spots, random(seed)), size: flock.size, aim: flock.aim } : null;
}

/** Puts modelled animals in place of the simple ones that are part of a bigger prop. */
export function castAnimals(actors: Actors, id: PropId, prop: Prop, seed: number): Prop {
  const name = ANIMALS[id];
  const model = name && actors.models.get(name);
  if (!model) return prop;
  const next = random(seed);
  const old = prop.group.children.filter((child) => child.name === name);
  if (id === "bull") {
    for (const { position } of old) {
      const statue = copy(model.scene);
      dress(statue, { paint: GOLD, glow: 0.12 });
      statue.position.copy(position);
      statue.rotation.y = Math.PI / 2;
      statue.scale.setScalar(1.15);
      prop.group.add(statue);
    }
    prop.group.remove(...old);
    return prop;
  }
  const team = herd(model, old.map(({ position: { x, z } }, i) => [x - 0.1, z, Math.PI / 2, 1, "idle", i * 4] as const), next);
  prop.group.remove(...old);
  prop.group.add(team.group);
  return { ...prop, tick: (time) => { prop.tick?.(time); team.tick(time); } };
}

const PLASTER = ["#e6cfa6", "#dcbf92", "#ead9bb"];
const SHUTTERS = ["#b5573f", "#5f8791", "#c0914a"];

/** Hands out village houses in turn. They share a few paints, so a whole town stays cheap to draw. */
export function builder(actors: Actors | null, night: boolean): (() => Object3D) | null {
  const kits = HOMES.flatMap((name, i) => {
    const model = actors?.models.get(name);
    if (!model) return [];
    const home = copy(model.scene);
    dress(home, { paint: { wall: PLASTER[i], step: PLASTER[i], awning: SHUTTERS[i], ...(night && { glow: "#ffb45e" }) }, glow: 0.03 });
    home.traverse((object) => {
      const { material } = object as Mesh;
      if (night && (material as Material | undefined)?.name === "glow") (material as MeshStandardMaterial).emissiveIntensity = 0.9;
    });
    return [home];
  });
  let turn = 0;
  return kits.length ? () => kits[turn++ % kits.length].clone() : null;
}
