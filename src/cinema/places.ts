import { BoxGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Shape, Vector2, type BufferGeometry, type Material, type Object3D } from "three";
import type { Land } from "@/components/scene/spec";
import { fbm, plain, random, surface } from "@/cinema/materials";
import { makeTree } from "@/cinema/nature";
import { flame } from "@/cinema/props";
import { sculpt } from "@/cinema/sculpt";

interface Place { group: Group; ticks: Array<(time: number) => void> }

/** Builds the setting behind the actors for each kind of place. */
export function makePlace(land: Land, seed: number, height: (x: number, z: number) => number, options: { night: boolean; leaves: number; rich: boolean; room: boolean; home: (() => Object3D) | null }): Place {
  const group = new Group();
  const ticks: Place["ticks"] = [];
  const next = random(seed + 21);
  const put = (geometry: BufferGeometry, material: Material, x: number, y: number, z: number, parent: Group = group) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const glow = new MeshBasicMaterial({ color: options.night ? "#ffb65c" : "#2a1c12" });
  const walls = ["#c9b087", "#bfa278", "#d3bd96", "#b3956b"].map((color) => surface("stone", color, 2, { relief: 0.55 }));
  const timber = surface("wood", "#5b4029", 1);
  const dark = plain("#1f150d");

  const house = (x: number, z: number, scale = 1) => {
    const modelled = options.home?.();
    if (modelled) {
      modelled.scale.setScalar(scale * (1 + next() * 0.18));
      modelled.position.set(x, height(x, z) - 0.05, z);
      modelled.rotation.y = (next() - 0.5) * 0.6 + Math.atan2(-x, 14) * 0.6;
      group.add(modelled);
      return;
    }
    const home = new Group();
    const [w, h, d] = [(2.6 + next() * 1.8) * scale, (2.3 + next() * 1.3) * scale, (2.4 + next() * 1.4) * scale];
    const wall = walls[Math.floor(next() * walls.length)];
    put(new BoxGeometry(w, h, d), wall, 0, h / 2, 0, home);
    // Low parapet around a flat roof.
    for (const s of [-1, 1]) {
      put(new BoxGeometry(w + 0.12, 0.28, 0.16), wall, 0, h + 0.12, (s * d) / 2, home);
      put(new BoxGeometry(0.16, 0.28, d), wall, (s * w) / 2, h + 0.12, 0, home);
    }
    if (next() > 0.5) put(new BoxGeometry(w * 0.5, h * 0.55, d * 0.55), walls[Math.floor(next() * walls.length)], w * 0.2, h * 1.27, -d * 0.18, home);
    put(new BoxGeometry(0.85 * scale, 1.65 * scale, 0.1), next() > 0.5 ? timber : dark, -w * 0.2, 0.82 * scale, d / 2 + 0.02, home);
    put(new BoxGeometry(1.05 * scale, 0.12, 0.2), timber, -w * 0.2, 1.72 * scale, d / 2 + 0.04, home);
    for (let i = 0; i < 2; i += 1) put(new BoxGeometry(0.42 * scale, 0.5 * scale, 0.06), glow, w * (0.1 + i * 0.22), h * 0.66, d / 2 + 0.02, home);
    for (let i = 0; i < 6; i += 1) {
      const beam = put(new CylinderGeometry(0.05, 0.05, 0.5, 8), timber, -w * 0.42 + i * w * 0.168, h * 0.93, d / 2 + 0.14, home);
      beam.rotation.x = Math.PI / 2;
    }
    if (next() > 0.55) {
      const awning = put(new PlaneGeometry(1.8, 1.3), Object.assign(surface("cloth", next() > 0.5 ? "#a5533c" : "#c8a45f", 3), { side: DoubleSide }), -w * 0.2, 1.95 * scale, d / 2 + 0.6, home);
      awning.rotation.x = -1.25;
    }
    home.position.set(x, height(x, z) - 0.12, z);
    home.rotation.y = (next() - 0.5) * 0.7 + Math.atan2(-x, 14) * 0.6;
    group.add(home);
  };

  const column = (x: number, z: number, h: number, r: number, material: Material, parent = group, y = 0) => {
    const profile = [[r * 1.45, 0], [r * 1.45, h * 0.03], [r * 1.18, h * 0.045], [r, h * 0.07], [r * 0.86, h * 0.9], [r * 1.05, h * 0.92], [r * 1.5, h * 0.97], [r * 1.5, h]];
    const geometry = new LatheGeometry(profile.map(([a, b]) => new Vector2(a, b)), 40);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i += 1) {
      const py = position.getY(i);
      if (py < h * 0.06 || py > h * 0.91) continue;
      const flute = 1 - Math.abs(Math.sin(Math.atan2(position.getZ(i), position.getX(i)) * 10)) * 0.055;
      position.setX(i, position.getX(i) * flute);
      position.setZ(i, position.getZ(i) * flute);
    }
    geometry.computeVertexNormals();
    put(geometry, material, x, y, z, parent);
  };
  const torch = (x: number, y: number, z: number, light: number) => {
    put(new CylinderGeometry(0.07, 0.035, 0.6, 10), plain("#3b2a1b"), x, y, z);
    const fire = flame(0.5, light);
    fire.group.position.set(x, y + 0.3, z);
    group.add(fire.group);
    ticks.push(fire.tick);
  };
  const tree = (kind: "olive" | "palm" | "cypress", x: number, z: number, scale = 1) => {
    const t = makeTree(kind, seed + Math.round(x * 13 + z * 7), options.leaves);
    t.position.set(x, height(x, z), z);
    t.scale.setScalar(scale);
    t.rotation.y = next() * 6.283;
    group.add(t);
  };

  if (options.room) {
    const plaster = surface("stone", "#b99a70", 3, { relief: 0.5 });
    put(new BoxGeometry(17, 5.4, 0.5), plaster, 0, 2.6, -5.4);
    for (const s of [-1, 1]) {
      put(new BoxGeometry(0.5, 5.4, 15), plaster, s * 7.6, 2.6, 1.6);
      const niche = put(new BoxGeometry(1.1, 1.5, 0.12), new MeshBasicMaterial({ color: options.night ? "#1c2b52" : "#dfe9ee" }), s * 3.9, 3.1, -5.12);
      niche.castShadow = false;
      put(new BoxGeometry(1.4, 0.14, 0.35), timber, s * 3.9, 3.95, -5);
      put(new BoxGeometry(1.4, 0.14, 0.4), timber, s * 3.9, 2.28, -5);
    }
    for (let i = 0; i < 7; i += 1) put(new BoxGeometry(17, 0.24, 0.24), timber, 0, 5.05, -4.4 + i * 1.7);
    // A long low table with bread, cups and lamps.
    put(new BoxGeometry(6.4, 0.12, 1.25), timber, 0, 0.66, -2.6);
    for (const x of [-2.9, 0, 2.9]) put(new BoxGeometry(0.16, 0.62, 1), timber, x, 0.31, -2.6);
    put(new BoxGeometry(5.6, 0.02, 0.95), surface("cloth", "#dccfb0", 5), 0, 0.735, -2.6);
    const clay = surface("stone", "#a4633f", 1);
    const crust = surface("stone", "#bb8443", 1);
    for (let i = 0; i < 8; i += 1) {
      const x = -2.5 + i * 0.7;
      const cup = put(new CylinderGeometry(0.055, 0.04, 0.12, 16), clay, x, 0.8, -2.35 - (i % 2) * 0.5);
      cup.castShadow = false;
      const bread = put(new CylinderGeometry(0.15, 0.16, 0.07, 22), crust, x + 0.3, 0.775, -2.62);
      bread.rotation.y = i;
    }
    for (const x of [-1.9, 1.9]) {
      const lamp = flame(0.26, 13);
      lamp.group.position.set(x, 0.86, -2.6);
      group.add(lamp.group);
      ticks.push(lamp.tick);
    }
    torch(-6.2, 2.5, -4.9, 15);
    torch(6.2, 2.5, -4.9, 15);
    const rug = put(new BoxGeometry(5.4, 0.03, 2.8), surface("cloth", "#8a3d33", 6), 0, 0.04, 0.4);
    rug.castShadow = false;
    return { group, ticks };
  }
  if (land === "garden") {
    ([["olive", -7, -5, 1.7], ["olive", 8, -7, 1.9], ["cypress", -11, -11, 1.6], ["cypress", -13, -12, 1.8], ["palm", 11, -12, 1.3], ["olive", -4, -14, 1.8]] as const).forEach(([k, x, z, s]) => tree(k, x, z, s));
    const colours = ["#d9566b", "#e8b93f", "#f1ece2", "#8d6fc0", "#e07b3f"].map((color) => new MeshStandardMaterial({ color, roughness: 0.7, side: DoubleSide }));
    const petal = new CylinderGeometry(0.055, 0.008, 0.035, 6);
    for (let i = 0; i < (options.rich ? 260 : 110); i += 1) {
      const a = next() * 6.283;
      const r = 2.6 + next() ** 0.7 * 13;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      const bloom = put(petal, colours[i % 5], x, height(x, z) + 0.2 + next() * 0.14, z);
      bloom.castShadow = false;
    }
  }
  if (land === "field") ([["olive", -11, -9, 1.7], ["cypress", 14, -15, 1.8], ["olive", 10, -13, 1.5]] as const).forEach(([k, x, z, s]) => tree(k, x, z, s));
  if (land === "river") ([["palm", -9, -9, 1.25], ["palm", -7.4, -10.4, 1], ["olive", 9.5, -10.5, 1.7], ["palm", 12, -9.5, 1.4]] as const).forEach(([k, x, z, s]) => tree(k, x, z, s));
  if (land === "desert") ([["palm", -12, -13, 1.3], ["palm", -10.6, -14.2, 1.05]] as const).forEach(([k, x, z, s]) => tree(k, x, z, s));
  if (land === "sea") tree("palm", -9.5, 0.4, 1.25);
  if (land === "mountain") tree("olive", -10, -6, 1.2);
  if (land === "tomb") {
    tree("olive", -8, -6, 1.6);
    tree("cypress", 9.5, -9, 1.5);
    const rock = new MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
    put(sculpt([
      { a: [0, 1, 0], r: 0, r3: [6.2, 4, 3.4], color: "#948a78" },
      { a: [-3.6, 0.4, 0.4], r: 0, r3: [3.4, 2.4, 2.6], color: "#8a806e", k: 0.8 },
      { a: [0, 0.75, 3.4], b: [0, 0.75, 1.4], r: 1.05, color: "#3a332a", k: 0.12, carve: true },
    ], options.rich ? 0.17 : 0.25, (x, y, z) => (fbm(x * 0.9 + 7, y * 0.9 + z * 0.8, 5, 12) - 0.46) * 1.15), rock, 1.6, 0, -7.6);
    const inside = new PointLight("#ffe0a0", 16, 7, 1.7);
    inside.position.set(1.6, 1, -5.6);
    group.add(inside);
    const disc = put(new CylinderGeometry(1.2, 1.2, 0.42, 44), surface("stone", "#a39985", 1.5, { relief: 1.4 }), 4.3, 1.14, -4);
    disc.rotation.set(Math.PI / 2, 0.12, 0.1);
  }
  if (land === "village") {
    [[-9, -8], [-5.2, -11], [7.4, -8.6], [11.6, -10.5], [1.4, -14], [-13.4, -12], [6, -16], [-3, -18]].forEach(([x, z]) => house(x, z));
    tree("olive", 4.6, -9.4, 1.2);
    tree("palm", -7.2, -13.6, 1.4);
    if (options.night) torch(-4.6, 1.7, -5.8, 14);
  }
  if (land === "city") {
    for (let i = 0; i < (options.rich ? 26 : 14); i += 1) {
      const row = Math.floor(i / 7);
      const x = -21 + (i % 7) * 7 + next() * 3;
      if (row === 0 && Math.abs(x) < 4) continue;
      house(x, -11 - row * 6 - next() * 2, 1.15 + row * 0.16);
    }
    tree("cypress", -7, -8.6, 1.5);
    tree("palm", 8.5, -8.2, 1.35);
  }
  if (land === "temple") {
    const marble = surface("stone", "#d8caac", 2, { relief: 0.35, rough: 0.7 });
    const block = surface("brick", "#cfbf9e", 3, { relief: 0.7, rough: 0.8 });
    for (let i = 0; i < 5; i += 1) put(new BoxGeometry(21 - i * 1.1, 0.26, 9 - i * 0.6), marble, 0, 0.13 + i * 0.26, -13.5 - i * 0.3);
    for (let i = 0; i < 6; i += 1) column(-7.2 + i * 2.88, -11.2, 6.4, 0.44, marble, group, 1.3);
    put(new BoxGeometry(17, 1, 2), marble, 0, 8.2, -11.4);
    put(new BoxGeometry(14.5, 6.6, 4.4), block, 0, 4.6, -15.4);
    put(new BoxGeometry(2.3, 4.4, 0.2), plain("#8a6426", 0.35, 0.8), 0, 3.5, -13.1);
    const pediment = new Shape();
    pediment.moveTo(-8.7, 0);
    pediment.lineTo(8.7, 0);
    pediment.lineTo(0, 2.3);
    put(new ExtrudeGeometry(pediment, { depth: 1.8, bevelEnabled: false }), marble, 0, 8.7, -12.3);
    for (const s of [-1, 1]) torch(s * 4.4, 2.3, -8.7, options.night ? 26 : 8);
  }
  if (land === "palace") {
    const marble = surface("stone", "#d2c09a", 2, { relief: 0.3, rough: 0.5 });
    const wall = surface("brick", "#a98c63", 3, { relief: 0.7 });
    put(new BoxGeometry(32, 11, 0.6), wall, 0, 5, -11.5);
    for (const s of [-1, 1]) {
      put(new BoxGeometry(0.6, 11, 16), wall, s * 13.5, 5, -5);
      for (let i = 0; i < 3; i += 1) {
        column(s * 5.6, -8.6 + i * 3.9, 7, 0.42, marble);
        const banner = put(new PlaneGeometry(1.5, 4.6, 12, 12), Object.assign(surface("cloth", i % 2 ? "#6d1f30" : "#27406d", 4), { side: DoubleSide }), s * (8.6 + i * 1.2), 5, -11.1);
        const cloth = banner.geometry.attributes.position;
        for (let v = 0; v < cloth.count; v += 1) cloth.setZ(v, Math.sin(cloth.getX(v) * 6) * 0.07);
        banner.geometry.computeVertexNormals();
      }
      torch(s * 3.4, 2, -9.8, 24);
    }
    put(new BoxGeometry(12.4, 0.7, 1.1), marble, 0, 7.3, -8.6);
    const carpet = put(new BoxGeometry(2.6, 0.03, 18), surface("cloth", "#7a2030", 8), 0, 0.05, -3);
    carpet.castShadow = false;
  }
  if (land === "prison") {
    const wall = surface("brick", "#6f675b", 2.4, { relief: 1.4 });
    put(new BoxGeometry(18, 8, 0.8), wall, 0, 3.8, -6.4);
    for (const s of [-1, 1]) put(new BoxGeometry(0.8, 8, 15), wall, s * 7.4, 3.8, 0);
    const beam = put(new BoxGeometry(1.5, 1.05, 0.1), new MeshBasicMaterial({ color: options.night ? "#7f95c9" : "#ffe9bd" }), 2.8, 5.2, -5.97);
    beam.castShadow = false;
    for (let i = 0; i < 5; i += 1) put(new CylinderGeometry(0.035, 0.035, 1.1, 8), plain("#23211f", 0.5, 0.8), 2.2 + i * 0.3, 5.2, -5.9);
    const shaft = new PointLight(options.night ? "#8ea6e0" : "#ffe2ae", 34, 14, 1.4);
    shaft.position.set(2.6, 4.7, -4.6);
    group.add(shaft);
    torch(-4.6, 2.5, -5.8, 20);
    const straw = plain("#b08f47", 1);
    for (let i = 0; i < 130; i += 1) {
      const blade = put(new BoxGeometry(0.42, 0.01, 0.014), straw, -4.3 + (next() - 0.5) * 3, 0.05 + next() * 0.09, -3.6 + (next() - 0.5) * 2.4);
      blade.rotation.set(0, next() * 6.283, (next() - 0.5) * 0.4);
    }
  }
  return { group, ticks };
}
