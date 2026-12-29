import {
  AdditiveBlending, BoxGeometry, type BufferGeometry, BufferAttribute, CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, PointLight, Shape, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector2, Vector3, type Material, type Object3D,
} from "three";
import type { PropId } from "@/components/scene/spec";
import { bronze, fbm, gold, noise, plain, random, surface } from "@/cinema/materials";
import { clock, makeTree } from "@/cinema/nature";
import { sculptLion } from "./lion";
import { sculpt, type Blob } from "@/cinema/sculpt";

export interface Prop {
  group: Group;
  /** Rough radius, used to frame close-ups. */
  size: number;
  /** Height of the centre of interest. */
  aim: number;
  tick?: (time: number) => void;
}

const wood = (color = "#6b4a2e", repeat = 2) => surface("wood", color, repeat, { relief: 1.1 });
const stone = (color = "#a3967f", repeat = 2) => surface("stone", color, repeat, { relief: 1 });
const linen = (color: string) => Object.assign(surface("cloth", color, 4, { rough: 0.97, relief: 0.4 }), { side: DoubleSide });

function put(group: Object3D, geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
const box = (group: Object3D, w: number, h: number, d: number, material: Material, x = 0, y = 0, z = 0) => put(group, new BoxGeometry(w, h, d), material, x, y, z);
const rod = (group: Object3D, r: number, h: number, material: Material, x = 0, y = 0, z = 0, top = r) => put(group, new CylinderGeometry(top, r, h, 14), material, x, y, z);
const turned = (group: Object3D, profile: Array<[number, number]>, material: Material, x = 0, y = 0, z = 0) =>
  put(group, new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), 36), Object.assign(material, { side: DoubleSide }), x, y, z);

let glowMap: CanvasTexture | null = null;
export function halo(color: string, size: number, opacity: number): Sprite {
  if (!glowMap) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const pen = canvas.getContext("2d")!;
    const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, "rgba(255,255,255,1)");
    fade.addColorStop(0.25, "rgba(255,255,255,.42)");
    fade.addColorStop(1, "rgba(255,255,255,0)");
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 128, 128);
    glowMap = new CanvasTexture(canvas);
  }
  const sprite = new Sprite(new SpriteMaterial({ map: glowMap, color, opacity, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }));
  sprite.scale.setScalar(size);
  return sprite;
}

/** Layered moving flames with a flickering light. */
export function flame(size: number, light = 16): { group: Group; tick: (time: number) => void } {
  const group = new Group();
  const tongues: Mesh[] = [];
  const next = random(Math.round(size * 991));
  for (let i = 0; i < 13; i += 1) {
    const inner = i > 7;
    const geometry = new ConeGeometry((inner ? 0.09 : 0.15) * size, (inner ? 0.5 : 0.85) * size, 12, 9, true);
    geometry.translate(0, (inner ? 0.25 : 0.42) * size, 0);
    // Round at the foot and curling at the tip, like a brushed flame.
    const shape = geometry.attributes.position as BufferAttribute;
    const tall = (inner ? 0.5 : 0.85) * size;
    const curl = (next() - 0.5) * 0.5 * size;
    for (let j = 0; j < shape.count; j += 1) {
      const t = Math.min(1, Math.max(0, shape.getY(j) / tall));
      const round = t > 0.98 ? 0 : Math.sin(Math.PI * (0.18 + 0.82 * t) ** 0.8) / (1 - t);
      shape.setXYZ(j, shape.getX(j) * round + Math.sin(t * 2.6) * t * curl, shape.getY(j), shape.getZ(j) * round);
    }
    const mesh = new Mesh(geometry, new MeshBasicMaterial({ color: inner ? "#fff0a0" : i % 2 ? "#ff6a2a" : "#ffa63c", transparent: true, opacity: inner ? 0.95 : 0.82, depthWrite: false, side: DoubleSide }));
    const a = next() * 6.283;
    const r = next() * 0.2 * size;
    mesh.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    mesh.userData.phase = next() * 9;
    group.add(mesh);
    tongues.push(mesh);
  }
  const glow = halo("#ff9440", size * 3.4, 0.24);
  glow.position.y = size * 0.45;
  group.add(glow);
  const lamp = new PointLight("#ff9b4a", light, 14 * Math.max(0.6, size), 1.7);
  lamp.position.y = size * 0.75;
  group.add(lamp);
  return {
    group,
    tick: (time) => {
      for (const tongue of tongues) {
        const t = time * 5.2 + (tongue.userData.phase as number);
        tongue.scale.set(0.8 + Math.sin(t * 1.3) * 0.2, 0.75 + Math.sin(t) * 0.28 + Math.sin(t * 2.3) * 0.13, 0.8 + Math.cos(t * 1.1) * 0.2);
        tongue.rotation.set(Math.sin(t * 0.7) * 0.16, t * 0.2, Math.cos(t * 0.8) * 0.16);
      }
      lamp.intensity = light * (0.86 + Math.sin(time * 11) * 0.07 + Math.sin(time * 23.7) * 0.07);
    },
  };
}

interface Beast { body: string; legs: string; long: number; tall: number; neck: number; head: number; thick: number; extra?: (b: Beast) => Blob[]; fuzz?: number; tail?: number; stout?: number; snout?: number }

function beast(b: Beast, cell: number): Group {
  const { long: L, tall: H, thick: T } = b;
  const stout = b.stout ?? 1;
  const snout = b.snout ?? 1;
  const shoulder = H - T;
  const headAt: [number, number, number] = [L * 0.5 + b.neck * 0.62, H + b.neck * 0.72, 0];
  const leg = (x: number, z: number, back: boolean): Blob[] => [
    { a: [x, shoulder, z], b: [x + (back ? -0.05 : 0.02) * H, H * 0.42, z], r: T * 0.46 * stout, r2: T * 0.2 * stout, color: b.body, k: 0.07 },
    { a: [x + (back ? -0.05 : 0.02) * H, H * 0.42, z], b: [x, 0.05, z], r: T * 0.18 * stout, r2: T * 0.12 * stout, color: b.legs, k: 0.02 },
    { a: [x + 0.01, 0.035, z], r: T * 0.16 * stout, color: b.legs, k: 0.02 },
  ];
  const blobs: Blob[] = [
    { a: [-L * 0.42, H - T * 0.75, 0], b: [L * 0.42, H - T * 0.8, 0], r: T, r2: T * 1.04, color: b.body, k: 0.08 },
    { a: [-L * 0.45, H - T * 0.7, 0], r: T * 0.95, color: b.body, k: 0.1 },
    { a: [L * 0.42, H - T * 0.5, 0], b: [headAt[0] - b.head * 0.2, headAt[1] - b.head * 0.1, 0], r: T * 0.72, r2: b.head * 0.5, color: b.body, k: 0.09 },
    { a: headAt, b: [headAt[0] + b.head * 1.25 * snout, headAt[1] - b.head * 0.62 * snout, 0], r: b.head * 0.52, r2: b.head * 0.29, color: b.legs, k: 0.05 },
    ...[-1, 1].flatMap((s) => [
      ...leg(L * 0.4, s * T * 0.55, false),
      ...leg(-L * 0.42, s * T * 0.55, true),
      { a: [headAt[0] - b.head * 0.1, headAt[1] + b.head * 0.35, s * b.head * 0.36], b: [headAt[0] - b.head * 0.4, headAt[1] + b.head * 0.6, s * b.head * 0.85], r: b.head * 0.13, r2: b.head * 0.07, color: b.legs, k: 0.03 } as Blob,
    ]),
    { a: [-L * 0.5 - T * 0.8, H - T * 0.5, 0], b: [-L * 0.5 - T * 1.25, H - T * 0.5 - (b.tail ?? 0.3), 0], r: 0.035, r2: 0.022, color: b.body, k: 0.05 },
    ...(b.extra?.(b) ?? []),
  ];
  const fuzz = b.fuzz ?? 0;
  const geometry = sculpt(blobs, cell, fuzz ? (x, y, z) => (y > H * 0.42 && x < L * 0.62 ? (noise(x * 17 + z * 9, y * 17 - z * 11, 4) - 0.5) * fuzz : 0) : undefined);
  const group = new Group();
  put(group, geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  for (const s of [-1, 1]) put(group, new SphereGeometry(b.head * 0.075, 10, 8), plain("#120c08", 0.15), headAt[0] + b.head * 0.42, headAt[1] + b.head * 0.08, s * b.head * 0.4);
  return group;
}

const animalCache = new Map<string, Group>();
function animal(name: string, make: () => Group): Group {
  if (!animalCache.has(name)) animalCache.set(name, make());
  const one = animalCache.get(name)!.clone();
  one.name = name;
  return one;
}

export const sheep = () => animal("sheep", () => beast({ body: "#e5dcc8", legs: "#40352b", long: 0.62, tall: 0.66, thick: 0.22, neck: 0.16, head: 0.15, fuzz: 0.055, tail: 0.1 }, 0.026));
const donkey = () => animal("donkey", () => beast({ body: "#85796b", legs: "#6a5f54", long: 1.05, tall: 1.12, thick: 0.25, neck: 0.46, head: 0.23, tail: 0.5, extra: (b) => [-1, 1].map((s): Blob => ({ a: [b.long * 0.5 + 0.2, b.tall + 0.42, s * 0.07], b: [b.long * 0.5 + 0.12, b.tall + 0.74, s * 0.12], r: 0.038, r2: 0.022, color: "#6a5f54", k: 0.02 })) }, 0.036));
const camel = () => animal("camel", () => beast({ body: "#b98f5c", legs: "#a67d4c", long: 1.35, tall: 1.85, thick: 0.34, neck: 0.82, head: 0.24, tail: 0.5, extra: (b) => [{ a: [-0.05, b.tall + 0.12, 0], r: 0, r3: [0.42, 0.42, 0.26], color: "#a87f4f", k: 0.16 }] }, 0.052));
const bull = () => animal("bull", () => beast({ body: "#c08a32", legs: "#a97627", long: 1.35, tall: 1.35, thick: 0.38, neck: 0.3, head: 0.3, tail: 0.7, extra: (b) => [-1, 1].map((s): Blob => ({ a: [b.long * 0.5 + 0.2, b.tall + 0.36, s * 0.14], b: [b.long * 0.5 + 0.3, b.tall + 0.62, s * 0.32], r: 0.042, r2: 0.014, color: "#eadfc8", k: 0.015 })) }, 0.046));
const lion = () => animal("lion", sculptLion);
const horse = () => animal("horse", () => beast({ body: "#5b3a24", legs: "#3a2517", long: 1.35, tall: 1.5, thick: 0.31, neck: 0.7, head: 0.28, tail: 0.8 }, 0.05));

function bird(color: string): { group: Group; tick: (time: number) => void } {
  const group = new Group();
  const geometry = sculpt([
    { a: [-0.1, 0, 0], b: [0.09, 0.02, 0], r: 0.055, r2: 0.06, color },
    { a: [0.15, 0.065, 0], r: 0.042, color, k: 0.04 },
    { a: [0.18, 0.06, 0], b: [0.225, 0.05, 0], r: 0.013, r2: 0.004, color: "#c98a4a", k: 0.008 },
    { a: [-0.14, 0, 0], b: [-0.29, 0.01, 0], r: 0.03, r2: 0.045, color, k: 0.03 },
  ], 0.014);
  put(group, geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
  const shape = new Shape();
  shape.moveTo(0.1, 0);
  shape.quadraticCurveTo(0.16, 0.25, 0.02, 0.52);
  for (let i = 0; i < 6; i += 1) {
    shape.lineTo(-0.07 - i * 0.012, 0.44 - i * 0.075);
    shape.lineTo(-0.035 - i * 0.01, 0.4 - i * 0.075);
  }
  shape.lineTo(-0.1, 0);
  const wings = [-1, 1].map((side) => {
    const wing = new Group();
    const mesh = put(wing, new ExtrudeGeometry(shape, { depth: 0.007, bevelEnabled: false }), Object.assign(plain(color, 0.9), { side: DoubleSide }));
    mesh.rotation.x = (side * Math.PI) / 2;
    wing.position.set(0, 0.03, side * 0.03);
    group.add(wing);
    return { wing, side };
  });
  return { group, tick: (time) => wings.forEach(({ wing, side }) => { wing.rotation.x = side * -0.1 - side * Math.sin(time * 9) * 0.6; }) };
}

const pot = (group: Object3D, scale: number, x: number, z: number, color = "#a8633f", y = 0) => {
  const mesh = turned(group, [[0.001, 0], [0.1, 0.01], [0.2, 0.14], [0.235, 0.3], [0.19, 0.46], [0.09, 0.54], [0.085, 0.6], [0.125, 0.64], [0.1, 0.635]], surface("stone", color, 2, { rough: 0.8, relief: 0.35 }), x, y, z);
  mesh.scale.setScalar(scale);
};
const loaf = (group: Object3D, x: number, y: number, z: number, turn: number) => {
  const mesh = put(group, new SphereGeometry(0.13, 24, 14), surface("stone", "#b9803f", 2, { relief: 0.6 }), x, y, z);
  mesh.scale.set(1.25, 0.5, 0.9);
  mesh.rotation.y = turn;
};
function table(group: Object3D): number {
  box(group, 1.5, 0.09, 0.85, wood("#6d4a2d"), 0, 0.66, 0);
  for (const x of [-0.65, 0.65]) for (const z of [-0.33, 0.33]) rod(group, 0.045, 0.64, wood("#5a3c24"), x, 0.32, z);
  return 0.705;
}

function hull(length: number, width: number, height: number, material: Material): Mesh {
  const geometry = new BoxGeometry(length, height, width, 44, 12, 14);
  const position = geometry.attributes.position as BufferAttribute;
  for (let i = 0; i < position.count; i += 1) {
    const u = position.getX(i) / (length / 2);
    const v = Math.max(0, Math.min(1, position.getY(i) / height + 0.5));
    const taper = Math.max(0, 1 - Math.abs(u) ** 2.6) ** 0.62;
    position.setZ(i, position.getZ(i) * Math.max(0.03, taper) * (0.42 + 0.58 * v ** 0.55));
    position.setY(i, position.getY(i) + Math.abs(u) ** 2.4 * height * 0.62 * v);
  }
  geometry.computeVertexNormals();
  return new Mesh(geometry, material);
}

export function boat(sail: boolean): Prop {
  const group = new Group();
  const shell = hull(6.2, 2.1, 1.05, wood("#6a4527", 3));
  shell.position.y = 0.32;
  shell.castShadow = true;
  shell.receiveShadow = true;
  group.add(shell);
  // The dark well hides the solid hull and reads as an open deck.
  const deck = put(group, new PlaneGeometry(4.6, 1.5, 20, 4), wood("#4b3220", 3), 0, 0.868, 0);
  deck.rotation.x = -Math.PI / 2;
  deck.scale.y = 0.98;
  for (const s of [-1, 1]) {
    const rail = new CatmullRomCurve3([-3.02, -2.2, -1, 0, 1, 2.2, 3.02].map((x) => {
      const u = x / 3.1;
      return new Vector3(x, 0.92 + Math.abs(u) ** 2.4 * 0.65, s * 1.04 * Math.max(0, 1 - Math.abs(u) ** 2.6) ** 0.62);
    }));
    put(group, new TubeGeometry(rail, 50, 0.055, 8), wood("#4e331f", 1));
  }
  for (const x of [-1.7, 0.2, 1.8]) box(group, 0.28, 0.07, 1.9, wood("#7a5334", 1), x, 0.99, 0);
  let cloth: Mesh | null = null;
  if (sail) {
    rod(group, 0.075, 4.6, wood("#5b3d25", 1), 0.9, 3, 0, 0.045);
    const yard = rod(group, 0.045, 3.4, wood("#5b3d25", 1), 0.9, 4.75, 0);
    yard.rotation.x = Math.PI / 2;
    cloth = put(group, new PlaneGeometry(3.1, 2.8, 26, 22), linen("#d9caa6"), 0.92, 3.3, 0);
    cloth.rotation.y = Math.PI / 2;
    for (const s of [-1, 1]) put(group, new TubeGeometry(new CatmullRomCurve3([new Vector3(0.9, 5.2, 0), new Vector3(-2.9, 1.45, s * 0.2)]), 4, 0.012, 5), plain("#4b3a28"));
  }
  const rest = cloth ? (cloth.geometry.attributes.position as BufferAttribute).clone() : null;
  return {
    group, size: 3.4, aim: 1.6,
    tick: (time) => {
      if (!cloth || !rest) return;
      const position = cloth.geometry.attributes.position as BufferAttribute;
      for (let i = 0; i < position.count; i += 1) {
        const u = rest.getX(i) / 3.1 + 0.5;
        const v = 0.5 - rest.getY(i) / 2.8;
        const belly = Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.1) * Math.PI * 0.72);
        position.setZ(i, belly * (0.62 + Math.sin(time * 1.6 + v * 3) * 0.07 * clock.wind.value) + Math.sin(time * 4 + u * 7 + v * 5) * 0.02 * clock.wind.value);
      }
      position.needsUpdate = true;
      cloth.geometry.computeVertexNormals();
    },
  };
}

function ark(): Prop {
  const group = new Group();
  const shell = hull(21, 6.4, 4.4, wood("#5f3f26", 7));
  shell.position.y = 1.9;
  shell.castShadow = true;
  shell.receiveShadow = true;
  group.add(shell);
  box(group, 13, 2.2, 4.3, wood("#73502f", 5), 0, 5.1, 0);
  for (const s of [-1, 1]) {
    const roof = box(group, 13.8, 0.18, 2.9, wood("#4c3421", 5), 0, 6.72, s * 1.22);
    roof.rotation.x = s * 0.44;
  }
  for (let i = 0; i < 7; i += 1) box(group, 0.7, 0.55, 0.1, plain("#1a120c"), -5.1 + i * 1.7, 5.35, 2.13);
  box(group, 1.7, 2.3, 0.12, plain("#20160e"), 1.4, 2.6, 2.95);
  for (let i = 0; i < 9; i += 1) box(group, 0.13, 4.1, 0.13, wood("#4c3421", 1), -7 + i * 1.75, 2.3, 3.02 * (1 - Math.abs((-7 + i * 1.75) / 10.5) ** 2.6) ** 0.62);
  const ramp = box(group, 1.7, 0.14, 5.4, wood("#7d5836", 2), 1.4, 0.72, 5.3);
  ramp.rotation.x = 0.27;
  return { group, size: 9, aim: 3.4 };
}

/** The gold-covered chest carried by priests, not Noah's ship. */
function covenant(): Prop {
  const group = new Group();
  box(group, 1.35, 0.75, 0.8, gold(), 0, 0.85, 0);
  box(group, 1.47, 0.09, 0.92, gold(), 0, 1.26, 0);
  for (const s of [-1, 1]) {
    const pole = rod(group, 0.035, 3.4, gold(), 0, 0.68, s * 0.47);
    pole.rotation.z = Math.PI / 2;
    const wing = put(group, sculpt([
      { a: [0, 0, 0], b: [0, 0.2, 0], r: 0.09, r2: 0.06, color: "#fff" },
      { a: [0, 0.3, 0], r: 0.055, color: "#fff", k: 0.03 },
      { a: [-s * 0.03, 0.18, 0], b: [-s * 0.44, 0.42, 0], r: 0.055, r2: 0.022, color: "#fff", k: 0.05 },
    ], 0.018), gold(), s * 0.5, 1.33, 0);
    wing.castShadow = true;
  }
  for (const x of [-1.5, 1.5]) box(group, 0.12, 0.5, 1.1, wood(), x, 0.28, 0);
  return { group, size: 1.4, aim: 1.1 };
}

function writing(material: MeshStandardMaterial, dark: string): MeshStandardMaterial {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = `#${material.color.getHexString()}`;
  pen.fillRect(0, 0, 256, 256);
  pen.fillStyle = dark;
  const next = random(77);
  // Marks only suggest lettering; no real text is imitated.
  for (let y = 26; y < 236; y += 19) for (let x = 24; x < 232; x += 7 + next() * 7) if (next() > 0.13) pen.fillRect(x, y + next() * 2, 2 + next() * 4, 5 + next() * 5);
  material.map = new CanvasTexture(canvas);
  material.color.set("#ffffff");
  return material;
}

function chariot(burning: boolean): Prop {
  const group = new Group();
  const parts = flame(1.5, 18);
  box(group, 1.2, 0.1, 1.15, wood(), -0.6, 0.72, 0);
  const guard = put(group, new CylinderGeometry(0.62, 0.62, 0.85, 26, 1, true, 0, Math.PI), Object.assign(burning ? gold() : bronze(), { side: DoubleSide }), -0.45, 1.18, 0);
  guard.rotation.y = 0;
  for (const s of [-1, 1]) {
    put(group, new TorusGeometry(0.58, 0.055, 10, 40), wood("#4c3220", 1), -0.6, 0.62, s * 0.74);
    for (let i = 0; i < 6; i += 1) {
      const spoke = rod(group, 0.022, 1.1, wood("#4c3220", 1), -0.6, 0.62, s * 0.74);
      spoke.rotation.z = (i / 6) * Math.PI;
    }
    const h = horse();
    h.position.set(1.95, 0, s * 0.48);
    group.add(h);
  }
  const pole = rod(group, 0.045, 2.4, wood(), 0.9, 0.95, 0);
  pole.rotation.z = Math.PI / 2;
  if (burning) {
    parts.group.position.set(-0.9, 0.8, 0);
    group.add(parts.group);
  }
  return { group, size: 2.4, aim: 1.2, tick: burning ? parts.tick : undefined };
}

export function makeProp(id: PropId, seed: number, context: { night: boolean; burning: boolean; leaves: number; flood: boolean; babel: boolean; bush: boolean }): Prop {
  const group = new Group();
  const next = random(seed);
  switch (id) {
    case "ark": return context.flood ? ark() : covenant();
    case "boat": return boat(true);
    case "chariot": return chariot(context.burning);
    case "tree": {
      const tree = makeTree(next() > 0.3 ? "olive" : "cypress", seed, context.leaves);
      tree.scale.setScalar(1.35);
      return { group: tree, size: 2.6, aim: 2.4 };
    }
    case "rainbow": {
      const material = new MeshBasicMaterial({ transparent: true, side: DoubleSide, depthWrite: false, blending: AdditiveBlending, fog: false });
      material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position.xy;");
        shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <color_fragment>", `
float q = (length(vP) - 40.) / 5.; vec3 c = clamp(abs(fract(vec3(.83 - q*.83) + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.);
diffuseColor = vec4(c, smoothstep(0., .25, q) * smoothstep(1., .75, q) * .34 * smoothstep(-2., 14., vP.y));`);
      };
      const arc = new Mesh(new PlaneGeometry(100, 50), material);
      arc.position.y = 25;
      arc.geometry.translate(0, 0, 0);
      const ring = new Mesh(new TorusGeometry(42.5, 2.5, 2, 90, Math.PI), material);
      ring.position.set(0, -4, -75);
      group.add(ring);
      return { group, size: 14, aim: 6 };
    }
    case "tablets": {
      const shape = new Shape();
      shape.moveTo(-0.24, 0);
      shape.lineTo(0.24, 0);
      shape.lineTo(0.24, 0.6);
      shape.absarc(0, 0.6, 0.24, 0, Math.PI, false);
      const base = put(group, sculpt([{ a: [0, 0.2, 0], r: 0, r3: [0.85, 0.5, 0.6], color: "#8a8073" }], 0.06, (x, y, z) => (fbm(x * 3 + 5, y * 3 + z * 2, 4, 6) - 0.45) * 0.3), new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
      base.position.y = -0.1;
      for (const s of [-1, 1]) {
        const slab = put(group, new ExtrudeGeometry(shape, { depth: 0.08, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), writing(stone("#bdb3a1"), "#5d5447"), s * 0.27, 0.56, 0);
        slab.rotation.set(-0.22, s * -0.14, s * -0.03);
      }
      return { group, size: 0.95, aim: 0.95 };
    }
    case "staff": case "sling": case "sword": case "harp": case "crown": case "scroll": case "coin": case "cup": case "bread": case "heart": return small(id, group);
    case "cross": {
      box(group, 0.3, 4.4, 0.26, wood("#58402b", 2), 0, 2.1, 0);
      box(group, 2.5, 0.28, 0.24, wood("#58402b", 2), 0, 3.35, 0.03);
      const mound = put(group, sculpt([{ a: [0, 0, 0], r: 0, r3: [1.4, 0.5, 1.1], color: "#8a7c68" }], 0.09, (x, y, z) => (fbm(x * 2.4 + 5, y * 2 + z * 2.2, 4, 6) - 0.45) * 0.45), new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
      mound.position.y = -0.05;
      return { group, size: 2.4, aim: 2.5 };
    }
    case "star": {
      const core = halo("#fff4cf", 3.4, 1);
      const wide = halo("#ffdf9a", 11, 0.45);
      const beams = [0, Math.PI / 2].map((turn) => {
        const beam = halo("#fff1c4", 1, 0.7);
        beam.scale.set(turn ? 0.45 : 9, turn ? 15 : 0.45, 1);
        return beam;
      });
      const star = new Group();
      star.add(core, wide, ...beams);
      star.position.set(0, 17, -34);
      group.add(star);
      return { group, size: 9, aim: 9, tick: (time) => star.scale.setScalar(1 + Math.sin(time * 1.6) * 0.07) };
    }
    case "manger": {
      for (const s of [-1, 1]) {
        const side = box(group, 1.15, 0.08, 0.46, wood("#6b4a2e", 1), 0, 0.56, s * 0.2);
        side.rotation.x = s * -0.85;
        for (const x of [-0.45, 0.45]) {
          const leg = box(group, 0.07, 0.95, 0.07, wood("#5a3d25", 1), x, 0.4, s * 0.17);
          leg.rotation.x = s * -0.5;
        }
      }
      const straw = plain("#c7a04d", 1);
      for (let i = 0; i < 90; i += 1) {
        const blade = box(group, 0.3, 0.008, 0.012, straw, (next() - 0.5) * 0.95, 0.66 + next() * 0.1, (next() - 0.5) * 0.4);
        blade.rotation.set(next(), next() * 6, (next() - 0.5) * 0.8);
      }
      const child = put(group, sculpt([
        { a: [-0.2, 0.81, 0], b: [0.24, 0.79, 0], r: 0.105, r2: 0.07, color: "#efe6d0" },
        { a: [-0.35, 0.86, 0], r: 0.075, color: "#c08c66", k: 0.01 },
        { a: [-0.375, 0.875, 0], r: 0, r3: [0.085, 0.09, 0.092], color: "#efe6d0", k: 0.01 },
      ], 0.017), new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
      child.position.y = -0.04;
      const glow = new PointLight("#ffd9a0", 1.3, 5, 1.8);
      glow.position.set(0, 1.35, 0.3);
      group.add(glow);
      return { group, size: 0.9, aim: 0.75 };
    }
    case "fire": {
      if (context.bush) {
        const shrub = makeTree("olive", seed, Math.round(context.leaves * 0.7));
        // Small enough for the flames to stand clear of the leaves, which they never burn.
        shrub.scale.setScalar(0.62);
        shrub.position.y = -0.4;
        group.add(shrub);
        const fires = [[0, 0.5, 1.3, 1.1], [0.85, 0.65, 1.05, 0.9], [-0.85, 0.7, 1.05, 0.95], [0.15, 1.4, 0.5, 1.5], [-0.65, 1.25, 0.6, 1.2], [0.85, 1.2, 0.4, 1.15]].map(([x, y, z, s], i) => {
          const f = flame(s, i ? 5 : 22);
          f.group.position.set(x, y, z);
          group.add(f.group);
          return f;
        });
        return { group, size: 1.7, aim: 1.3, tick: (time) => fires.forEach((f, i) => f.tick(time + i)) };
      }
      for (let i = 0; i < 7; i += 1) {
        const log = rod(group, 0.07, 1.1, wood("#3a2719", 1), 0, 0.13, 0);
        log.rotation.set(Math.PI / 2 - 0.22, 0, (i / 7) * 6.283);
      }
      for (let i = 0; i < 11; i += 1) {
        const rock = put(group, new SphereGeometry(0.13, 10, 8), stone("#6f675c"), Math.cos((i / 11) * 6.283) * 0.68, 0.05, Math.sin((i / 11) * 6.283) * 0.68);
        rock.scale.y = 0.7;
      }
      const fire = flame(1.25, 26);
      fire.group.position.y = 0.16;
      group.add(fire.group);
      return { group, size: 1.1, aim: 0.7, tick: fire.tick };
    }
    case "well": {
      for (let row = 0; row < 4; row += 1)
        for (let i = 0; i < 14; i += 1) {
          const a = ((i + (row % 2) * 0.5) / 14) * 6.283;
          const block = box(group, 0.41, 0.2, 0.24, stone(row % 2 ? "#a4957c" : "#978970", 1), Math.sin(a) * 0.86, 0.1 + row * 0.205, Math.cos(a) * 0.86);
          block.rotation.y = a;
        }
      const water = put(group, new CylinderGeometry(0.74, 0.74, 0.02, 32), plain("#0e2a33", 0.06, 0.2), 0, 0.5, 0);
      water.castShadow = false;
      for (const s of [-1, 1]) rod(group, 0.055, 2.3, wood("#5b3f28", 1), s * 0.95, 1.1, 0);
      const beam = rod(group, 0.05, 2.1, wood("#5b3f28", 1), 0, 2.15, 0);
      beam.rotation.z = Math.PI / 2;
      rod(group, 0.012, 1.1, plain("#8d7446"), 0, 1.6, 0);
      pot(group, 0.5, 0, 0, "#8f5a38", 0.78);
      pot(group, 0.95, 1.35, 0.55);
      return { group, size: 1.4, aim: 0.9 };
    }
    case "wall": {
      if (context.babel) {
        // A stepped brick tower, still being built.
        const brick = surface("brick", "#b4895a", 5, { relief: 1.4 });
        for (let i = 0; i < 7; i += 1) {
          const w = 15 - i * 1.95;
          box(group, w, 2.5, w, brick, 0, 1.2 + i * 2.5, -9);
          for (let k = 0; k < 6; k += 1) box(group, 0.7, 1.3, 0.12, plain("#3a2617"), -w * 0.4 + k * w * 0.16, 1.2 + i * 2.5, -9 + w / 2 + 0.02);
        }
        const ramp = box(group, 2.4, 0.4, 13, brick, 0, 2.1, 2.2);
        ramp.rotation.x = 0.38;
        for (const s of [-1, 1]) rod(group, 0.09, 5, wood(), s * 1.4, 19, -9);
        const crane = rod(group, 0.08, 5, wood(), 0.6, 21, -9);
        crane.rotation.z = 1.1;
        return { group, size: 8, aim: 7 };
      }
      const material = surface("brick", "#bda37a", 3, { relief: 1.3 });
      box(group, 15, 4.6, 1.3, material, 0, 2.2, 0);
      for (let i = 0; i < 13; i += 1) box(group, 0.62, 0.6, 1.3, material, -7.2 + i * 1.2, 4.8, 0);
      for (const x of [-7.6, 7.6]) {
        const tower = surface("brick", "#b59a70", 2.4, { relief: 1.3 });
        box(group, 2.7, 6.6, 2.7, tower, x, 3.2, 0);
        for (let i = 0; i < 4; i += 1) box(group, 0.45, 0.55, 2.7, tower, x - 1.1 + i * 0.74, 6.75, 0);
      }
      const gate = new Shape();
      gate.moveTo(-0.95, 0);
      gate.lineTo(0.95, 0);
      gate.lineTo(0.95, 1.9);
      gate.absarc(0, 1.9, 0.95, 0, Math.PI, false);
      put(group, new ExtrudeGeometry(gate, { depth: 0.05, bevelEnabled: false }), wood("#3d2918", 0.7), 0, 0, 0.66);
      return { group, size: 6, aim: 2.6 };
    }
    case "lamp": {
      const y = table(group);
      const dish = put(group, sculpt([{ a: [0, 0.04, 0], r: 0, r3: [0.14, 0.055, 0.12], color: "#a5653c" }, { a: [0.1, 0.05, 0], b: [0.22, 0.075, 0], r: 0.04, r2: 0.022, color: "#a5653c" }, { a: [-0.13, 0.06, 0], b: [-0.2, 0.08, 0], r: 0.018, color: "#a5653c" }], 0.012), new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
      dish.position.y = y;
      const fire = flame(0.2, 9);
      fire.group.position.set(0.225, y + 0.09, 0);
      group.add(fire.group);
      pot(group, 0.42, -0.45, 0.05, "#94573a", y);
      return { group, size: 0.8, aim: 0.85, tick: fire.tick };
    }
    case "net": {
      for (const x of [-1.1, 1.1]) rod(group, 0.05, 1.9, wood("#6b4a2e", 1), x, 0.9, 0);
      const cords = plain("#a9946b", 1);
      for (let i = 0; i <= 15; i += 1) {
        const x = -1.1 + (i / 15) * 2.2;
        put(group, new TubeGeometry(new CatmullRomCurve3([0, 0.33, 0.66, 1].map((t) => new Vector3(x + Math.sin(t * 5 + i) * 0.03, 1.75 - Math.sin((i / 15) * Math.PI) * 0.35 - t * 1.25, t * t * 0.55))), 10, 0.0085, 5), cords);
      }
      for (let j = 0; j <= 9; j += 1) {
        const t = j / 9;
        put(group, new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new Vector3(-1.1 + (i / 8) * 2.2, 1.75 - Math.sin((i / 8) * Math.PI) * 0.35 - t * 1.25, t * t * 0.55))), 20, 0.0085, 5), cords);
      }
      return { group, size: 1.3, aim: 1.1 };
    }
    case "ladder": {
      const glow = new MeshStandardMaterial({ color: "#ffe9b8", emissive: "#ffd98c", emissiveIntensity: 1.5, roughness: 0.6 });
      const stairs = new Group();
      for (let i = 0; i < 46; i += 1) {
        const step = box(stairs, 2.7 - i * 0.028, 0.14, 0.55, glow, 0, i * 0.42, -i * 0.5);
        step.castShadow = false;
      }
      stairs.position.set(0, 0.05, -2);
      group.add(stairs);
      const top = halo("#fff1cc", 19, 0.75);
      top.position.set(0, 19, -25);
      group.add(top);
      return { group, size: 6, aim: 4.2 };
    }
    case "cloud": {
      const puffs = Array.from({ length: 26 }, () => {
        const puff = halo(context.night ? "#8fa3d6" : "#fff3d8", 3.2 + next() * 3.6, 0.13 + next() * 0.08);
        (puff.material as SpriteMaterial).blending = 1;
        puff.position.set((next() - 0.5) * 7, 5.4 + (next() - 0.5) * 2.2, -5 + (next() - 0.5) * 3);
        group.add(puff);
        return puff;
      });
      return { group, size: 4.5, aim: 4.4, tick: (time) => puffs.forEach((puff, i) => { puff.position.x += Math.sin(time * 0.3 + i) * 0.0018; }) };
    }
    case "throne": {
      const marble = stone("#d9cfba", 2);
      [3.1, 2.4, 1.75].forEach((w, i) => box(group, w, 0.22, w * 0.8, marble, 0, 0.11 + i * 0.22, 0));
      box(group, 1.15, 0.62, 0.9, gold(), 0, 0.97, 0);
      box(group, 1.02, 0.12, 0.8, linen("#7a1f2e"), 0, 1.34, 0.03);
      box(group, 1.15, 2.1, 0.16, gold(), 0, 2.1, -0.42);
      box(group, 0.9, 1.5, 0.05, linen("#7a1f2e"), 0, 2.05, -0.32);
      for (const s of [-1, 1]) {
        box(group, 0.15, 0.5, 0.92, gold(), s * 0.55, 1.53, 0);
        put(group, new SphereGeometry(0.13, 20, 16), gold(), s * 0.55, 3.25, -0.42);
      }
      return { group, size: 2, aim: 1.8 };
    }
    case "stone": {
      const slabs = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
      [[0, 0.3, 0.75], [0.1, 0.85, 0.56], [-0.04, 1.28, 0.42]].forEach(([x, y, r], i) => {
        const s = put(group, sculpt([{ a: [0, 0, 0], r: 0, r3: [r, r * 0.52, r * 0.85], color: i % 2 ? "#978b78" : "#a2967f" }], r * 0.085, (a, b, c) => (fbm(a * 3 + i * 5 + 7, b * 3 + c * 2.7 + 9, 4, 8) - 0.45) * r * 0.42), slabs, x, y, 0);
        s.rotation.y = i * 1.3;
      });
      return { group, size: 1.1, aim: 0.8 };
    }
    case "altar": {
      const blocks = [stone("#9b8f7b", 1), stone("#a89a83", 1), stone("#8d816e", 1)];
      for (let row = 0; row < 4; row += 1)
        for (let i = 0; i < 4; i += 1)
          for (let d = 0; d < 2; d += 1) box(group, 0.5 + next() * 0.06, 0.29, 0.6, blocks[Math.floor(next() * 3)], -0.8 + i * 0.53 + (row % 2) * 0.04, 0.15 + row * 0.295, -0.32 + d * 0.62).rotation.y = (next() - 0.5) * 0.09;
      for (let i = 0; i < 5; i += 1) {
        const log = rod(group, 0.07, 1.4, wood("#4a3120", 1), 0, 1.27 + (i % 2) * 0.1, -0.35 + i * 0.17);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = (next() - 0.5) * 0.5;
      }
      const fire = flame(0.85, 15);
      fire.group.position.y = 1.35;
      group.add(fire.group);
      return { group, size: 1.5, aim: 1.2, tick: fire.tick };
    }
    case "tent": {
      const hide = linen("#5b4636");
      const geometry = new PlaneGeometry(6.6, 5.4, 44, 34);
      const position = geometry.attributes.position as BufferAttribute;
      for (let i = 0; i < position.count; i += 1) {
        const x = position.getX(i);
        const z = position.getY(i);
        const peak = [-2, 0, 2].reduce((h, p, k) => Math.max(h, (k === 1 ? 2.75 : 2.3) - Math.abs(x - p) * 0.4), 0);
        const drop = Math.max(0, Math.abs(z) - 0.1) / 2.7;
        position.setXYZ(i, x * 1.02, Math.max(0.02, peak * (1 - (z > 0 ? drop * 0.42 : drop ** 1.15)) - Math.sin(Math.abs(z) * 1.1) * 0.12), z);
      }
      geometry.computeVertexNormals();
      put(group, geometry, hide);
      for (const x of [-2, 0, 2]) {
        rod(group, 0.05, x ? 2.25 : 2.7, wood("#5b3f28", 1), x, x ? 1.12 : 1.35, 0);
        rod(group, 0.04, 1.6, wood("#5b3f28", 1), x, 0.75, 2.62);
      }
      const rug = box(group, 3.6, 0.03, 2, linen("#8a3b34"), 0, 0.03, 0.9);
      rug.castShadow = false;
      const lamp = new PointLight("#ffbb70", context.night ? 12 : 2.5, 8, 1.7);
      lamp.position.set(0, 1.6, 0.3);
      group.add(lamp);
      pot(group, 0.75, 1.5, 1.1);
      return { group, size: 3.2, aim: 1.3 };
    }
    case "dove": case "raven": {
      const count = id === "dove" ? 3 : 4;
      const flock = Array.from({ length: count }, (_, i) => {
        const b = bird(id === "dove" ? "#f3f0e8" : "#15151a");
        b.group.scale.setScalar(0.95 - i * 0.1);
        group.add(b.group);
        return b;
      });
      return {
        group, size: 1.4, aim: 3,
        tick: (time) => flock.forEach((b, i) => {
          const a = time * (0.34 + i * 0.05) + i * 2.1;
          const r = 3.4 + i * 1.1;
          b.group.position.set(Math.cos(a) * r, 3.4 + i * 0.55 + Math.sin(time * 0.8 + i) * 0.35, Math.sin(a) * r * 0.75);
          b.group.rotation.set(0.24, -a - Math.PI / 2, 0);
          b.tick(time + i * 0.9);
        }),
      };
    }
    case "sheep": {
      const spots = [[0, 0, 0.3], [1.1, -0.9, 2.2], [-1.2, -0.6, -0.5], [0.6, -2.2, 1.2], [-0.8, -2.3, 3.6], [2.1, -2.1, 5.1], [-2.3, -1.9, 2.7]];
      const flock = spots.map(([x, z, turn], i) => {
        const s = sheep();
        s.position.set(x, 0, z);
        s.rotation.y = turn;
        s.scale.setScalar(i === 2 ? 0.68 : 0.95 + next() * 0.14);
        group.add(s);
        return s;
      });
      return { group, size: 1.6, aim: 0.55, tick: (time) => flock.forEach((s, i) => { s.rotation.z = Math.sin(time * 0.5 + i * 2) * 0.018; s.position.y = Math.abs(Math.sin(time * 0.4 + i)) * 0.012; }) };
    }
    case "lion": {
      group.add(lion());
      const mate = lion();
      mate.position.set(-1.9, 0, -1.3);
      mate.rotation.y = 0.7;
      group.add(mate);
      return { group, size: 1.5, aim: 0.85 };
    }
    case "donkey": group.add(donkey()); return { group, size: 1.3, aim: 1 };
    case "camel": [0, 1, 2].forEach((i) => { const c = camel(); c.position.set(-i * 2.6, 0, -i * 1.5); c.rotation.y = 0.12 * i; group.add(c); }); return { group, size: 2.3, aim: 1.6 };
    case "bull": { const b = bull(); const base = box(group, 2.7, 0.5, 1.3, stone(), 0, 0.25, 0); base.receiveShadow = true; b.position.y = 0.5; group.add(b); return { group, size: 1.8, aim: 1.4 }; }
    case "fish": {
      const make = () => sculpt([
        { a: [0, 0, 0], r: 0, r3: [0.24, 0.092, 0.05], color: "#9fb0b8" },
        { a: [0, -0.035, 0], r: 0, r3: [0.2, 0.06, 0.045], color: "#e4e3d8", k: 0.03 },
        { a: [-0.22, 0, 0], b: [-0.34, 0.075, 0], r: 0.028, r2: 0.012, color: "#71848e", k: 0.03 },
        { a: [-0.22, 0, 0], b: [-0.34, -0.075, 0], r: 0.028, r2: 0.012, color: "#71848e", k: 0.03 },
        { a: [0.02, 0.08, 0], b: [-0.08, 0.12, 0], r: 0.018, r2: 0.008, color: "#71848e", k: 0.03 },
      ], 0.013);
      const basket = turned(group, [[0.001, 0], [0.5, 0.01], [0.62, 0.32], [0.66, 0.36], [0.6, 0.34], [0.5, 0.08]], surface("cloth", "#9a7540", 5, { relief: 2 }));
      basket.receiveShadow = true;
      const geometry = make();
      const skin = new MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35 });
      for (let i = 0; i < 13; i += 1) {
        const f = put(group, geometry, skin, (next() - 0.5) * 0.6, 0.24 + i * 0.018, (next() - 0.5) * 0.6);
        f.rotation.set(Math.PI / 2 + (next() - 0.5) * 0.7, (next() - 0.5) * 0.6, next() * 6.283);
      }
      return { group, size: 0.8, aim: 0.3 };
    }
    case "serpent": {
      const curve = new CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => new Vector3(-1.1 + i * 0.13, 0.05 + (i > 11 ? (i - 11) ** 1.5 * 0.065 : 0), Math.sin(i * 0.95) * 0.27)));
      const geometry = new TubeGeometry(curve, 150, 0.05, 14);
      put(group, geometry, surface("brick", "#5f6d35", 9, { rough: 0.45, relief: 0.9 }));
      const tip = curve.getPointAt(1);
      const head = put(group, new SphereGeometry(0.075, 20, 14), surface("cloth", "#5a6732", 2, { rough: 0.45 }), tip.x + 0.03, tip.y + 0.01, tip.z);
      head.scale.set(1.4, 0.68, 0.95);
      return { group, size: 0.95, aim: 0.25 };
    }
    case "wheat": {
      const straw = plain("#c99b43", 1);
      for (const [x, z] of [[0, 0], [1.1, -0.5], [-0.9, -0.8]]) {
        for (let i = 0; i < 46; i += 1) {
          const a = next() * 6.283;
          const lean = 0.08 + next() * 0.16;
          const stalk = rod(group, 0.009, 1.25, straw, x + Math.cos(a) * 0.08, 0.62, z + Math.sin(a) * 0.08);
          stalk.rotation.set(Math.sin(a) * lean, 0, -Math.cos(a) * lean);
          const ear = put(group, new SphereGeometry(0.026, 6, 5), straw, x + Math.cos(a) * (0.08 + lean * 0.68), 1.24, z + Math.sin(a) * (0.08 + lean * 0.68));
          ear.scale.y = 3;
        }
        const band = put(group, new TorusGeometry(0.115, 0.024, 8, 24), plain("#8b6a34"), x, 0.6, z);
        band.rotation.x = Math.PI / 2;
      }
      return { group, size: 1.2, aim: 0.8 };
    }
    case "jar": {
      [[0, 0, 1.45, "#a8633f"], [0.75, 0.2, 1.15, "#96583a"], [-0.72, 0.1, 1.25, "#b0714a"], [0.35, -0.6, 1.35, "#9b5f3f"], [-0.35, -0.66, 1.1, "#a8633f"], [1.25, -0.42, 1, "#8f5236"]].forEach(([x, z, s, c]) => pot(group, s as number, x as number, z as number, c as string));
      return { group, size: 1.1, aim: 0.55 };
    }
  }
}

/** Hand-held things rest on a table or stone so a close-up can show them. */
function small(id: PropId, group: Group): Prop {
  const y = table(group);
  const cloth = box(group, 0.95, 0.012, 0.9, linen(id === "crown" || id === "sword" ? "#5e1f2c" : "#d5c5a3"), 0, y + 0.004, 0);
  cloth.castShadow = false;
  const aim = 0.85;
  if (id === "crown") {
    const metal = Object.assign(gold(), { side: DoubleSide });
    put(group, new CylinderGeometry(0.2, 0.18, 0.1, 40, 1, true), metal, 0, y + 0.07, 0);
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * 6.283;
      put(group, new ConeGeometry(0.036, 0.13, 4), gold(), Math.sin(a) * 0.198, y + 0.18, Math.cos(a) * 0.198);
      put(group, new SphereGeometry(0.019, 12, 10), plain(i % 2 ? "#8c1c2c" : "#1f4f8f", 0.08, 0.1), Math.sin(a) * 0.198, y + 0.07, Math.cos(a) * 0.198);
    }
  } else if (id === "scroll") {
    const parchment = writing(Object.assign(plain("#dcc594", 0.95), { side: DoubleSide }), "#5b4326");
    const sheet = put(group, new PlaneGeometry(0.72, 0.42, 20, 1), parchment, 0, y + 0.03, 0.02);
    sheet.rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) {
      const roll = rod(group, 0.045, 0.44, plain("#d2b880", 0.95), s * 0.39, y + 0.055, 0.02);
      roll.rotation.x = Math.PI / 2;
      const stick = rod(group, 0.016, 0.62, wood("#53361f", 1), s * 0.39, y + 0.055, 0.02);
      stick.rotation.x = Math.PI / 2;
    }
  } else if (id === "coin") {
    const next = random(5);
    const metal = plain("#c9b98d", 0.32, 0.95);
    for (let i = 0; i < 34; i += 1) {
      const r = next() ** 0.6 * 0.24;
      const a = next() * 6.283;
      const coin = put(group, new CylinderGeometry(0.036, 0.036, 0.008, 20), metal, Math.cos(a) * r, y + 0.015 + (0.24 - r) * next() * 0.28, Math.sin(a) * r);
      coin.rotation.set((next() - 0.5) * 0.8, 0, (next() - 0.5) * 0.8);
    }
    put(group, sculpt([{ a: [-0.3, 0.09, -0.12], r: 0, r3: [0.12, 0.1, 0.1], color: "#6b4c30" }, { a: [-0.3, 0.17, -0.12], b: [-0.3, 0.24, -0.12], r: 0.03, r2: 0.055, color: "#6b4c30" }], 0.014), new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0, y, 0);
  } else if (id === "cup" || id === "bread") {
    turned(group, [[0.001, 0], [0.09, 0.005], [0.03, 0.03], [0.026, 0.12], [0.085, 0.17], [0.105, 0.29], [0.096, 0.285], [0.074, 0.18]], id === "cup" ? plain("#b9a27a", 0.35, 0.85) : surface("stone", "#9a5a3a", 1), id === "cup" ? 0 : 0.42, y, 0);
    const wine = put(group, new CylinderGeometry(0.095, 0.095, 0.006, 28), plain("#4a0d18", 0.08), id === "cup" ? 0 : 0.42, y + 0.255, 0);
    wine.castShadow = false;
    loaf(group, -0.28, y + 0.05, 0.08, 0.3);
    if (id === "bread") {
      loaf(group, 0, y + 0.05, -0.12, 1.2);
      loaf(group, -0.13, y + 0.15, 0, 2.1);
      loaf(group, 0.12, y + 0.05, 0.16, 2.8);
    }
  } else if (id === "sword" || id === "sling") {
    const steel = plain("#b8bcc2", 0.2, 1);
    const blade = box(group, 0.72, 0.012, 0.055, steel, 0.08, y + 0.03, 0);
    blade.rotation.y = 0.18;
    const hilt = rod(group, 0.018, 0.16, bronze(), -0.36, y + 0.035, 0.08);
    hilt.rotation.set(0, 0.18, Math.PI / 2);
    if (id === "sling") {
      blade.visible = false;
      hilt.visible = false;
      put(group, new TubeGeometry(new CatmullRomCurve3([[-0.5, 0.1], [-0.2, -0.12], [0.02, 0.02], [0.25, -0.1], [0.5, 0.14]].map(([x, z]) => new Vector3(x, y + 0.022, z))), 60, 0.011, 7), plain("#6b4526", 0.9));
      for (let i = 0; i < 5; i += 1) put(group, new SphereGeometry(0.042, 18, 14), surface("stone", "#a9a195", 1, { rough: 0.5, relief: 0.2 }), -0.16 + i * 0.09, y + 0.038, 0.17 + (i % 2) * 0.07).scale.set(1.25, 0.78, 1);
    }
  } else if (id === "harp") {
    const frame = new CatmullRomCurve3([[-0.2, 0], [-0.31, 0.32], [-0.23, 0.62], [0, 0.55], [0.23, 0.62], [0.31, 0.32], [0.2, 0], [0, -0.02]].map(([a, b]) => new Vector3(a, y + 0.06 + b, 0)), true);
    put(group, new TubeGeometry(frame, 90, 0.025, 10, true), wood("#7a4d28", 1));
    for (let i = 0; i < 9; i += 1) rod(group, 0.0026, 0.5, plain("#e8dcb8", 0.4), -0.16 + i * 0.04, y + 0.32, 0);
  } else if (id === "staff") {
    const staff = rod(group, 0.024, 2, wood("#6a4829", 1), 0.32, 0.98, 0.5, 0.019);
    staff.rotation.z = -0.24;
    pot(group, 0.4, -0.25, 0, "#94573a", y);
  } else {
    const light = halo("#ffcf8a", 1.5, 0.5);
    light.position.y = y + 0.32;
    group.add(light);
    const glow = new PointLight("#ffc77d", 7, 6, 1.8);
    glow.position.y = y + 0.5;
    group.add(glow);
    loaf(group, -0.16, y + 0.05, 0.03, 0.4);
    pot(group, 0.36, 0.2, 0, "#a8633f", y);
  }
  return { group, size: 0.72, aim };
}
