import { BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from "three";
import { noise, random } from "./materials";
import { sculpt, type Blob, type P3 } from "./sculpt";

const COAT = "#c2935a";
const PALE = "#e2c9a0";
const HEAD: P3 = [0.8, 1.06, 0];

/** Breaks up flat colour so the coat reads as short fur. */
function mottle(geometry: BufferGeometry): BufferGeometry {
  const at = geometry.attributes.position;
  const color = geometry.attributes.color as BufferAttribute;
  for (let i = 0; i < at.count; i += 1) {
    const shade = 0.88 + noise(at.getX(i) * 9 + at.getZ(i) * 21, at.getY(i) * 26, 5) * 0.24;
    color.setXYZ(i, color.getX(i) * shade, color.getY(i) * shade, color.getZ(i) * shade);
  }
  return geometry;
}

function bodyBlobs(): Blob[] {
  const sides = [-1, 1].flatMap((s): Blob[] => [
    { a: [0.4, 0.68, s * 0.13], r: 0, r3: [0.16, 0.25, 0.1], color: COAT, k: 0.09 },
    { a: [0.4, 0.55, s * 0.15], b: [0.37, 0.32, s * 0.15], r: 0.092, r2: 0.064, color: COAT, k: 0.06 },
    { a: [0.37, 0.32, s * 0.15], b: [0.4, 0.08, s * 0.15], r: 0.062, r2: 0.054, color: COAT, k: 0.04 },
    { a: [0.46, 0.055, s * 0.15], r: 0, r3: [0.115, 0.055, 0.08], color: COAT, k: 0.03 },
    { a: [-0.5, 0.62, s * 0.13], r: 0, r3: [0.21, 0.25, 0.11], color: COAT, k: 0.09 },
    { a: [-0.42, 0.46, s * 0.15], b: [-0.62, 0.3, s * 0.15], r: 0.098, r2: 0.05, color: COAT, k: 0.05 },
    { a: [-0.62, 0.3, s * 0.15], b: [-0.56, 0.08, s * 0.15], r: 0.048, r2: 0.046, color: COAT, k: 0.03 },
    { a: [-0.49, 0.05, s * 0.15], r: 0, r3: [0.12, 0.05, 0.075], color: COAT, k: 0.03 },
    ...[-0.045, 0, 0.045].flatMap((z): Blob[] => [
      { a: [0.55, 0.042, s * 0.15 + z], r: 0.032, color: PALE, k: 0.008 },
      { a: [-0.395, 0.04, s * 0.15 + z], r: 0.03, color: PALE, k: 0.008 },
    ]),
  ]);
  return [
    { a: [0.3, 0.76, 0], r: 0, r3: [0.36, 0.27, 0.21], color: COAT, k: 0.1 },
    { a: [0.25, 0.74, 0], b: [-0.45, 0.77, 0], r: 0.21, r2: 0.185, color: COAT, k: 0.1 },
    { a: [0.12, 0.6, 0], b: [-0.32, 0.65, 0], r: 0.12, r2: 0.1, color: PALE, k: 0.09 },
    { a: [-0.52, 0.76, 0], r: 0, r3: [0.27, 0.24, 0.18], color: COAT, k: 0.1 },
    { a: [0.42, 0.88, 0], b: [0.7, 1.03, 0], r: 0.19, r2: 0.13, color: COAT, k: 0.1 },
    { a: [-0.74, 0.84, 0], b: [-0.92, 0.66, 0], r: 0.045, r2: 0.034, color: COAT, k: 0.05 },
    { a: [-0.92, 0.66, 0], b: [-0.99, 0.42, 0.03], r: 0.034, r2: 0.028, color: COAT, k: 0.02 },
    { a: [-0.99, 0.42, 0.03], b: [-1.12, 0.29, 0.06], r: 0.028, r2: 0.026, color: COAT, k: 0.02 },
    { a: [-1.17, 0.28, 0.07], r: 0, r3: [0.085, 0.055, 0.05], color: "#4a2a14", k: 0.03 },
    ...sides,
  ];
}

function headBlobs(): Blob[] {
  return [
    { a: [0, 0.01, 0], r: 0, r3: [0.155, 0.14, 0.13], color: COAT },
    { a: [0.03, 0.07, 0], b: [0.2, 0.014, 0], r: 0.066, r2: 0.05, color: COAT, k: 0.05 },
    { a: [0.14, -0.05, 0], r: 0, r3: [0.12, 0.07, 0.082], color: COAT, k: 0.05 },
    { a: [0.15, -0.115, 0], r: 0, r3: [0.085, 0.034, 0.05], color: PALE, k: 0.012 },
    { a: [0.262, -0.002, 0], r: 0, r3: [0.022, 0.022, 0.036], color: "#3b211b", k: 0.008 },
    { a: [0.258, -0.06, 0], b: [0.262, -0.02, 0], r: 0.007, color: "#3b211b", k: 0.004 },
    ...[-1, 1].flatMap((s): Blob[] => [
      { a: [0.205, -0.052, s * 0.036], r: 0, r3: [0.062, 0.042, 0.042], color: PALE, k: 0.012 },
      { a: [0.05, -0.045, s * 0.085], r: 0.062, color: COAT, k: 0.05 },
      { a: [0.09, 0.09, s * 0.06], r: 0, r3: [0.05, 0.022, 0.035], color: COAT, k: 0.03 },
      { a: [0.128, 0.05, s * 0.076], r: 0.021, color: COAT, k: 0.012, carve: true },
      { a: [-0.02, 0.135, s * 0.112], r: 0, r3: [0.028, 0.055, 0.046], color: COAT, k: 0.02 },
      { a: [0.018, 0.137, s * 0.114], r: 0, r3: [0.018, 0.036, 0.029], color: "#5a3a22", k: 0.01, carve: true },
    ]),
  ];
}

/** Hundreds of soft, overlapping locks that sweep back from the face and hang from the chest. */
function mane(): BufferGeometry {
  const next = random(77);
  const position: number[] = [];
  const color: number[] = [];
  const faces: number[] = [];
  const tints = ["#b8803f", "#9a6229", "#7a4519", "#5a3012"].map((tint) => new Color(tint));
  const count = 1350;
  for (let n = 0; n < count; n += 1) {
    const back = ((n + next()) / count) ** 1.25;
    const a = next() * Math.PI * 2;
    const up = Math.cos(a);
    // Leave gaps where the ears stand up through the mane.
    if (back < 0.16 && Math.abs(Math.abs(a > Math.PI ? a - Math.PI * 2 : a) - 0.72) < 0.2) continue;
    const out = new Vector3(0, up, Math.sin(a));
    const ring = 0.132 + Math.min(1, back * 2.2) * 0.09;
    const root = new Vector3(HEAD[0] + 0.062 - back * 0.487, HEAD[1] - back * 0.26, 0);
    root.addScaledVector(out, ring * (up < 0 ? 1 + back * 0.25 : 1));
    root.z *= 0.95;
    const length = (0.13 + back * 0.1 + (up < -0.2 ? 0.06 : 0)) * (0.75 + next() * 0.5) * (back < 0.16 && up > 0.6 ? 0.55 : 1);
    const flow = out.clone().multiplyScalar(1 - back * 0.55).add(new Vector3(-0.12 - Math.min(1, back * 3) * 0.55 - next() * 0.25, -0.15, (next() - 0.5) * 0.5)).normalize();
    const across = new Vector3().crossVectors(flow, out).normalize();
    const wide = 0.017 + next() * 0.013;
    const shade = tints[Math.min(3, Math.floor(back * 3.2 + next() * 1.3))];
    const tone = 0.8 + next() * 0.4;
    const start = position.length / 3;
    const rows = 5;
    for (let j = 0; j < rows; j += 1) {
      const t = j / (rows - 1);
      const centre = root.clone().addScaledVector(flow, length * t);
      centre.y -= length * (0.2 + Math.min(1, back * 4) * 0.35) * t * t;
      const w = wide * (j === rows - 1 ? 0.06 : 1 - t * t * 0.75);
      const crown = centre.clone().addScaledVector(out, w * 0.75);
      for (const point of [centre.clone().addScaledVector(across, -w), crown, centre.clone().addScaledVector(across, w)]) {
        position.push(point.x, point.y, point.z);
        const light = tone * (0.72 + t * 0.4);
        color.push(shade.r * light, shade.g * light, shade.b * light);
      }
      if (j === 0) continue;
      for (const i of [0, 1]) {
        const p = start + (j - 1) * 3 + i;
        faces.push(p, p + 1, p + 3, p + 1, p + 4, p + 3);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(color, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

/** A standing male lion facing +x, about a metre tall at the shoulder. */
export function sculptLion(): Group {
  const group = new Group();
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const coat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  add(mottle(sculpt(bodyBlobs(), 0.026)), coat);
  add(mottle(sculpt(headBlobs(), 0.0105)), coat, ...HEAD);
  add(sculpt([
    { a: [0.66, 1.0, 0], r: 0, r3: [0.13, 0.19, 0.17], color: "#6b3d18" },
    { a: [0.5, 0.86, 0], r: 0, r3: [0.2, 0.25, 0.2], color: "#5a3012", k: 0.08 },
  ], 0.034), coat);
  add(mane(), Object.assign(new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), { side: DoubleSide }));
  const lids = new MeshStandardMaterial({ color: "#6e4a2a", roughness: 0.9, side: DoubleSide });
  for (const s of [-1, 1]) {
    const lid = add(new SphereGeometry(0.0205, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.43), lids, HEAD[0] + 0.121, HEAD[1] + 0.048, s * 0.073);
    lid.rotation.set(s * 0.45, 0, -0.12);
    add(new SphereGeometry(0.0175, 16, 12), new MeshStandardMaterial({ color: "#8f5a1e", roughness: 0.15 }), HEAD[0] + 0.122, HEAD[1] + 0.048, s * 0.073);
    add(new SphereGeometry(0.0095, 12, 10), new MeshStandardMaterial({ color: "#0d0805", roughness: 0.08 }), HEAD[0] + 0.134, HEAD[1] + 0.049, s * 0.0815);
  }
  return group;
}
