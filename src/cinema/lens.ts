import { Color, type PerspectiveCamera, ShaderMaterial, Vector2, type WebGLRenderer, type WebGLRenderTarget } from "three";
import { FullScreenQuad, Pass } from "three/examples/jsm/postprocessing/Pass.js";

/**
 * The animator's table: scenery melts into brush strokes, coloured ink follows every outline,
 * and close shots soften what is behind the subject. Everything sits on faintly grained paper.
 */
export class LensPass extends Pass {
  private material = new ShaderMaterial({
    defines: {} as Record<string, string>,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      image: { value: null }, depth: { value: null }, near: { value: 0.1 }, far: { value: 900 }, aspect: { value: 1 }, pixel: { value: new Vector2(1, 1) },
      focus: { value: 5 }, blur: { value: 0 }, cool: { value: new Color("#c9d3ea") }, warm: { value: new Color("#fff6e4") },
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
uniform sampler2D image, depth;
uniform float near, far, aspect, focus, blur;
uniform vec3 cool, warm;
uniform vec2 pixel;
varying vec2 vUv;
float distanceAt(vec2 uv){ return near * far / (far - texture2D(depth, uv).x * (far - near)); }
float circle(vec2 uv){
  float z = distanceAt(uv);
  return clamp((abs(z - focus) / z - 0.12) * 1.25, 0.0, 1.0) * blur;
}
#ifdef BRUSH
// Kuwahara filter: each point takes the calmest of four neighbouring patches, like one dab of a flat brush.
vec3 dab(vec2 uv, float size){
  vec3 best = vec3(0.0); float calm = 1e9;
  for(int k = 0; k < 4; k++){
    vec2 way = vec2(k == 0 || k == 3 ? 1.0 : -1.0, k < 2 ? 1.0 : -1.0);
    vec3 sum = vec3(0.0), square = vec3(0.0);
    for(int y = 0; y < 4; y++) for(int x = 0; x < 4; x++){
      vec3 c = min(texture2D(image, uv + vec2(x, y) * way * pixel * size).rgb, vec3(4.0));
      sum += c; square += c * c;
    }
    sum /= 16.0; square = abs(square / 16.0 - sum * sum);
    float spread = square.r + square.g + square.b;
    if(spread < calm){ calm = spread; best = sum; }
  }
  return best;
}
#endif
// Ink where depth jumps, coloured from whatever is in front. The scene's alpha says what may be inked.
float ink(vec2 uv, float z, float own){
  float front = z, amount = own, jump = 0.0;
  vec2 way = pixel * mix(1.25, 0.8, smoothstep(6.0, 30.0, z));
  for(int k = 0; k < 4; k++){
    vec2 side = k == 0 ? vec2(1.0, 0.0) : k == 1 ? vec2(0.0, 1.0) : k == 2 ? vec2(0.7) : vec2(0.7, -0.7);
    vec2 a = uv + side * way, b = uv - side * way;
    float za = distanceAt(a), zb = distanceAt(b);
    jump = max(jump, abs(za + zb - 2.0 * z) / min(z, min(za, zb)));
    if(za < front){ front = za; amount = texture2D(image, a).a; }
    if(zb < front){ front = zb; amount = texture2D(image, b).a; }
  }
  return smoothstep(0.012, 0.04, jump) * amount * smoothstep(60.0, 14.0, front);
}
void main(){
  vec4 base = texture2D(image, vUv);
  vec3 color = base.rgb;
  float z = distanceAt(vUv);
  #ifdef BRUSH
    // People and props stay crisp like cel drawings; scenery is painted more loosely the further it is.
    float loose = mix(0.55, 1.25, smoothstep(5.0, 28.0, z)) * mix(1.0, 0.45, base.a * step(z, 24.0));
    color = dab(vUv, loose);
  #endif
  if(blur > 0.0002){
    float size = circle(vUv);
    if(size > 0.0006){
      vec3 sum = min(color, vec3(5.0)); float total = 1.0;
      for(int i = 1; i < 30; i++){
        float r = sqrt(float(i) / 30.0) * size, a = float(i) * 2.39996;
        vec2 uv = vUv + vec2(cos(a) / aspect, sin(a)) * r;
        // Sharp things in front must not smear into the soft background.
        float w = smoothstep(0.0, 1.0, circle(uv) / max(r, 0.0001));
        sum += min(texture2D(image, uv).rgb, vec3(5.0)) * w; total += w;
      }
      color = sum / total;
    }
  }
  float line = ink(vUv, z, base.a);
  color = mix(color, color * vec3(0.34, 0.27, 0.3), line * 0.8 * (1.0 - smoothstep(0.0, 0.01, blur > 0.0002 ? circle(vUv) : 0.0)));
  float light = dot(color, vec3(0.2126, 0.7152, 0.0722));
  vec3 tint = mix(cool, warm, smoothstep(0.02, 0.5, light));
  color = mix(vec3(light), color, 1.08) * tint / dot(tint, vec3(0.2126, 0.7152, 0.0722));
  // Paper: fixed to the page, never moving.
  vec2 grain = floor(gl_FragCoord.xy / 1.5);
  color *= 0.985 + 0.03 * fract(sin(dot(grain, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(max(color, 0.0), 1.0);
}`,
  });
  private quad = new FullScreenQuad(this.material);
  /** What the camera is focused on (metres) and how shallow the focus is (0 = everything sharp). */
  focus = 5;
  blur = 0;

  /** `brushed` adds the brush strokes; without it only the ink and colour are drawn. */
  constructor(private camera: PerspectiveCamera, brushed: boolean) {
    super();
    if (brushed) this.material.defines.BRUSH = "";
  }

  override render(renderer: WebGLRenderer, write: WebGLRenderTarget, read: WebGLRenderTarget) {
    const u = this.material.uniforms;
    u.image.value = read.texture;
    u.depth.value = read.depthTexture;
    // Strokes and lines keep the same size on the page whatever the screen density.
    u.pixel.value.set(1 / read.width, 1 / read.height).multiplyScalar(Math.max(0.8, read.height / 900));
    u.near.value = this.camera.near;
    u.far.value = this.camera.far;
    u.aspect.value = this.camera.aspect;
    u.focus.value = this.focus;
    u.blur.value = this.blur;
    renderer.setRenderTarget(this.renderToScreen ? null : write);
    this.quad.render(renderer);
  }

  override dispose() {
    this.material.dispose();
    this.quad.dispose();
  }
}
