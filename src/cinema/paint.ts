import { AdditiveBlending, Color, CustomBlending, type Material, type Mesh, MeshStandardMaterial, NormalBlending, type Object3D, OneFactor, OneMinusSrcAlphaFactor, SrcAlphaFactor, ZeroFactor } from "three";
import type { Light } from "@/cinema/nature";

/** Light shared by every painted surface. The engine updates it when the set or the weather changes. */
export const palette = {
  /** Turns the strength of the sun into 1 for a surface that faces it. */
  key: { value: 1 },
  shade: { value: new Color("#8c96c4") },
  level: { value: 1 },
  /** 1 when a later pass reads the ink mask from alpha; without one the canvas itself would turn see-through. */
  mask: { value: 0 },
};

export function setPalette(light: Light, power: number): void {
  palette.key.value = Math.PI / Math.max(power, 0.9);
  palette.shade.value.set(light.shade);
  palette.level.value = light.level;
}

export type Finish = "solid" | "skin" | "cloth" | "leaf" | "ground" | "water";

const PARS = /* glsl */ `#include <common>
uniform float pKey, pLevel, pMask; uniform vec3 pShade; varying vec3 vPaint;
float pHash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float pNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(pHash(i), pHash(i + vec3(1,0,0)), f.x), mix(pHash(i + vec3(0,1,0)), pHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(pHash(i + vec3(0,0,1)), pHash(i + vec3(1,0,1)), f.x), mix(pHash(i + vec3(0,1,1)), pHash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

/** Replaces the measured light with two flat washes: a warm one in the sun and a cool one in the shade. */
const WASH = /* glsl */ `
#ifndef PAINT_WATER
{
  vec3 pBase = diffuseColor.rgb;
  vec3 pLight = reflectedLight.directDiffuse / max(material.diffuseColor, vec3(.002)) * pKey;
  float pSum = dot(pLight, vec3(.3, .5, .2));
  float pWash = pNoise(vPaint * vec3(1.3, 2.1, 1.3)) * .65 + pNoise(vPaint * 6.5) * .35 - .5;
  float pAmount = pSum + pWash * PAINT_BRUSH;
  float pBand = smoothstep(.13, .13 + PAINT_EDGE, pAmount) * .74 + smoothstep(.52, .52 + PAINT_EDGE * 1.6, pAmount) * .26;
  vec3 pUp = inverseTransformDirection(normal, viewMatrix);
  vec3 pHue = mix(vec3(1.), pLight / max(pSum, .02), .7 * smoothstep(.02, .15, pSum));
  vec3 pDark = pBase * mix(pShade, vec3(dot(pShade, vec3(.3, .5, .2))), .3) * (1.42 + .26 * pUp.y);
  vec3 pLit = pBase * min(pHue, vec3(1.5)) * pLevel;
  outgoingLight = mix(pDark, pLit, pBand) * (1. + pWash * .13);
  outgoingLight += pBase * pHue * min(max(pSum - 1.3, 0.) * .12, .5);
  #ifdef PAINT_RIM
    float pEdge = 1. - max(dot(normal, normalize(vViewPosition)), 0.);
    outgoingLight += pBase * pHue * smoothstep(.62, .74, pEdge) * smoothstep(-.1, .6, pUp.y) * .22;
  #endif
  #ifdef PAINT_SHINE
    vec3 pHalf = reflect(-normalize(vViewPosition), normal);
    outgoingLight += vec3(1., .93, .74) * smoothstep(.55, .62, pHalf.y + pWash * .2) * .42;
  #endif
  outgoingLight += totalEmissiveRadiance;
}
#endif
#include <opaque_fragment>
gl_FragColor.a *= mix(1., PAINT_INK, pMask);`;

/** Turns one realistic material into gouache, keeping whatever movement it already has. */
export function paint(material: MeshStandardMaterial, finish: Finish = "solid"): void {
  if (material.userData.painted) return;
  material.userData.painted = true;
  const shine = material.metalness > 0.5;
  material.metalness = 0;
  material.roughness = 1;
  material.normalScale.multiplyScalar(finish === "leaf" ? 0 : 0.45);
  const defines = [
    `#define PAINT_BRUSH ${finish === "skin" ? ".03" : finish === "cloth" ? ".09" : finish === "solid" ? ".16" : ".34"}`,
    `#define PAINT_EDGE ${finish === "ground" ? ".2" : finish === "skin" ? ".34" : finish === "leaf" ? ".12" : finish === "cloth" ? ".17" : ".07"}`,
    // Alpha tells the ink pass how strongly to outline; glass and water must keep theirs for blending.
    `#define PAINT_INK ${material.transparent ? "1." : finish === "solid" || finish === "skin" || finish === "cloth" ? "1." : "0."}`,
    finish === "solid" || finish === "cloth" ? "#define PAINT_RIM" : "",
    finish === "water" ? "#define PAINT_WATER" : "",
    shine ? "#define PAINT_SHINE" : "",
  ].filter(Boolean).join("\n");
  const before = material.onBeforeCompile;
  const inner = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.pKey = palette.key;
    shader.uniforms.pShade = palette.shade;
    shader.uniforms.pLevel = palette.level;
    shader.uniforms.pMask = palette.mask;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPaint;")
      .replace("#include <project_vertex>", `#include <project_vertex>
#ifdef USE_INSTANCING
vPaint = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
#else
vPaint = (modelMatrix * vec4(transformed, 1.)).xyz;
#endif`);
    shader.fragmentShader = `${defines}\n${shader.fragmentShader}`
      .replace("#include <common>", PARS)
      // Leaves and grass are lit as one rounded mass, so both sides of a leaf share a normal.
      .replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>${finish === "leaf" ? "\nnormal *= faceDirection;" : ""}`)
      .replace("#include <opaque_fragment>", WASH);
  };
  material.customProgramCacheKey = () => `${inner}|${defines}`;
}

/** Lets glows and flames colour the picture without touching the ink mask underneath them. */
function keepMask(material: Material): void {
  if (!material.transparent || (material.blending !== NormalBlending && material.blending !== AdditiveBlending)) return;
  material.blendSrc = SrcAlphaFactor;
  material.blendDst = material.blending === AdditiveBlending ? OneFactor : OneMinusSrcAlphaFactor;
  material.blendSrcAlpha = ZeroFactor;
  material.blendDstAlpha = OneFactor;
  material.blending = CustomBlending;
}

/** Paints everything in a finished set. */
export function paintAll(root: Object3D): void {
  root.traverse((object) => {
    const { material } = object as Mesh;
    for (const item of Array.isArray(material) ? material : [material]) {
      if (!item) continue;
      if (item instanceof MeshStandardMaterial) paint(item, item.userData.finish as Finish | undefined);
      keepMask(item);
    }
  });
}
