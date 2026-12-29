import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group,
  IcosahedronGeometry, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, ShaderMaterial,
  SphereGeometry, TubeGeometry, Vector2, Vector3, type WebGLProgramParametersWithUniforms,
} from "three";
import type { Land, Sky } from "@/components/scene/spec";
import { fbm, noise, random, RELIEF, surface } from "@/cinema/materials";

export interface Light {
  top: string; mid: string; low: string; sun: string; power: number;
  /** Sun height and direction in degrees. */
  height: number; turn: number;
  clouds: number; cloudLit: string; cloudDark: string; stars: number; haze: number; exposure: number;
  /** Colour washed over everything the sun does not reach, and how bright the sunlit side is. */
  shade: string; level: number;
}

export const LIGHTS: Record<Sky, Light> = {
  day: { top: "#1f6fd0", mid: "#57aeea", low: "#c4ecf5", sun: "#fff3d6", power: 3.6, height: 46, turn: 48, clouds: 0.62, cloudLit: "#fffdf4", cloudDark: "#a5c6e8", stars: 0, haze: 0.0062, exposure: 1, shade: "#93a5d8", level: 1.12 },
  dawn: { top: "#5a86c8", mid: "#f0b3b0", low: "#ffe0ac", sun: "#ffd6a0", power: 3.5, height: 16, turn: 118, clouds: 0.6, cloudLit: "#ffe6cb", cloudDark: "#c39cbd", stars: 0.08, haze: 0.0068, exposure: 1, shade: "#a89acb", level: 1.08 },
  dusk: { top: "#3b4a94", mid: "#c9789a", low: "#ffbd85", sun: "#ffc08c", power: 3.1, height: 14, turn: 226, clouds: 0.64, cloudLit: "#ffb992", cloudDark: "#7c5f96", stars: 0.25, haze: 0.0072, exposure: 1, shade: "#8276b4", level: 1 },
  night: { top: "#0b1a4a", mid: "#1d3f7d", low: "#4a78a8", sun: "#c3d6ff", power: 1.5, height: 38, turn: 70, clouds: 0.42, cloudLit: "#6f8fc6", cloudDark: "#203a72", stars: 1, haze: 0.0075, exposure: 1, shade: "#33468a", level: 0.66 },
  storm: { top: "#506878", mid: "#5b7786", low: "#9db3b4", sun: "#cfdfe4", power: 1.2, height: 48, turn: 30, clouds: 0.95, cloudLit: "#93a8b0", cloudDark: "#3a4f5e", stars: 0, haze: 0.016, exposure: 1, shade: "#62788f", level: 0.84 },
  fire: { top: "#3a1f3a", mid: "#94403c", low: "#ff9a4a", sun: "#ffae6a", power: 2.8, height: 10, turn: 150, clouds: 0.8, cloudLit: "#ff9a5c", cloudDark: "#5e2c42", stars: 0.1, haze: 0.014, exposure: 1, shade: "#8a5478", level: 0.98 },
  desert: { top: "#2f86cf", mid: "#86c8e2", low: "#fbeac2", sun: "#fff0c8", power: 3.9, height: 38, turn: 60, clouds: 0.4, cloudLit: "#fffaf0", cloudDark: "#c9cfdc", stars: 0, haze: 0.0085, exposure: 1, shade: "#a79dc8", level: 1.12 },
  gold: { top: "#2c7ccb", mid: "#8ccbe0", low: "#fff0c0", sun: "#ffe2a4", power: 4.1, height: 28, turn: 104, clouds: 0.6, cloudLit: "#fff4d8", cloudDark: "#b3bfdc", stars: 0, haze: 0.0056, exposure: 1, shade: "#9c9ecb", level: 1.14 },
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
float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<4;i++){ v += a*vnoise(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= 0.5; } return v; }
// Round puffs of three sizes, packed like a cauliflower.
float puff(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 1.0;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g = vec2(x, y); float r = hash(i + g); vec2 o = g + vec2(r, hash(i + g + 17.0)) * 0.7 + 0.15 - f; d = min(d, dot(o, o)); }
  return 1.0 - sqrt(d); }
float billow(vec2 p){ return puff(p) * 0.56 + puff(p * 2.3 + 3.1) * 0.28 + puff(p * 5.1 + 7.7) * 0.16; }
// Height of a bank of cumulus standing on the horizon: positive inside the cloud.
float bank(vec2 q, float seed, float tall){
  float mass = smoothstep(0.32, 0.72, vnoise(vec2(q.x * 0.75 + seed, seed)) * 0.7 + vnoise(vec2(q.x * 1.9 + seed, 4.0)) * 0.3);
  return mass * tall - q.y + (billow(q * 2.6 + seed) - 0.62) * 0.55 * (0.06 + mass * 1.15);
}
void main(){
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  float brush = fbm(vec2(atan(d.x, -d.z) * 3.0, d.y * 9.0)) - 0.45;
  float hh = h + brush * 0.045;
  vec3 col = mix(low, mid, smoothstep(0.0, 0.26, hh));
  col = mix(col, top, smoothstep(0.16, 0.7, hh));
  float s = max(dot(d, sunDir), 0.0);
  col += sunColor * (pow(s, 7.0) * 0.12 + pow(s, 60.0) * 0.25) * (1.0 - moon * 0.72);
  if(stars > 0.0 && d.y > 0.0){
    vec2 g = d.xz / (d.y + 0.35) * 70.0; vec2 c = floor(g); float r = hash(c);
    float dist = length(fract(g) - 0.5 - (vec2(hash(c+7.0), hash(c+3.0)) - 0.5) * 0.6);
    float twinkle = 0.75 + 0.25 * sin(time * (1.0 + r * 3.0) + r * 40.0);
    col += vec3(1.0,0.97,0.86) * step(0.92, r) * smoothstep(0.16, 0.05, dist) * twinkle * stars * smoothstep(0.02, 0.3, d.y);
    float band = fbm(d.xz * 3.0 + d.y) * smoothstep(0.55, 0.0, abs(d.x * 0.7 + d.z * 0.5 - d.y * 0.2));
    col += vec3(0.24,0.34,0.56) * band * 0.4 * stars;
  }
  col = mix(col, sunColor * 1.15, smoothstep(0.9985, 0.9989, s) * mix(0.9, 1.0, moon));
  if(d.y > -0.05){
    // Thin brushed cloud high overhead.
    vec2 p = d.xz / (max(d.y, 0.0) + 0.2) * vec2(0.8, 1.5) + vec2(time * 0.004, 0.0);
    float veil = smoothstep(1.05 - clouds * 0.6, 1.4 - clouds * 0.6, fbm(p + fbm(p * 0.6)) * 1.6);
    col = mix(col, mix(cloudDark, cloudLit, 0.75), veil * smoothstep(0.12, 0.45, d.y) * mix(0.55, 0.95, smoothstep(0.75, 0.95, clouds)));
    // Two banks of cumulus; the nearer one drifts faster and stands taller.
    float az = atan(d.x, -d.z);
    vec2 toSun = normalize(vec2(sin(atan(sunDir.x, -sunDir.z) - az), 0.75)) * 0.09;
    for(int i = 0; i < 2; i++){
      float near = float(i);
      vec2 q = vec2(az * mix(2.6, 1.9, near) + time * mix(0.0015, 0.003, near), (d.y - 0.01) * mix(3.4, 2.5, near));
      float seed = mix(11.0, 4.0, near), tall = clouds * mix(0.75, 1.25, near);
      float body = bank(q, seed, tall);
      float cover = smoothstep(0.0, 0.035, body);
      if(cover > 0.0){
        float lit = (body - bank(q + toSun, seed, tall)) * 2.6 + 0.46 + brush * 0.3 + smoothstep(0.5, 0.0, body) * 0.25;
        vec3 cc = mix(cloudDark, mix(cloudDark, cloudLit, 0.6), smoothstep(0.1, 0.34, lit));
        cc = mix(cc, cloudLit, smoothstep(0.46, 0.64, lit));
        // Feet of the clouds melt into the haze.
        cc = mix(mix(low, cc, 0.35), cc, smoothstep(0.0, 0.4, q.y));
        cc = mix(mix(cc, mid, 0.3), cc, near);
        col = mix(col, cc, cover);
      }
    }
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
  garden: { low: "#5f9a3c", high: "#8fc04e", rock: "#9aa09a", hills: 9, near: 0.35, grass: 1, grassColor: "#79b843", rocks: 14 },
  field: { low: "#7fa746", high: "#b4c65a", rock: "#a5a294", hills: 11, near: 0.4, grass: 1, grassColor: "#9cc24c", rocks: 16 },
  desert: { low: "#dfb272", high: "#f2d294", rock: "#c58c5c", hills: 13, near: 0.7, grass: 0.03, grassColor: "#b3a852", rocks: 26 },
  wilderness: { low: "#c79c66", high: "#dbbb80", rock: "#a97e5c", hills: 24, near: 0.6, grass: 0.12, grassColor: "#a3aa50", rocks: 70 },
  river: { low: "#7ea348", high: "#a5bf5c", rock: "#9aa09c", hills: 12, near: 0.3, grass: 0.9, grassColor: "#83ba48", rocks: 34 },
  sea: { low: "#dcc08a", high: "#f0dca6", rock: "#94938e", hills: 12, near: 0.2, grass: 0.05, grassColor: "#9fae56", rocks: 34 },
  mountain: { low: "#7f9a56", high: "#a9b56c", rock: "#8d929a", hills: 42, near: 0.8, grass: 0.5, grassColor: "#8aae50", rocks: 80 },
  city: { low: "#cdb084", high: "#dfc79a", rock: "#b0a084", hills: 14, near: 0.15, grass: 0.06, grassColor: "#95ac52", rocks: 16 },
  temple: { low: "#d2c09a", high: "#e4d6b2", rock: "#b8aa8c", hills: 12, near: 0.1, grass: 0, grassColor: "#95ac52", rocks: 6 },
  palace: { low: "#c8b088", high: "#dac8a0", rock: "#b8aa8c", hills: 10, near: 0.05, grass: 0, grassColor: "#95ac52", rocks: 4 },
  village: { low: "#c2a672", high: "#d6bf88", rock: "#aa9c80", hills: 13, near: 0.25, grass: 0.3, grassColor: "#93b550", rocks: 24 },
  tomb: { low: "#80a04e", high: "#a4b866", rock: "#a29f98", hills: 16, near: 0.35, grass: 0.8, grassColor: "#82b44a", rocks: 40 },
  prison: { low: "#7c7680", high: "#8e8890", rock: "#7c7680", hills: 2, near: 0.04, grass: 0, grassColor: "#777", rocks: 0 },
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
  material.userData.finish = "ground";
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
  const material = new MeshStandardMaterial({ transparent: true, opacity: 0.96 });
  material.userData.finish = "water";
  const tones = {
    uDeep: { value: new Color("#1f7f96").lerp(new Color(light.top), 0.45) },
    uClear: { value: new Color("#6fd0c4").lerp(new Color(light.mid), 0.45) },
    uSky: { value: new Color(light.low).lerp(new Color(light.mid), 0.4) },
    uFoam: { value: new Color("#ffffff").lerp(new Color(light.low), 0.35) },
  };
  for (const tone of [tones.uDeep, tones.uClear]) tone.value.multiplyScalar(light.level * 0.85);
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uTime = clock.time;
    shader.uniforms.uSwell = clock.swell;
    Object.assign(shader.uniforms, tones);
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
uniform float uTime, uSwell; uniform vec3 uDeep, uClear, uSky, uFoam; varying vec3 vW; varying vec3 vN;`)
      .replace("#include <opaque_fragment>", `
float wDist = length(vViewPosition);
vec2 wp = vW.xz * vec2(.55, 1.15);
float w1 = pNoise(vec3(wp * .8 + vec2(uTime * .12, 0.), uTime * .16));
float w2 = pNoise(vec3(wp * 2.4 - vec2(uTime * .1, uTime * .07), uTime * .22));
float wBody = w1 * .65 + w2 * .35;
vec3 wEye = normalize(cameraPosition - vW);
float wGlance = pow(1. - max(dot(normalize(vN * vec3(1.6, 1., 1.6)), wEye), 0.), 2.5);
vec3 water = mix(uDeep, uClear, smoothstep(.34, .42, wBody) * .4 + smoothstep(.56, .62, wBody) * .35);
water = mix(water, uSky, smoothstep(.3, .75, wGlance + (wBody - .5) * .5) * .72);
// Lines of white where ripples meet, and caps on big waves.
float wLine = abs(w1 - w2 * .6 - .2);
float wFoam = smoothstep(.022, .008, wLine) * smoothstep(34., 6., wDist) * .7;
wFoam = max(wFoam, smoothstep(.155, .175, vW.y / max(uSwell, .8) + (w2 - .5) * .16 + (w1 - .5) * .1) * smoothstep(1.1, 2.2, uSwell) * smoothstep(.57, .64, wBody) * .85);
outgoingLight = mix(water, uFoam, wFoam);
#include <opaque_fragment>`);
  };
  const mesh = new Mesh(geometry, material);
  mesh.position.y = level;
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
  // The strength is written into the shader, so each strength needs a program of its own.
  material.customProgramCacheKey = () => `wind-${strength}-${byHeight}`;
  material.userData.finish = "leaf";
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
      const w = 0.042 * (1 - t * 0.9) * (wheat && j === 3 ? 6 : 1);
      const bend = lean * t * t;
      for (const s of [-1, 1]) {
        position.push(ox + Math.cos(a) * bend - Math.sin(a) * w * s, tall * t, oz + Math.sin(a) * bend + Math.cos(a) * w * s);
        const shade = 0.7 + t * 0.42;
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
  const base = new Color(wheat ? "#eabf55" : soil.grassColor);
  const c = new Color();
  for (let i = 0; i < count; i += 1) {
    const r = 1.2 + next() ** 0.62 * 27;
    const a = next() * 6.283;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = height(x, z);
    const clump = noise(x * 0.35, z * 0.35, 12);
    const lying = (land === "sea" && z < -1) || (land === "river" && h < -0.25);
    const size = lying ? 0 : (wheat ? 0.95 : 0.4) * (0.45 + clump * 1.1) * (r < 3.6 && !wheat ? 0.55 : 1) * (wheat && r < 4.5 ? 0.12 : 1);
    matrix.compose(new Vector3(x, h - 0.02, z), quaternion.setFromAxisAngle(up, next() * 6.283), new Vector3(size, size, size));
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, c.copy(base).offsetHSL((next() - 0.5) * 0.04, 0, (next() - 0.5) * 0.1 + (clump - 0.5) * 0.08));
  }
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/** Drifts of small wild flowers through the grass. */
export function makeFlowers(land: Land, seed: number, height: (x: number, z: number) => number, amount: number): InstancedMesh | null {
  const count = Math.round(amount * Math.max(0, SOIL[land].grass - 0.1));
  if (count < 10) return null;
  const position: number[] = [];
  const normal: number[] = [];
  const colors: number[] = [];
  const triangle = (points: number[][], tone: number[]) => {
    for (const point of points) {
      position.push(...point);
      normal.push(0, 1, 0);
      colors.push(...tone);
    }
  };
  for (let i = 0; i < 5; i += 1) {
    const at = (turn: number, r: number, y: number) => [Math.cos((i / 5) * 6.283 + turn) * r, y, Math.sin((i / 5) * 6.283 + turn) * r];
    triangle([[0, 0.3, 0], at(0.5, 0.05, 0.315), at(-0.5, 0.05, 0.315)], [1, 1, 1]);
    triangle([at(-0.5, 0.05, 0.315), at(0.5, 0.05, 0.315), at(0, 0.075, 0.31)], [1, 1, 1]);
    triangle([[0, 0.325, 0], at(0.63, 0.018, 0.32), at(-0.63, 0.018, 0.32)], [1.1, 0.75, 0.2]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const mesh = new InstancedMesh(geometry, windy(new MeshStandardMaterial({ vertexColors: true, side: DoubleSide }), 0.16, true), count);
  const next = random(seed + 57);
  const tones = ["#fffaf0", "#ffe26a", "#ff9fb0", "#b9a5f0", "#ff8464"].map((tone) => new Color(tone));
  const matrix = new Matrix4();
  const quaternion = new Quaternion();
  const tilt = new Vector3();
  for (let i = 0; i < count; i += 1) {
    const r = 1.6 + next() ** 0.7 * 20;
    const a = next() * 6.283;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const h = height(x, z);
    const drift = noise(x * 0.28 + 40, z * 0.28, 21);
    const hidden = drift < 0.42 || (land === "river" && h < -0.25);
    const size = hidden ? 0 : 0.75 + next() * 0.7;
    // Faces lean towards the audience so the petals can be seen.
    quaternion.setFromAxisAngle(tilt.set(1, 0, (next() - 0.5) * 0.8).normalize(), 0.55 + next() * 0.4);
    matrix.compose(new Vector3(x, h, z), quaternion, new Vector3(size, size, size));
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, tones[Math.floor(noise(x * 0.16, z * 0.16 + 70, 33) * 3 + next() * 2.4) % tones.length]);
  }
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
  const bark = surface("wood", kind === "palm" ? "#a07c50" : "#84644a", 2, { relief: 1.4 });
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
    const fronds = new InstancedMesh(frond, windy(new MeshStandardMaterial({ color: "#74ac42", side: DoubleSide }), 0.05, false), 17);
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
  leaf.setAttribute("position", new Float32BufferAttribute([0, -0.04, 0, 0.085, 0.03, 0.02, 0.06, 0.13, 0.01, 0, 0.18, 0, -0.06, 0.13, 0.01, -0.085, 0.03, 0.02], 3));
  // Each dab of leaves faces out from the middle of its clump, so a whole clump catches the light together.
  leaf.setAttribute("normal", new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  leaf.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]);
  const foliage = new InstancedMesh(leaf, windy(new MeshStandardMaterial({ side: DoubleSide, roughness: 0.72 }), 0.022, false), leaves);
  const matrix = new Matrix4();
  const q = new Quaternion();
  const c = new Color();
  const tint = new Color(kind === "olive" ? "#7fae4c" : "#4a8a4c");
  for (let i = 0; i < leaves; i += 1) {
    const [centre, radius] = clusters[i % clusters.length];
    const d = new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).normalize();
    const p = centre.clone().addScaledVector(d, radius * next() ** 0.38);
    q.setFromUnitVectors(new Vector3(0, 0, 1), d.clone().add(new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).multiplyScalar(0.5)).normalize());
    const size = 0.75 + next() * 0.8;
    matrix.compose(p, q, new Vector3(size, size, size));
    foliage.setMatrixAt(i, matrix);
    foliage.setColorAt(i, c.copy(tint).offsetHSL((next() - 0.5) * 0.03 - d.y * 0.012, 0, d.y * 0.05 + (next() - 0.5) * 0.05));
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
