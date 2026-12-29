import { BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, PointLight, SphereGeometry, TorusGeometry, Vector3 } from "three";
import type { FigKind } from "@/components/scene/spec";
import type { Trait } from "@/components/scene/cast";
import { bronze, gold, noise, plain, random, surface } from "@/cinema/materials";
import { sculpt, type Blob } from "@/cinema/sculpt";

const SKIN = ["#cf9468", "#b97f58", "#dba679", "#a56e4a"];
export const HAIR = ["#33231f", "#46302a", "#5e3f2e"];
export const ROBES: Record<FigKind, string[]> = {
  man: ["#c39458", "#7f9a72", "#b56a4c"],
  woman: ["#c4606a", "#5f8fb8", "#d9a552"],
  child: ["#e8b45c", "#93b574", "#e08468"],
  king: ["#8a3a6c", "#5a4aa0"],
  angel: ["#fffaf0"],
  shepherd: ["#c8ad7c", "#a08a60"],
  warrior: ["#b04a40", "#70705c"],
  prophet: ["#a8a294", "#8b7a68"],
  jesus: ["#f8f0de"],
};
export const MANTLES: Record<FigKind, string | null> = {
  man: "#6d5a4c", woman: "#ecd8b0", child: null, king: "#d8a03c", angel: null,
  shepherd: "#7f6a4c", warrior: "#8c3834", prophet: "#c4b8a0", jesus: "#b8504a",
};

const heads = new Map<string, BufferGeometry>();

function headGeometry(kind: FigKind, skin: string, hair: string, cell: number, young: boolean): BufferGeometry {
  const bearded = !young && ["man", "king", "shepherd", "warrior", "prophet", "jesus"].includes(kind);
  const long = kind === "jesus" || kind === "woman" || kind === "angel";
  const key = `${bearded}${long}${skin}${hair}${cell}`;
  const known = heads.get(key);
  if (known) return known;
  const face: Blob[] = [
    { a: [0, 0.195, -0.012], r: 0, r3: [0.077, 0.1, 0.094], color: skin },
    { a: [0, 0.14, 0.022], r: 0, r3: [0.061, 0.078, 0.066], color: skin, k: 0.03 },
    { a: [0, 0.082, 0.052], r: 0.022, color: skin, k: 0.03 },
    { a: [0, -0.07, -0.02], b: [0, 0.1, -0.008], r: 0.054, r2: 0.046, color: skin, k: 0.03 },
    { a: [-0.036, 0.14, 0.046], b: [0.036, 0.14, 0.046], r: 0.034, color: skin, k: 0.03 },
    { a: [0, 0.156, 0.08], b: [0, 0.144, 0.088], r: 0.005, r2: 0.0075, color: skin, k: 0.012 },
    { a: [-0.078, 0.165, -0.006], r: 0, r3: [0.01, 0.026, 0.016], color: skin, k: 0.01 },
    { a: [0.078, 0.165, -0.006], r: 0, r3: [0.01, 0.026, 0.016], color: skin, k: 0.01 },
    { a: [0, 0.222, -0.026], r: 0, r3: [0.086, 0.092, 0.096], color: hair, k: 0.006 },
    { a: [0, 0.12, -0.062], r: 0, r3: [0.074, 0.1, 0.05], color: hair, k: 0.015 },
  ];
  if (bearded)
    face.push(
      { a: [0, 0.072, 0.05], r: 0, r3: [0.046, 0.046, 0.036], color: hair, k: 0.014 },
      { a: [-0.062, 0.14, 0.012], b: [-0.034, 0.082, 0.046], r: 0.015, r2: 0.019, color: hair, k: 0.012 },
      { a: [0.062, 0.14, 0.012], b: [0.034, 0.082, 0.046], r: 0.015, r2: 0.019, color: hair, k: 0.012 },
      { a: [-0.024, 0.121, 0.077], b: [0, 0.127, 0.086], r: 0.0075, color: hair, k: 0.006 },
      { a: [0.024, 0.121, 0.077], b: [0, 0.127, 0.086], r: 0.0075, color: hair, k: 0.006 },
    );
  if (long)
    face.push(
      { a: [-0.066, 0.15, -0.03], b: [-0.075, 0.01, -0.035], r: 0.026, r2: 0.02, color: hair, k: 0.02 },
      { a: [0.066, 0.15, -0.03], b: [0.075, 0.01, -0.035], r: 0.026, r2: 0.02, color: hair, k: 0.02 },
      { a: [0, 0.15, -0.06], b: [0, -0.06, -0.085], r: 0.062, r2: 0.045, color: hair, k: 0.03 },
    );
  const geometry = sculpt(face, cell);
  // Warm cheeks, painted straight onto the skin.
  const { position, color } = geometry.attributes;
  const base = new Color(skin);
  const cheek = base.clone().lerp(new Color("#ee6f5c"), 0.42);
  const tone = new Color();
  for (let i = 0; i < position.count; i += 1) {
    tone.setRGB(color.getX(i), color.getY(i), color.getZ(i));
    if (position.getZ(i) < 0.03 || Math.abs(tone.r - base.r) + Math.abs(tone.g - base.g) > 0.01) continue;
    const away = Math.hypot(Math.abs(position.getX(i)) - 0.044, (position.getY(i) - 0.135) * 1.3);
    tone.lerp(cheek, Math.max(0, 1 - away / 0.024));
    color.setXYZ(i, tone.r, tone.g, tone.b);
  }
  heads.set(key, geometry);
  return geometry;
}

function handBlobs(skin: string): Blob[] {
  const fingers = [-0.026, -0.009, 0.009, 0.026];
  return [
    { a: [0, -0.04, 0], r: 0, r3: [0.036, 0.046, 0.015], color: skin },
    { a: [0, 0.02, 0], b: [0, -0.02, 0], r: 0.024, color: skin, k: 0.02 },
    ...fingers.map((x, i): Blob => ({ a: [x, -0.07, 0], b: [x * 1.15, -0.138 + Math.abs(i - 1.4) * 0.012, 0.014], r: 0.0095, r2: 0.0068, color: skin, k: 0.008 })),
    { a: [0.03, -0.03, 0.006], b: [0.056, -0.082, 0.02], r: 0.011, r2: 0.008, color: skin, k: 0.012 },
  ];
}

const PROFILE: Array<[number, number]> = [[1.5, 0.062], [1.465, 0.115], [1.43, 0.178], [1.36, 0.2], [1.2, 0.182], [1.0, 0.162], [0.8, 0.196], [0.45, 0.236], [0.03, 0.285]];

function profileAt(y: number): number {
  for (let i = 1; i < PROFILE.length; i += 1) {
    const [y1, r1] = PROFILE[i];
    const [y0, r0] = PROFILE[i - 1];
    if (y >= y1) {
      const t = (y0 - y) / (y0 - y1);
      const s = t * t * (3 - 2 * t);
      return r0 + (r1 - r0) * s;
    }
  }
  return PROFILE[PROFILE.length - 1][1];
}

/** Draped cloth hanging from the shoulders, with folds that deepen towards the hem. */
function drape(seed: number, offset: number, bottom: number, open: number, top = 1.5): BufferGeometry {
  const around = 88;
  const down = 40;
  const next = random(seed);
  const phase = [next() * 6, next() * 6, next() * 6];
  const position: number[] = [];
  const uv: number[] = [];
  const faces: number[] = [];
  for (let j = 0; j <= down; j += 1) {
    const y = top + (bottom - top) * (j / down);
    const base = profileAt(y) + offset;
    const loose = Math.max(0, (1.08 - y) / 1.05);
    for (let i = 0; i <= around; i += 1) {
      const a = open / 2 + (i / around) * (Math.PI * 2 - open);
      const fold =
        Math.sin(a * 9 + phase[0] + Math.sin(y * 2.2) * 0.5) * 0.5 +
        Math.sin(a * 17 + phase[1] + y * 1.4) * 0.28 +
        Math.sin(a * 5 + phase[2] - y * 1.8) * 0.42;
      const upper = Math.max(0, 1 - Math.abs(y - 1.18) / 0.3) * 0.006 * Math.sin(a * 11 + y * 22 + phase[1]);
      const r = base + fold * (0.004 + loose ** 1.15 * 0.036) + upper;
      const depth = y > 1.05 ? 0.66 : 0.66 + 0.24 * Math.min(1, (1.05 - y) / 0.5);
      position.push(Math.sin(a) * r, y + (j === down ? Math.sin(a * 9 + phase[0]) * 0.012 : 0), Math.cos(a) * r * depth);
      uv.push((i / around) * 6, y * 5);
      if (i < around && j < down) {
        const p = j * (around + 1) + i;
        faces.push(p, p + around + 1, p + 1, p + 1, p + around + 1, p + around + 2);
      }
    }
  }
  return build(position, uv, faces);
}

function build(position: number[], uv: number[], faces: number[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

/** A sleeve along three points: soft folds, then a clean cuff that turns inward so the cloth looks thick. */
function sleeve(points: Vector3[], radius: (t: number) => number, seed: number): BufferGeometry {
  const rings = 34;
  const lining = 7;
  const around = 48;
  const position: number[] = [];
  const uv: number[] = [];
  const faces: number[] = [];
  const at = (t: number) => {
    const [a, b, c] = points;
    return a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(c, t * t);
  };
  for (let j = 0; j <= rings + lining; j += 1) {
    // Past the cuff the cloth rounds over and runs back up inside.
    const inward = Math.max(0, j - rings) / lining;
    const t = j <= rings ? j / rings : 1 - inward * 0.3;
    const p = at(t);
    const forward = at(Math.min(1, t + 0.02)).sub(at(Math.max(0, t - 0.02))).normalize();
    // Arms never point sideways, so measuring from X keeps the sleeve from twisting.
    const side = new Vector3(1, 0, 0).cross(forward).normalize();
    const up = forward.clone().cross(side);
    for (let i = 0; i <= around; i += 1) {
      const a = (i / around) * Math.PI * 2;
      const folds = 0.07 * Math.sin(a * 4 + seed + t * 3) * t + 0.035 * Math.sin(t * 24 + Math.sin(a + seed) * 1.6) * Math.sin(t * Math.PI);
      const r = radius(t) * (1 + folds) - (inward > 0 ? 0.007 + inward * 0.012 : 0);
      const v = p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
      position.push(v.x, v.y, v.z);
      uv.push(i / around, t * 3);
      if (i < around && j < rings + lining) {
        const q = j * (around + 1) + i;
        faces.push(q, q + 1, q + around + 1, q + 1, q + around + 2, q + around + 1);
      }
    }
  }
  return build(position, uv, faces);
}

/** A head covering that falls to the shoulders. */
function veil(seed: number, length: number): BufferGeometry {
  const around = 48;
  const down = 26;
  const position: number[] = [];
  const uv: number[] = [];
  const faces: number[] = [];
  for (let j = 0; j <= down; j += 1) {
    const t = j / down;
    for (let i = 0; i <= around; i += 1) {
      const gap = 1.05 - 0.2 * t;
      const a = gap + (i / around) * (Math.PI * 2 - gap * 2);
      const dome = Math.min(1, t / 0.42);
      const fall = Math.max(0, (t - 0.42) / 0.58);
      const flare = 1 + fall * 0.75 + Math.sin(a * 8 + seed) * 0.06 * fall + Math.sin(a * 15 + seed) * 0.03 * fall;
      const r = Math.sin((dome * Math.PI) / 2) * 0.106 * flare;
      const y = 0.318 - (1 - Math.cos((dome * Math.PI) / 2)) * 0.125 - fall * length;
      // The front edge starts above the brow rather than over the eyes.
      const lift = Math.max(0, Math.cos(a)) * 0.05 * dome * (1 - fall);
      position.push(Math.sin(a) * r, y + lift, Math.cos(a) * r * 1.12 - 0.02 - fall * 0.02);
      uv.push((i / around) * 3, t * 3);
      if (i < around && j < down) {
        const p = j * (around + 1) + i;
        faces.push(p, p + around + 1, p + 1, p + 1, p + around + 1, p + around + 2);
      }
    }
  }
  return build(position, uv, faces);
}

export interface Person {
  group: Group;
  height: number;
  /** Direction to look in, relative to the body; null looks around naturally. */
  gaze: number | null;
  /** 1 while this person is the one the story is about. */
  lively: number;
  tick: (time: number, delta: number) => void;
}

function cloth(color: string, glow = 0): MeshStandardMaterial {
  const material = surface("cloth", color, 3, { rough: 0.96, relief: 0.35 });
  material.side = DoubleSide;
  if (glow) {
    material.emissive.set(color);
    material.emissiveIntensity = glow;
  }
  return material;
}

export function makePerson(kind: FigKind, seed: number, detail: number, trait?: Trait): Person {
  const next = random(seed);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(next() * items.length)];
  const group = new Group();
  const body = new Group();
  group.add(body);
  const skin = pick(SKIN);
  const hair = kind === "prophet" ? "#a59c8f" : pick(HAIR);
  const holy = kind === "angel" ? 0.16 : kind === "jesus" ? 0.05 : 0;
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, parent: Group = body) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const robe = cloth(pick(ROBES[kind]), holy);
  add(drape(seed, 0, 0.03, 0), robe);
  const mantle = MANTLES[kind];
  if (mantle) add(drape(seed, 0.021, kind === "warrior" ? 0.45 : 0.24, kind === "king" ? 1.5 : 1.15, 1.475), cloth(mantle, holy * 0.6));

  const belt = add(new TorusGeometry(0.16, 0.017, 8, 40), kind === "king" ? gold() : plain("#3f2a1a"));
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1, 0.68, 1.6);
  belt.position.y = 1.01;

  const head = new Group();
  head.position.set(0, 1.475, 0.01);
  body.add(head);
  const faceMaterial = new MeshStandardMaterial({ vertexColors: true });
  faceMaterial.userData.finish = "skin";
  if (kind === "angel") {
    faceMaterial.emissive.set("#ffdfae");
    faceMaterial.emissiveIntensity = 0.06;
  }
  add(headGeometry(kind, skin, hair, detail, trait === "young"), faceMaterial, head);
  const eyes: Group[] = [];
  const brow = plain(new Color(hair).multiplyScalar(0.8).getStyle());
  for (const side of [-1, 1]) {
    const eye = new Group();
    eye.position.set(side * 0.031, 0.17, 0.0765);
    eye.rotation.set(-0.06, side * 0.3, 0);
    eye.scale.setScalar(1.3);
    head.add(eye);
    const dab = (material: MeshStandardMaterial, x: number, y: number, z: number, size: [number, number, number]) => {
      const mesh = new Mesh(new SphereGeometry(1, 18, 14), material);
      mesh.position.set(x, y, z);
      mesh.scale.set(...size);
      eye.add(mesh);
    };
    dab(plain("#fffaf2"), 0, 0, 0, [0.0125, 0.0155, 0.007]);
    dab(plain("#3b241a"), -side * 0.0012, -0.0008, 0.0035, [0.0086, 0.0125, 0.0055]);
    const glint = plain("#ffffff");
    glint.emissive.set("#ffffff");
    glint.emissiveIntensity = 0.6;
    dab(glint, 0.0028, 0.0045, 0.0085, [0.0026, 0.0032, 0.0016]);
    eyes.push(eye);
    const lash = new Mesh(new TorusGeometry(0.0168, 0.002, 6, 16, Math.PI * 0.8), brow);
    lash.position.set(side * 0.031, 0.1755, 0.0815);
    lash.rotation.set(0, side * 0.3, Math.PI * 0.1);
    const line = new Mesh(new TorusGeometry(0.028, 0.0024, 6, 14, Math.PI * 0.32), brow);
    line.position.set(side * 0.033, 0.179, 0.076);
    line.rotation.set(-0.12, side * 0.32, Math.PI * 0.34);
    head.add(lash, line);
  }

  const mouth = new Mesh(new TorusGeometry(0.02, 0.0018, 6, 14, Math.PI * 0.36), plain("#8e4238"));
  mouth.position.set(0, 0.13, 0.0885);
  mouth.rotation.set(0.12, 0, Math.PI * 1.32);
  head.add(mouth);

  const covered = kind === "woman" || (kind === "shepherd" && trait !== "young") || kind === "prophet" || (kind === "man" && next() > 0.35);
  if (covered) {
    add(veil(seed, kind === "woman" ? 0.36 : 0.24), cloth(kind === "woman" ? pick(["#d8c7a5", "#54708a", "#a65f57"]) : pick(["#dccfb4", "#b9a883", "#8a7a63"])), head);
    if (kind !== "woman") {
      const band = add(new TorusGeometry(0.095, 0.009, 8, 32), plain("#2a1d14"), head);
      band.rotation.x = Math.PI / 2 + 0.12;
      band.position.set(0, 0.25, -0.02);
    }
  }
  if (kind === "king") {
    const crown = new Group();
    crown.position.set(0, 0.285, -0.022);
    head.add(crown);
    add(new CylinderGeometry(0.099, 0.093, 0.035, 32, 1, true), Object.assign(gold(), { side: DoubleSide }), crown);
    for (let i = 0; i < 8; i += 1) {
      const point = add(new CylinderGeometry(0.002, 0.014, 0.05, 6), gold(), crown);
      point.position.set(Math.sin((i / 8) * 6.283) * 0.097, 0.036, Math.cos((i / 8) * 6.283) * 0.097);
    }
  }
  if (kind === "warrior") {
    const helmet = add(new SphereGeometry(0.108, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), bronze(), head);
    helmet.position.set(0, 0.215, -0.02);
    const plate = add(drape(seed, 0.012, 1.02, 0, 1.4), bronze());
    plate.scale.set(1.03, 1, 1.06);
  }

  const reach = kind === "angel" || kind === "jesus" ? 0.8 : kind === "prophet" || kind === "king" ? 0.55 : next() * 0.45;
  const arms = [-1, 1].map((side) => {
    const arm = new Group();
    arm.position.set(side * 0.17, 1.4, 0);
    body.add(arm);
    const lift = side === 1 ? reach : reach * (kind === "jesus" || kind === "angel" ? 1 : 0.2);
    const elbow = new Vector3(side * (0.09 + lift * 0.1), -0.3 + lift * 0.06, 0.03 + lift * 0.05);
    const wrist = new Vector3(side * (0.08 + lift * 0.2), -0.52 + lift * 0.4, 0.13 + lift * 0.28);
    add(sleeve([new Vector3(-side * 0.02, 0.01, 0), elbow, wrist], (t) => (0.064 + t * 0.022) * Math.min(1, 0.4 + 0.6 * Math.sqrt(t / 0.16)), seed + side), robe, arm);
    const hand = add(sculpt(handBlobs(skin), 0.0066), new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), arm);
    hand.position.copy(wrist);
    const along = wrist.clone().sub(elbow).normalize();
    const forearm = add(new CylinderGeometry(0.024, 0.034, 0.17, 16), plain(skin, 0.7), arm);
    forearm.position.copy(wrist).addScaledVector(along, -0.075);
    forearm.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), along);
    hand.lookAt(hand.position.clone().add(new Vector3(side * 0.2, 0.6 - lift * 0.3, 1)));
    hand.rotation.z = side * 0.25;
    if (side === -1) hand.scale.x = -1;
    return { arm, wrist };
  });

  if (["shepherd", "prophet", "warrior"].includes(kind)) {
    const staff = add(new CylinderGeometry(0.013, 0.017, kind === "warrior" ? 2.3 : 1.9, 8), surface("wood", "#6d4a2c", 1), body);
    staff.position.set(0.36, kind === "warrior" ? 1.15 : 0.95, 0.24);
    if (kind === "shepherd") {
      const crook = add(new TorusGeometry(0.075, 0.013, 8, 20, Math.PI * 1.2), surface("wood", "#6d4a2c", 1));
      crook.position.set(0.285, 1.9, 0.24);
    }
    if (kind === "warrior") {
      const tip = add(new CylinderGeometry(0.001, 0.03, 0.2, 4), plain("#c9ccd0", 0.3, 1));
      tip.position.set(0.36, 2.38, 0.24);
    }
  }
  if (holy) {
    const light = new PointLight("#ffe3a8", kind === "angel" ? 5 : 3, 9, 1.6);
    light.position.set(0, 1.9, 1.5);
    group.add(light);
  }

  const scale = kind === "child" ? 0.64 : kind === "woman" ? 0.94 : kind === "warrior" ? 1.05 : trait === "young" ? 0.88 : 0.97 + next() * 0.06;
  body.scale.setScalar(scale * (trait === "giant" ? 1.6 : 1));
  // Storybook proportions: a slightly larger head, larger still for the young.
  head.scale.setScalar(kind === "child" ? 1.7 : trait === "young" ? 1.45 : 1.3);
  const phase = next() * 6;
  let energy = 0;
  const person: Person = {
    group,
    gaze: null,
    lively: 0,
    height: 1.82 * scale * (trait === "giant" ? 1.6 : 1),
    tick: (time, delta) => {
      const t = time + phase;
      const ease = 1 - Math.exp(-delta * 2.2);
      energy += (person.lively - energy) * ease;
      body.position.y = Math.sin(t * 1.5) * 0.004 + (kind === "angel" ? 0.12 + Math.sin(t * 0.9) * 0.05 : 0);
      body.rotation.z = Math.sin(t * 0.55) * 0.012;
      const wander = (noise(t * 0.22, seed % 97) - 0.5) * (person.gaze === null ? 0.7 : 0.16);
      const turn = Math.max(-0.95, Math.min(0.95, person.gaze ?? 0)) + wander;
      head.rotation.y = delta ? head.rotation.y + (turn - head.rotation.y) * ease : wander;
      head.rotation.x = (noise(t * 0.2, 9 + (seed % 89)) - 0.45) * 0.22;
      // A quick blink every few seconds.
      const blink = Math.max(0, 1 - Math.abs(((t * 0.27) % 1) - 0.5) * 48);
      for (const eye of eyes) eye.scale.y = 1.3 * (1 - blink * 0.92);
      arms[1].arm.rotation.x = Math.sin(t * 0.8) * 0.05 * (1 + reach) - energy * (0.24 + Math.sin(t * 1.7) * 0.13);
      arms[0].arm.rotation.x = Math.sin(t * 0.7 + 2) * 0.04 * (1 + reach) - energy * (0.1 + Math.sin(t * 1.3 + 1) * 0.08);
    },
  };
  return person;
}
