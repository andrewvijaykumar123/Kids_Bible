import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group,
  IcosahedronGeometry, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, ShaderMaterial,
  SphereGeometry, TubeGeometry, Vector2, Vector3, type WebGLProgramParametersWithUniforms,
} from "three";
import type { Land, Sky } from "@/components/scene/spec";
import { fbm, noise, random, RELIEF, surface } from "@/cinema/materials";

export interface Light {
  top: string; mid: string; low: string; sun: string; power: number; fill: number;
  /** Sun height and direction in degrees. */
  height: number; turn: number;
  clouds: number; cloudLit: string; cloudDark: string; stars: number; haze: number; exposure: number; ground: string;
}

export const LIGHTS: Record<Sky, Light> = {
  day: { top: "#2f6fb5", mid: "#7fb2dc", low: "#dbe8ec", sun: "#fff0d2", power: 3.6, fill: 0.75, height: 42, turn: 48, clouds: 0.5, cloudLit: "#ffffff", cloudDark: "#a9bccd", stars: 0, haze: 0.0085, exposure: 0.82, ground: "#8a7a5c" },
  dawn: { top: "#31507f", mid: "#c98d86", low: "#ffcf94", sun: "#ffbf80", power: 3.5, fill: 0.85, height: 13, turn: 128, clouds: 0.55, cloudLit: "#ffc9a0", cloudDark: "#7e6c86", stars: 0.1, haze: 0.008, exposure: 0.95, ground: "#6d5a4a" },
  dusk: { top: "#262f5c", mid: "#8b5c78", low: "#f0a878", sun: "#ffb27d", power: 3.1, fill: 0.75, height: 11, turn: 222, clouds: 0.6, cloudLit: "#ff9f76", cloudDark: "#4d3f5e", stars: 0.25, haze: 0.0085, exposure: 1, ground: "#5a4a48" },
  night: { top: "#050a1e", mid: "#0f1d40", low: "#26365e", sun: "#a9c0ff", power: 1.5, fill: 0.8, height: 38, turn: 70, clouds: 0.3, cloudLit: "#5d6f9c", cloudDark: "#0d1530", stars: 1, haze: 0.009, exposure: 1.75, ground: "#1a2030" },
  storm: { top: "#1d242d", mid: "#39444f", low: "#6e7a82", sun: "#b9c8d6", power: 1.2, fill: 0.8, height: 48, turn: 30, clouds: 0.95, cloudLit: "#76828d", cloudDark: "#161b22", stars: 0, haze: 0.022, exposure: 0.95, ground: "#33393c" },
  fire: { top: "#1c1116", mid: "#5b2620", low: "#e0702c", sun: "#ff8a42", power: 2.8, fill: 0.5, height: 8, turn: 165, clouds: 0.8, cloudLit: "#e8733a", cloudDark: "#22141a", stars: 0.1, haze: 0.018, exposure: 0.95, ground: "#4a2c22" },
  desert: { top: "#4b86bd", mid: "#b9cbd0", low: "#f5dcae", sun: "#ffe4b0", power: 3.9, fill: 0.7, height: 34, turn: 60, clouds: 0.18, cloudLit: "#fff7e8", cloudDark: "#d2bfa0", stars: 0, haze: 0.012, exposure: 0.8, ground: "#b08d5c" },
  gold: { top: "#2f69a8", mid: "#a9c3cf", low: "#ffdf9f", sun: "#ffcf82", power: 4.3, fill: 0.8, height: 21, turn: 118, clouds: 0.5, cloudLit: "#ffe4b2", cloudDark: "#9fa6b4", stars: 0, haze: 0.0065, exposure: 0.88, ground: "#8a6f48" },
};

export function sunDirection(light: Light): Vector3 {
  const h = (light.height * Math.PI) / 180;
  const a = (light.turn * Math.PI) / 180;
  // Turn 0 faces the camera; 180 puts the sun behind the scene for rim light.
  return new Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h));
}

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 top, mid, low, sunColor, cloudLit, cloudDark, sunDir;
uniform float clouds, stars, time, moon;
varying vec3 vDir;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<6;i++){ v += a*vnoise(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= 0.5; } return v; }
void main(){
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(low, mid, smoothstep(0.0, 0.22, h));
  col = mix(col, top, smoothstep(0.12, 0.75, h));
  float s = max(dot(d, sunDir), 0.0);
  col += sunColor * (pow(s, 7.0) * 0.26 + pow(s, 60.0) * 0.45) * (1.0 - moon * 0.72);
  if(stars > 0.0 && d.y > 0.0){
    vec2 g = d.xz / (d.y + 0.35) * 90.0; vec2 c = floor(g); float r = hash(c);
    float dist = length(fract(g) - 0.5 - (vec2(hash(c+7.0), hash(c+3.0)) - 0.5) * 0.6);
    float twinkle = 0.75 + 0.25 * sin(time * (1.0 + r * 3.0) + r * 40.0);
    col += vec3(0.9,0.94,1.0) * step(0.93, r) * smoothstep(0.13, 0.0, dist) * twinkle * stars * smoothstep(0.02, 0.3, d.y) * 1.6;
    float band = fbm(d.xz * 3.0 + d.y) * smoothstep(0.55, 0.0, abs(d.x * 0.7 + d.z * 0.5 - d.y * 0.2));
    col += vec3(0.28,0.32,0.5) * band * 0.35 * stars;
  }
  col += sunColor * smoothstep(0.99935, 0.99965, s) * mix(5.0, 1.7, moon);
  if(d.y > 0.0){
    vec2 p = d.xz / (d.y + 0.14) * 1.15 + vec2(time * 0.006, time * 0.002);
    float n = fbm(p + fbm(p * 0.7) * 0.7);
    float cover = smoothstep(1.02 - clouds * 0.72, 1.28 - clouds * 0.62, n * 1.55);
    float lit = clamp(fbm(p + sunDir.xz * 0.22) * -1.6 + n * 1.6 + 0.55, 0.0, 1.0);
    vec3 cc = mix(cloudDark, cloudLit, lit) + sunColor * pow(s, 10.0) * 0.35 * (1.0 - moon);
    col = mix(col, cc, cover * smoothstep(0.0, 0.16, d.y) * 0.94);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function makeSky(light: Light): { mesh: Mesh; material: ShaderMaterial } {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new Color(light.top) }, mid: { value: new Color(light.mid) }, low: { value: new Color(light.low) },
      sunColor: { value: new Color(light.sun) }, cloudLit: { value: new Color(light.cloudLit) }, cloudDark: { value: new Color(light.cloudDark) },
      sunDir: { value: sunDirection(light) }, clouds: { value: light.clouds }, stars: { value: light.stars }, time: { value: 0 }, moon: { value: light.stars > 0.6 ? 1 : 0 },
    },
    vertexShader: "varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }",
    fragmentShader: SKY_FRAGMENT,
  });
  const mesh = new Mesh(new SphereGeometry(400, 48, 32), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, material };
}

interface Soil { low: string; high: string; rock: string; hills: number; near: number; grass: number; grassColor: string; rocks: number }

export const SOIL: Record<Land, Soil> = {
  garden: { low: "#4c5a2c", high: "#6d7a3c", rock: "#7d766a", hills: 9, near: 0.35, grass: 1, grassColor: "#5f8a35", rocks: 14 },
  field: { low: "#75683a", high: "#95864c", rock: "#857b68", hills: 11, near: 0.4, grass: 1, grassColor: "#93993f", rocks: 16 },
  desert: { low: "#c39a62", high: "#dbb880", rock: "#a67c50", hills: 13, near: 0.7, grass: 0.03, grassColor: "#a39050", rocks: 26 },
  wilderness: { low: "#a8845a", high: "#c09c6e", rock: "#8d6a4a", hills: 24, near: 0.6, grass: 0.09, grassColor: "#938a4c", rocks: 70 },
  river: { low: "#6b6038", high: "#84784a", rock: "#7f786c", hills: 12, near: 0.3, grass: 0.8, grassColor: "#6f8d3c", rocks: 34 },
  sea: { low: "#b89c70", high: "#cdb385", rock: "#7c7266", hills: 12, near: 0.2, grass: 0.05, grassColor: "#8a8a4a", rocks: 34 },
  mountain: { low: "#77705a", high: "#8f8670", rock: "#6f685e", hills: 42, near: 0.8, grass: 0.3, grassColor: "#7c8348", rocks: 80 },
  city: { low: "#a48d68", high: "#b8a27c", rock: "#8f8068", hills: 14, near: 0.15, grass: 0.04, grassColor: "#8b8a4c", rocks: 16 },
  temple: { low: "#a99878", high: "#bcab8a", rock: "#978870", hills: 12, near: 0.1, grass: 0, grassColor: "#8b8a4c", rocks: 6 },
  palace: { low: "#a08d6c", high: "#b3a07c", rock: "#978870", hills: 10, near: 0.05, grass: 0, grassColor: "#8b8a4c", rocks: 4 },
  village: { low: "#9d835c", high: "#b39a70", rock: "#8c7c64", hills: 13, near: 0.25, grass: 0.16, grassColor: "#8c8f4a", rocks: 24 },
  tomb: { low: "#7c7450", high: "#948a62", rock: "#8c8272", hills: 16, near: 0.35, grass: 0.6, grassColor: "#728a40", rocks: 40 },
  prison: { low: "#5d564c", high: "#6d655a", rock: "#5d564c", hills: 2, near: 0.04, grass: 0, grassColor: "#777", rocks: 0 },
};

/** Ground height; flat enough to act on near the middle, rising to hills far away. */
export function groundHeight(land: Land, seed: number): (x: number, z: number) => number {
  const soil = SOIL[land];
  const s = seed % 1000;
  return (x, z) => {
    const distance = Math.hypot(x, z * 1.05);
    const far = Math.max(0, Math.min(1, (distance - 16) / 70));
    const ridge = 1 - Math.abs(fbm(x * 0.021 + s, z * 0.021 - s, 5, 3) * 2 - 0.95);
    const rolling = fbm(x * 0.055 + s, z * 0.055, 4, 9);
    const small = (fbm(x * 0.32, z * 0.32 + s, 3, 17) - 0.42) * soil.near * Math.min(1, distance / 5 + 0.15);
    let h = small + far ** 1.35 * soil.hills * (ridge * 1.5 + rolling * 0.7 - 0.25);
    // Keep the audience side low so cameras have room.
    if (z > 10) h *= 0.35;
    if (land === "sea") h -= Math.max(0, Math.min(1, (-z - 3.2) / 5)) * (2.4 + far * soil.hills * (Math.abs(x) < 70 ? 1.6 : 0));
    if (land === "river") {
      const bank = Math.abs(z + 5.2 + Math.sin(x * 0.12 + s) * 1.3);
      h -= Math.max(0, 1 - bank / 3.1) ** 0.7 * 1.5;
      if (bank < 5) h = Math.min(h, 0.25 + small);
    }
    return h;
  };
}

export function makeGround(land: Land, seed: number, height: (x: number, z: number) => number, segments: number): Mesh {
  const soil = SOIL[land];
  const geometry = new PlaneGeometry(2, 2, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position as BufferAttribute;
  // Denser near the middle, where the camera is.
  const spread = (v: number) => Math.sign(v) * (Math.abs(v) * 26 + Math.abs(v) ** 3 * 124);
  for (let i = 0; i < position.count; i += 1) {
    const x = spread(position.getX(i));
    const z = spread(position.getZ(i));
    position.setXYZ(i, x, height(x, z), z);
  }
  geometry.computeVertexNormals();
  const normal = geometry.attributes.normal as BufferAttribute;
  const uv = geometry.attributes.uv as BufferAttribute;
  const [low, high, rock] = [new Color(soil.low), new Color(soil.high), new Color(soil.rock)];
  const colors = new Float32Array(position.count * 3);
  const c = new Color();
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    uv.setXY(i, x / 3.2, z / 3.2);
    const patch = fbm(x * 0.16 + seed, z * 0.16, 4, 4);
    c.copy(low).lerp(high, Math.max(0, Math.min(1, patch * 2.2 - 0.55)));
    c.lerp(rock, Math.max(0, Math.min(1, (0.9 - normal.getY(i)) * 5)));
    if (land === "sea" && position.getY(i) < 0.02) c.multiplyScalar(0.62);
    c.multiplyScalar(0.86 + noise(x * 1.9, z * 1.9, 6) * 0.28);
    c.toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: land === "palace" || land === "temple" ? 0.55 : 0.97 });
  const paved = land === "palace" || land === "temple" || land === "prison";
  material.normalMap = (paved ? RELIEF.brick() : RELIEF.ground()).clone();
  if (paved) material.normalMap.repeat.setScalar(0.8);
  material.normalMap.needsUpdate = true;
  material.normalScale = new Vector2(1.1, 1.1);
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** Shared clock and wind strength for shaders patched below. */
export const clock = { time: { value: 0 }, wind: { value: 1 }, swell: { value: 1 } };

export function makeWater(light: Light, level: number, wide: boolean): Mesh {
  const geometry = new PlaneGeometry(320, wide ? 320 : 320, 150, 150);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position as BufferAttribute;
  for (let i = 0; i < position.count; i += 1) {
    const f = (v: number) => (Math.sign(v) * (Math.abs(v) / 160) ** 2.1) * 160;
    position.setXYZ(i, f(position.getX(i)), 0, f(position.getZ(i)));
  }
  const material = new MeshStandardMaterial({ color: new Color(light.mid).multiplyScalar(0.16).lerp(new Color("#08262e"), 0.5), roughness: 0.09, metalness: 0.02, envMapIntensity: 1.25, transparent: true, opacity: 0.95 });
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uTime = clock.time;
    shader.uniforms.uSwell = clock.swell;
    shader.uniforms.uRipple = { value: RELIEF.water() };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
uniform float uTime, uSwell; varying vec3 vW; varying vec3 vN;
vec3 wave(vec2 p, vec2 d, float len, float amp, float sp, inout vec3 n){ float k = 6.2831/len; float f = k*(dot(d,p)-sp*uTime); n.xz -= d*k*amp*cos(f); return vec3(-d.x*amp*0.6*cos(f), amp*sin(f), -d.y*amp*0.6*cos(f)); }`)
      .replace("#include <begin_vertex>", `vec3 transformed = position; vec3 wn = vec3(0.,1.,0.); vec2 wp = position.xz;
transformed += wave(wp, normalize(vec2(.3,1.)), 9., .085*uSwell, 1.9, wn);
transformed += wave(wp, normalize(vec2(-.6,.8)), 5.2, .045*uSwell, 1.6, wn);
transformed += wave(wp, normalize(vec2(.9,.4)), 3.1, .022*uSwell, 1.2, wn);
transformed += wave(wp, normalize(vec2(.1,.9)), 19., .12*max(0.,uSwell-1.), 3.4, wn);
vN = normalize(wn); vW = (modelMatrix * vec4(transformed,1.)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
uniform float uTime, uSwell; uniform sampler2D uRipple; varying vec3 vW; varying vec3 vN;`)
      .replace("#include <normal_fragment_maps>", `
vec3 r1 = texture2D(uRipple, vW.xz*.11 + vec2(uTime*.018, uTime*.011)).xyz*2.-1.;
vec3 r2 = texture2D(uRipple, vW.xz*.31 - vec2(uTime*.021, -uTime*.016)).xyz*2.-1.;
float fade = 1. / (1. + length(vViewPosition)*.045);
vec3 wnorm = normalize(vN + vec3(r1.x+r2.x, 0., r1.y+r2.y) * (.2 + .16*uSwell) * fade);
normal = normalize((viewMatrix * vec4(wnorm, 0.)).xyz);`)
      .replace("#include <color_fragment>", `#include <color_fragment>
float crest = smoothstep(.55, 1., vW.y*2.2/max(uSwell,.6) + texture2D(uRipple, vW.xz*.22 + uTime*.02).x*.55 - .1);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.82,.88,.9), crest*.55*smoothstep(1.2,3.,uSwell));`);
  };
  const mesh = new Mesh(geometry, material);
  mesh.position.y = level;
  mesh.receiveShadow = true;
  return mesh;
}

/** Bends vertices in the wind, more towards the tip. */
function windy(material: MeshStandardMaterial, strength: number, byHeight: boolean): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = clock.time;
    shader.uniforms.uWind = clock.wind;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime, uWind;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
#ifdef USE_INSTANCING
vec4 iw = modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.);
#else
vec4 iw = modelMatrix * vec4(position,1.);
#endif
float gust = sin(iw.x*.35 + iw.z*.25 + uTime*1.3)*.6 + sin(iw.x*1.7 + uTime*2.9)*.25 + .35;
transformed.x += gust * uWind * ${strength.toFixed(3)} * ${byHeight ? "position.y * position.y" : "1."};
transformed.z += cos(iw.z*.9 + uTime*1.9) * uWind * ${(strength * 0.4).toFixed(3)} * ${byHeight ? "position.y * position.y" : "1."};`);
  };
  return material;
}

export function makeGrass(land: Land, seed: number, height: (x: number, z: number) => number, amount: number, wheat: boolean): InstancedMesh | null {
  const soil = SOIL[land];
  const count = Math.round(amount * soil.grass);
  if (count < 30) return null;
  const blade = new BufferGeometry();
  const position: number[] = [];
  const colors: number[] = [];
  const faces: number[] = [];
  const next = random(seed + 3);
  // One instance is a small tuft of curved blades.
  for (let b = 0; b < 7; b += 1) {
    const a = next() * 6.283;
    const lean = 0.12 + next() * 0.3;
    const tall = 0.6 + next() * 0.5;
    const [ox, oz] = [(next() - 0.5) * 0.35, (next() - 0.5) * 0.35];
    const start = position.length / 3;
    for (let j = 0; j <= 3; j += 1) {
      const t = j / 3;
      const w = 0.026 * (1 - t * 0.92) * (wheat && j === 3 ? 7 : 1);
      const bend = lean * t * t;
      for (const s of [-1, 1]) {
        position.push(ox + Math.cos(a) * bend - Math.sin(a) * w * s, tall * t, oz + Math.sin(a) * bend + Math.cos(a) * w * s);
        const shade = 0.42 + t * 0.75;
        colors.push(shade, shade, shade * 0.9);
      }
      if (j < 3) {
        const p = start + j * 2;
        faces.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
      }
    }
  }
  blade.setAttribute("position", new Float32BufferAttribute(position, 3));
  blade.setAttribute("normal", new Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  blade.setAttribute("color", new Float32BufferAttribute(colors, 3));
  blade.setIndex(faces);
  const material = windy(new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.9 }), 0.16, true);
  const mesh = new InstancedMesh(blade, material, count);
  const matrix = new Matrix4();
  const quaternion = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const base = new Color(wheat ? "#d0a548" : soil.grassColor);
  const c = new Color();
  for (let i = 0; i < count; i += 1) {
    const r = 1.2 + next() ** 0.62 * 27;
    const a = next() * 6.283;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = height(x, z);
    const clump = noise(x * 0.35, z * 0.35, 12);
    const lying = (land === "sea" && z < -1) || (land === "river" && h < -0.25);
    const size = lying ? 0 : (wheat ? 0.95 : 0.34) * (0.45 + clump * 1.1) * (r < 3.6 && !wheat ? 0.55 : 1) * (wheat && r < 4.5 ? 0.12 : 1);
    matrix.compose(new Vector3(x, h - 0.02, z), quaternion.setFromAxisAngle(up, next() * 6.283), new Vector3(size, size, size));
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, c.copy(base).offsetHSL((next() - 0.5) * 0.04, 0, (next() - 0.5) * 0.1 + (clump - 0.5) * 0.08));
  }
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

export function makeRocks(land: Land, seed: number, height: (x: number, z: number) => number): InstancedMesh | null {
  const count = SOIL[land].rocks;
  if (count === 0) return null;
  const geometry = new IcosahedronGeometry(1, 4);
  const position = geometry.attributes.position as BufferAttribute;
  const v = new Vector3();
  for (let i = 0; i < position.count; i += 1) {
    v.fromBufferAttribute(position, i);
    const n = fbm(v.x * 1.3 + 9, v.y * 1.3 + v.z * 1.7, 4, 5) + Math.abs(noise(v.x * 2.4 + v.z, v.y * 2.4, 8) - 0.5) * 0.5;
    v.multiplyScalar(0.62 + n * 0.75);
    position.setXYZ(i, v.x, v.y * 0.72, v.z);
  }
  geometry.computeVertexNormals();
  const mesh = new InstancedMesh(geometry, surface("stone", SOIL[land].rock, 2, { relief: 1.3 }), count);
  const next = random(seed + 11);
  const matrix = new Matrix4();
  const quaternion = new Quaternion();
  for (let i = 0; i < count; i += 1) {
    const r = 6.5 + next() ** 1.4 * 46;
    const a = Math.PI + next() * Math.PI * 1.25 - 0.4;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const size = 0.12 + next() ** 3 * (0.5 + r * 0.045);
    quaternion.setFromAxisAngle(v.set(next() - 0.5, 1, next() - 0.5).normalize(), next() * 6.283);
    matrix.compose(new Vector3(x, height(x, z) - size * 0.15, z), quaternion, new Vector3(size * (0.8 + next() * 0.7), size, size));
    mesh.setMatrixAt(i, matrix);
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

export type TreeKind = "olive" | "palm" | "cypress";

export function makeTree(kind: TreeKind, seed: number, leaves: number): Group {
  const next = random(seed);
  const tree = new Group();
  const bark = surface("wood", kind === "palm" ? "#7d6242" : "#5d4a38", 2, { relief: 1.4 });
  const limb = (from: Vector3, to: Vector3, r: number, bend: number) => {
    const middle = from.clone().lerp(to, 0.5).add(new Vector3((next() - 0.5) * bend, 0, (next() - 0.5) * bend));
    const geometry = new TubeGeometry(new CatmullRomCurve3([from, middle, to]), 10, r, 9);
    const position = geometry.attributes.position as BufferAttribute;
    const uv = geometry.attributes.uv as BufferAttribute;
    const axis = new CatmullRomCurve3([from, middle, to]);
    const v = new Vector3();
    for (let i = 0; i < position.count; i += 1) {
      const t = uv.getX(i);
      const p = axis.getPointAt(Math.min(1, t));
      v.fromBufferAttribute(position, i).sub(p).multiplyScalar((1 - t * 0.55) * (0.85 + noise(i * 0.7, t * 9, 3) * 0.35)).add(p);
      position.setXYZ(i, v.x, v.y, v.z);
    }
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, bark);
    mesh.castShadow = true;
    tree.add(mesh);
  };
  const clusters: Array<[Vector3, number]> = [];
  if (kind === "olive") {
    const fork = new Vector3((next() - 0.5) * 0.4, 1.3, (next() - 0.5) * 0.4);
    limb(new Vector3(0, -0.2, 0), fork, 0.24, 0.35);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * 6.283 + next() * 0.6;
      const tip = fork.clone().add(new Vector3(Math.cos(a) * (0.8 + next() * 0.7), 0.7 + next() * 0.9, Math.sin(a) * (0.8 + next() * 0.7)));
      limb(fork, tip, 0.085, 0.45);
      clusters.push([tip, 0.62 + next() * 0.35]);
    }
    clusters.push([fork.clone().add(new Vector3(0, 1.45, 0)), 0.9]);
  } else if (kind === "cypress") {
    limb(new Vector3(0, -0.2, 0), new Vector3(0, 4.4, 0), 0.13, 0.05);
    for (let i = 0; i < 9; i += 1) clusters.push([new Vector3(0, 0.75 + i * 0.47, 0), 0.52 * Math.sin(((i + 1.4) / 10.4) * Math.PI) + 0.1]);
  } else {
    const crown = new Vector3(0.45 + next() * 0.3, 4.4 + next() * 0.8, 0.1);
    limb(new Vector3(0, -0.2, 0), crown, 0.17, 0.3);
    const frond = new BufferGeometry();
    const position: number[] = [];
    const faces: number[] = [];
    for (let j = 0; j < 26; j += 1) {
      const t = j / 26;
      const spine = new Vector3(t * 2.1, 0.75 * Math.sin(t * 2.2) - t * t * 1.35, 0);
      for (const s of [-1, 1]) {
        const p = position.length / 3;
        const long = Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * 0.58 + 0.06;
        position.push(spine.x, spine.y, 0, spine.x + 0.055, spine.y, 0, spine.x + long * 0.55, spine.y - long * 0.38, s * long);
        faces.push(p, p + 1, p + 2);
      }
    }
    frond.setAttribute("position", new Float32BufferAttribute(position, 3));
    frond.setIndex(faces);
    frond.computeVertexNormals();
    const fronds = new InstancedMesh(frond, windy(new MeshStandardMaterial({ color: "#587536", side: DoubleSide, roughness: 0.75 }), 0.05, false), 17);
    const matrix = new Matrix4();
    const q = new Quaternion();
    for (let i = 0; i < 17; i += 1) {
      q.setFromAxisAngle(new Vector3(0, 1, 0), i * 2.4).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.5 - (i / 17) * 0.95));
      matrix.compose(crown, q, new Vector3(1, 1, 1).multiplyScalar(0.85 + next() * 0.3));
      fronds.setMatrixAt(i, matrix);
    }
    fronds.castShadow = true;
    tree.add(fronds);
    return tree;
  }
  const leaf = new BufferGeometry();
  leaf.setAttribute("position", new Float32BufferAttribute([0, 0, 0, 0.034, 0.075, 0.012, 0, 0.17, 0, -0.034, 0.075, 0.012], 3));
  leaf.setIndex([0, 1, 2, 0, 2, 3]);
  leaf.computeVertexNormals();
  const foliage = new InstancedMesh(leaf, windy(new MeshStandardMaterial({ side: DoubleSide, roughness: 0.72 }), 0.022, false), leaves);
  const matrix = new Matrix4();
  const q = new Quaternion();
  const c = new Color();
  const tint = new Color(kind === "olive" ? "#6f8250" : "#34502c");
  for (let i = 0; i < leaves; i += 1) {
    const [centre, radius] = clusters[i % clusters.length];
    const d = new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).normalize();
    const p = centre.clone().addScaledVector(d, radius * next() ** 0.38);
    q.setFromUnitVectors(new Vector3(0, 1, 0), d.clone().add(new Vector3(next() - 0.5, next() - 0.5, next() - 0.5)).normalize());
    const size = 0.75 + next() * 0.8;
    matrix.compose(p, q, new Vector3(size, size, size));
    foliage.setMatrixAt(i, matrix);
    foliage.setColorAt(i, c.copy(tint).offsetHSL((next() - 0.5) * 0.05, 0, d.y * 0.05 + (next() - 0.5) * 0.09));
  }
  foliage.castShadow = true;
  foliage.receiveShadow = true;
  tree.add(foliage);
  return tree;
}

export interface Weather {
  object: Points | LineSegments | Group;
  tick: (time: number, delta: number) => void;
}

function drifting(count: number, seed: number, box: Vector3, color: string, size: number, move: (p: Float32Array, i: number, t: number, d: number) => void): Weather {
  const next = random(seed);
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) data.set([(next() - 0.5) * box.x, next() * box.y, (next() - 0.6) * box.z], i * 3);
  const geometry = new BufferGeometry();
  const attribute = new BufferAttribute(data, 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", attribute);
  const material = new PointsMaterial({ color, size, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a *= smoothstep(.5, .05, length(gl_PointCoord - .5));\n#include <opaque_fragment>");
  };
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return {
    object: points,
    tick: (time, delta) => {
      for (let i = 0; i < count; i += 1) move(data, i * 3, time + i, delta);
      attribute.needsUpdate = true;
    },
  };
}

export function makeDust(seed: number, count: number): Weather {
  return drifting(count, seed, new Vector3(18, 5, 18), "#ffe2ac", 0.035, (p, i, t, d) => {
    p[i] += Math.sin(t * 0.5) * d * 0.1 + d * 0.06;
    p[i + 1] += Math.cos(t * 0.4) * d * 0.05;
    if (p[i] > 9) p[i] = -9;
  });
}

export function makeSparkles(seed: number, count: number): Weather {
  return drifting(count, seed, new Vector3(14, 6, 12), "#fff0b8", 0.075, (p, i, t, d) => {
    p[i + 1] += d * 0.16;
    p[i] += Math.sin(t) * d * 0.12;
    if (p[i + 1] > 6) p[i + 1] = 0;
  });
}

export function makeEmbers(seed: number, count: number): Weather {
  return drifting(count, seed, new Vector3(16, 8, 14), "#ff8a35", 0.06, (p, i, t, d) => {
    p[i + 1] += d * (0.7 + (i % 5) * 0.13);
    p[i] += Math.sin(t * 1.7) * d * 0.4;
    if (p[i + 1] > 8) p[i + 1] = 0;
  });
}

export function makeRain(seed: number, count: number): Weather {
  const next = random(seed);
  const data = new Float32Array(count * 6);
  const drop = (i: number, y: number) => {
    const x = (next() - 0.5) * 34;
    const z = (next() - 0.5) * 34;
    data.set([x, y, z, x + 0.09, y + 0.62, z], i * 6);
  };
  for (let i = 0; i < count; i += 1) drop(i, next() * 16);
  const geometry = new BufferGeometry();
  const attribute = new BufferAttribute(data, 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", attribute);
  const lines = new LineSegments(geometry, new LineBasicMaterial({ color: "#c4d4e0", transparent: true, opacity: 0.28, depthWrite: false }));
  lines.frustumCulled = false;
  return {
    object: lines,
    tick: (_, delta) => {
      const fall = delta * 17;
      for (let i = 0; i < data.length; i += 6) {
        data[i + 1] -= fall;
        data[i + 4] -= fall;
        if (data[i + 1] < -0.5) {
          data[i + 1] += 16;
          data[i + 4] += 16;
        }
      }
      attribute.needsUpdate = true;
    },
  };
}

/** Soft shafts of light falling from the sun's direction. */
export function makeRays(direction: Vector3, color: string, power: number): Group {
  const group = new Group();
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    uniforms: { color: { value: new Color(color) }, time: clock.time, power: { value: power } },
    vertexShader: "varying vec2 vUv; varying float vSeed; void main(){ vUv = uv; vSeed = modelMatrix[3].x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "uniform vec3 color; uniform float time, power; varying vec2 vUv; varying float vSeed; void main(){ float edge = pow(max(0., 1.-length(vUv.x*2.-1.)), 2.); float a = edge * smoothstep(0.,.35,vUv.y) * smoothstep(1.,.5,vUv.y) * (.6+.4*sin(time*.35+vSeed*2.)); gl_FragColor = vec4(color, a*power); }",
  });
  for (let i = 0; i < 7; i += 1) {
    const cone = new Mesh(new ConeGeometry(0.9 + (i % 3) * 0.5, 17, 24, 1, true), material);
    cone.position.set(-7 + i * 2.3, 6, -4 - (i % 3) * 2.2);
    cone.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().setY(Math.max(0.8, direction.y)).normalize());
    group.add(cone);
  }
  return group;
}
