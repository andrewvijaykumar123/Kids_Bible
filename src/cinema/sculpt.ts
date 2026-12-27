import { BufferGeometry, Color, Float32BufferAttribute } from "three";

export type P3 = readonly [number, number, number];

/** A soft shape: a tapered capsule (`b`) or an ellipsoid (`r3`), blended with its neighbours. */
export interface Blob {
  a: P3;
  b?: P3;
  r: number;
  r2?: number;
  r3?: P3;
  color: string;
  /** Blend width; larger melts shapes together. */
  k?: number;
  carve?: boolean;
}

function distance(blob: Blob, x: number, y: number, z: number): number {
  const px = x - blob.a[0];
  const py = y - blob.a[1];
  const pz = z - blob.a[2];
  if (blob.r3) {
    const [rx, ry, rz] = blob.r3;
    const k0 = Math.hypot(px / rx, py / ry, pz / rz);
    const k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
    return k1 === 0 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  }
  if (!blob.b) return Math.hypot(px, py, pz) - blob.r;
  const bx = blob.b[0] - blob.a[0];
  const by = blob.b[1] - blob.a[1];
  const bz = blob.b[2] - blob.a[2];
  const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (blob.r + ((blob.r2 ?? blob.r) - blob.r) * t);
}

/** Turns blended shapes into one smooth organic mesh (naive surface nets). */
export function sculpt(blobs: readonly Blob[], cell: number, rough?: (x: number, y: number, z: number) => number): BufferGeometry {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const blob of blobs) {
    if (blob.carve) continue;
    for (let i = 0; i < 3; i += 1) {
      const r = blob.r3 ? blob.r3[i] : Math.max(blob.r, blob.r2 ?? 0);
      lo[i] = Math.min(lo[i], blob.a[i] - r, (blob.b ?? blob.a)[i] - r);
      hi[i] = Math.max(hi[i], blob.a[i] + r, (blob.b ?? blob.a)[i] + r);
    }
  }
  const pad = cell * 3;
  const [X, Y, Z] = lo.map((value, i) => Math.ceil((hi[i] - value + pad * 2) / cell) + 1);
  const at = (x: number, y: number, z: number) => x + X * (y + Y * z);
  const field = new Float32Array(X * Y * Z);
  const colors = blobs.map((blob) => new Color(blob.color));

  const evaluate = (x: number, y: number, z: number) => {
    let d = 1e3;
    for (const blob of blobs) {
      const e = distance(blob, x, y, z);
      const k = blob.k ?? 0.02;
      if (blob.carve) {
        const h = Math.max(0, Math.min(1, 0.5 - (0.5 * (d + e)) / k));
        d = d + (-e - d) * h + k * h * (1 - h);
      } else {
        const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (e - d)) / k));
        d = e + (d - e) * h - k * h * (1 - h);
      }
    }
    return rough ? d + rough(x, y, z) : d;
  };

  for (let z = 0; z < Z; z += 1)
    for (let y = 0; y < Y; y += 1)
      for (let x = 0; x < X; x += 1)
        field[at(x, y, z)] = evaluate(lo[0] - pad + x * cell, lo[1] - pad + y * cell, lo[2] - pad + z * cell);

  const index = new Int32Array(X * Y * Z).fill(-1);
  const position: number[] = [];
  const color: number[] = [];
  const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1]);
  for (let z = 0; z < Z - 1; z += 1)
    for (let y = 0; y < Y - 1; y += 1)
      for (let x = 0; x < X - 1; x += 1) {
        const v = corner.map(([i, j, k]) => field[at(x + i, y + j, z + k)]);
        const inside = v.filter((value) => value < 0).length;
        if (inside === 0 || inside === 8) continue;
        let n = 0;
        const sum = [0, 0, 0];
        for (let a = 0; a < 8; a += 1)
          for (let axis = 0; axis < 3; axis += 1) {
            const b = a | (1 << axis);
            if (b === a || v[a] < 0 === v[b] < 0) continue;
            const t = v[a] / (v[a] - v[b]);
            for (let i = 0; i < 3; i += 1) sum[i] += corner[a][i] + (corner[b][i] - corner[a][i]) * t;
            n += 1;
          }
        const p = [x, y, z].map((value, i) => lo[i] - pad + (value + sum[i] / n) * cell);
        index[at(x, y, z)] = position.length / 3;
        position.push(p[0], p[1], p[2]);
        let nearest = 0;
        let best = Infinity;
        blobs.forEach((blob, i) => {
          const d = blob.carve ? Infinity : distance(blob, p[0], p[1], p[2]);
          if (d < best) {
            best = d;
            nearest = i;
          }
        });
        color.push(colors[nearest].r, colors[nearest].g, colors[nearest].b);
      }

  const faces: number[] = [];
  const quad = (inside: boolean, a: number, b: number, c: number, d: number) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (inside) faces.push(a, b, c, a, c, d);
    else faces.push(a, c, b, a, d, c);
  };
  for (let z = 1; z < Z - 1; z += 1)
    for (let y = 1; y < Y - 1; y += 1)
      for (let x = 1; x < X - 1; x += 1) {
        const here = field[at(x, y, z)] < 0;
        const cellAt = (i: number, j: number, k: number) => index[at(x + i, y + j, z + k)];
        if (here !== field[at(x + 1, y, z)] < 0) quad(here, cellAt(0, -1, -1), cellAt(0, 0, -1), cellAt(0, 0, 0), cellAt(0, -1, 0));
        if (here !== field[at(x, y + 1, z)] < 0) quad(here, cellAt(-1, 0, -1), cellAt(-1, 0, 0), cellAt(0, 0, 0), cellAt(0, 0, -1));
        if (here !== field[at(x, y, z + 1)] < 0) quad(here, cellAt(-1, -1, 0), cellAt(0, -1, 0), cellAt(0, 0, 0), cellAt(-1, 0, 0));
      }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(color, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}
