import { Color, type PerspectiveCamera, ShaderMaterial, type WebGLRenderer, type WebGLRenderTarget } from "three";
import { FullScreenQuad, Pass } from "three/examples/jsm/postprocessing/Pass.js";

/**
 * A film camera lens: soft focus behind and in front of the subject, and a gentle colour grade
 * that cools the shadows and warms the light.
 */
export class LensPass extends Pass {
  private material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      image: { value: null }, depth: { value: null }, near: { value: 0.1 }, far: { value: 900 }, aspect: { value: 1 },
      focus: { value: 5 }, blur: { value: 0 }, cool: { value: new Color("#b3c9dc") }, warm: { value: new Color("#fff0d8") },
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
uniform sampler2D image, depth;
uniform float near, far, aspect, focus, blur;
uniform vec3 cool, warm;
varying vec2 vUv;
float circle(vec2 uv){
  float z = near * far / (far - texture2D(depth, uv).x * (far - near));
  return clamp((abs(z - focus) / z - 0.12) * 1.25, 0.0, 1.0) * blur;
}
void main(){
  vec4 base = texture2D(image, vUv);
  vec3 color = base.rgb;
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
  float light = dot(color, vec3(0.2126, 0.7152, 0.0722));
  vec3 tint = mix(cool, warm, smoothstep(0.02, 0.5, light));
  color = mix(vec3(light), color, 1.1) * tint / dot(tint, vec3(0.2126, 0.7152, 0.0722));
  gl_FragColor = vec4(max(color, 0.0), base.a);
}`,
  });
  private quad = new FullScreenQuad(this.material);
  /** What the camera is focused on (metres) and how shallow the focus is (0 = everything sharp). */
  focus = 5;
  blur = 0;

  constructor(private camera: PerspectiveCamera) {
    super();
  }

  override render(renderer: WebGLRenderer, write: WebGLRenderTarget, read: WebGLRenderTarget) {
    const u = this.material.uniforms;
    u.image.value = read.texture;
    u.depth.value = read.depthTexture;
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
