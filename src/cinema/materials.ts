import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping, RGBAFormat, type Texture } from "three";

/** Repeatable pseudo-random numbers, so a story always looks the same. */
export function random(seed: number): () => number {
  let value = (seed >>> 0) || 1;
  return () => {
    value = Math.imul(value ^ (value >>> 15), 2246822519) + 0x9e3779b9;
    const x = Math.imul(value ^ (value >>> 13), 3266489917);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };
}

function lattice(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in 0..1; `wrap` makes it tile. */
export function noise(x: number, y: number, seed = 1, wrap = 0): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const w = (v: number) => (wrap ? ((v % wrap) + wrap) % wrap : v);
  const a = lattice(w(x0), w(y0), seed);
  const b = lattice(w(x0 + 1), w(y0), seed);
  const c = lattice(w(x0), w(y0 + 1), seed);
  const d = lattice(w(x0 + 1), w(y0 + 1), seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export function fbm(x: number, y: number, octaves: number, seed = 1, wrap = 0): number {
  let total = 0;
  let amplitude = 0.5;
  let scale = 1;
  for (let i = 0; i < octaves; i += 1) {
    total += amplitude * noise(x * scale, y * scale, seed + i, wrap * scale);
    amplitude *= 0.5;
    scale *= 2;
  }
  return total;
}

const cache = new Map<string, Texture>();

/** Tiling surface relief made from a height function. */
function relief(name: string, size: number, strength: number, height: (u: number, v: number) => number): Texture {
  const known = cache.get(name);
  if (known) return known;
  const field = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) field[y * size + x] = height(x / size, y / size);
  const data = new Uint8Array(size * size * 4);
  const get = (x: number, y: number) => field[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const dx = (get(x - 1, y) - get(x + 1, y)) * strength;
      const dy = (get(x, y - 1) - get(x, y + 1)) * strength;
      const length = Math.hypot(dx, dy, 1);
      data.set([(dx / length) * 127 + 128, (dy / length) * 127 + 128, (1 / length) * 127 + 128, 255], (y * size + x) * 4);
    }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  cache.set(name, texture);
  return texture;
}

export const RELIEF = {
  ground: () => relief("ground", 256, 5, (u, v) => fbm(u * 8, v * 8, 5, 11, 8)),
  stone: () => relief("stone", 256, 6, (u, v) => fbm(u * 6, v * 6, 5, 23, 6) + Math.abs(fbm(u * 4, v * 4, 3, 5, 4) - 0.44) * 0.7),
  water: () => relief("water", 256, 4.5, (u, v) => fbm(u * 6, v * 6, 4, 31, 6)),
  cloth: () => relief("cloth", 128, 0.9, (u, v) => (Math.sin(u * Math.PI * 64) * Math.sin(v * Math.PI * 64) + 1) * 0.5 + noise(u * 8, v * 8, 3, 8) * 0.8),
  wood: () => relief("wood", 256, 3, (u, v) => fbm(u * 24, v * 2, 4, 41, 0) + (Math.abs(((u * 4) % 1) - 0.5) > 0.47 ? -0.6 : 0)),
  brick: () =>
    relief("brick", 256, 4, (u, v) => {
      const row = Math.floor(v * 8);
      const x = (u * 4 + (row % 2) * 0.5) % 1;
      const y = (v * 8) % 1;
      const joint = Math.min(x, 1 - x) < 0.025 || Math.min(y, 1 - y) < 0.05;
      return (joint ? 0 : 0.8) + fbm(u * 16, v * 16, 3, 7, 16) * 0.5;
    }),
} as const;

export function surface(kind: keyof typeof RELIEF, color: string, repeat = 1, options: { rough?: number; metal?: number; relief?: number } = {}): MeshStandardMaterial {
  const map = RELIEF[kind]().clone();
  map.repeat.set(repeat, repeat);
  map.needsUpdate = true;
  const material = new MeshStandardMaterial({ color, roughness: options.rough ?? 0.92, metalness: options.metal ?? 0, normalMap: map });
  material.normalScale.setScalar(options.relief ?? 0.8);
  return material;
}

export function plain(color: string, rough = 0.85, metal = 0): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: rough, metalness: metal });
}

export const gold = () => new MeshStandardMaterial({ color: "#e0a83c", roughness: 0.28, metalness: 1 });
export const bronze = () => new MeshStandardMaterial({ color: "#a06a35", roughness: 0.4, metalness: 0.9 });
