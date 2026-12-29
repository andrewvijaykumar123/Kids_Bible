import {
  Color, DepthTexture, DirectionalLight, FogExp2, Group, HalfFloatType, type LineBasicMaterial, type LineSegments, type Mesh, type MeshStandardMaterial, type Material, NeutralToneMapping, type Object3D, PCFSoftShadowMap, PerspectiveCamera, PointLight, Scene,
  type ShaderMaterial, type SkinnedMesh, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import type { SceneSpec } from "@/components/scene/spec";
import type { Shot } from "@/cinema/film";
import { LensPass } from "@/cinema/lens";
import {
  clock, groundHeight, LIGHTS, makeDust, makeEmbers, makeFlowers, makeGrass, makeGround, makeRain, makeRays, makeRocks, makeSky, makeSparkles, makeWater, sunDirection, type Weather,
} from "@/cinema/nature";
import { builder, castAnimals, loadActors, makeActor, makeHerd, restPictures } from "@/cinema/actors";
import { paintAll, palette, setPalette } from "@/cinema/paint";
import { makePerson, type Person } from "@/cinema/people";
import { makePlace } from "@/cinema/places";
import { boat as makeBoat, makeProp, type Prop } from "@/cinema/props";
import { Score, type SoundLevel } from "@/cinema/score";
import { audioOutput } from "@/lib/sfx";

export type Quality = "high" | "medium" | "low";

const LEVELS = {
  high: { ratio: 1.75, ground: 210, grass: 15000, leaves: 5200, shadow: 2048, head: 0.0046, drops: 2600, motes: 170, flowers: 1500, post: "painted" },
  medium: { ratio: 1.3, ground: 140, grass: 6500, leaves: 2200, shadow: 1024, head: 0.0078, drops: 1300, motes: 90, flowers: 700, post: "ink" },
  low: { ratio: 0.85, ground: 90, grass: 1800, leaves: 900, shadow: 0, head: 0.011, drops: 600, motes: 40, flowers: 250, post: null },
} as const;

/** Props big enough to stand behind the actors rather than beside them. */
const LARGE = new Set(["ark", "boat", "wall", "tent", "tree", "cross", "chariot", "throne", "camel", "ladder", "cloud", "star", "rainbow", "altar"]);

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
}

function release(root: Object3D): void {
  root.traverse((object) => {
    const mesh = object as Mesh;
    mesh.geometry?.dispose();
    (mesh as Partial<SkinnedMesh>).skeleton?.dispose();
    const list = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    list.forEach((material: Material) => {
      // Each surface has its own copy of the relief texture.
      (material as MeshStandardMaterial).normalMap?.dispose();
      material.dispose();
    });
  });
}

interface Stage {
  root: Group;
  people: Array<{ person: Person; at: Vector3 }>;
  props: Array<{ prop: Prop; at: Vector3 }>;
  ticks: Array<(time: number, delta: number) => void>;
  height: (x: number, z: number) => number;
  floating: Group | null;
  flash: boolean;
  shake: boolean;
  sun: DirectionalLight;
  power: number;
  indoors: boolean;
  spec: SceneSpec;
  sky: ShaderMaterial;
  rain: LineSegments | null;
  swell: number;
  /** 0 in the storm, 1 once it has passed. */
  peace: number;
}

/** Where a thing in the scene is on screen, as fractions of its width and height. */
export interface Pin {
  x: number;
  y: number;
  shown: boolean;
}

export class CinemaEngine {
  private renderer: WebGLRenderer;
  private camera = new PerspectiveCamera(38, 1, 0.1, 900);
  private scene = new Scene();
  private composer: EffectComposer | null = null;
  private lens: LensPass | null = null;
  private score: Score | null = null;
  private sound: SoundLevel = "off";
  private calm = false;
  /** A soft light beside the camera, as on a film set, so faces read in dark scenes. */
  private key = new PointLight("#ffe9cf", 0, 12, 1.6);
  /** Look-around position: turn, tilt and distance. */
  private free = { turn: 0.35, tilt: 0.24, far: 1 };
  private pin = new Vector3();
  private tone = new Color();
  onPins: ((pins: Pin[]) => void) | null = null;
  private stage: Stage | null = null;
  private job = 0;
  private frame = 0;
  private last = 0;
  private drawn = 0;
  private shotStart = 0;
  private shot: Shot = { move: "crane" };
  private ambient = true;
  private still = false;
  private slow = { frames: 0, time: 0, strikes: 0 };
  private at = new Vector3(0, 4, 14);
  private look = new Vector3(0, 1.2, 0);
  private observer: ResizeObserver;
  private level: (typeof LEVELS)[Quality];

  constructor(
    private host: HTMLElement,
    private quality: Quality,
    private onSlow: () => void,
    onLost: () => void,
  ) {
    this.level = LEVELS[quality];
    this.renderer = new WebGLRenderer({ antialias: quality !== "low", powerPreference: "high-performance" });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = this.level.shadow > 0;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.renderer.domElement.addEventListener("webglcontextlost", onLost, { once: true });
    host.append(this.renderer.domElement);
    this.scene.add(this.key);
    palette.mask.value = this.level.post ? 1 : 0;
    if (this.level.post) {
      const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4, depthTexture: new DepthTexture(4, 4) });
      this.composer = new EffectComposer(this.renderer, target);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.lens = new LensPass(this.camera, this.level.post === "painted");
      this.composer.addPass(this.lens);
      if (this.level.post === "painted") this.composer.addPass(new UnrealBloomPass(new Vector2(4, 4), 0.2, 0.7, 0.96));
      this.composer.addPass(new OutputPass());
    }
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
    document.addEventListener("visibilitychange", this.wake);
    this.wake();
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, this.ambient ? Math.min(1.25, this.level.ratio) : this.level.ratio);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    // Taller screens need a wider lens to keep everyone in frame.
    this.camera.fov = this.camera.aspect < 0.8 ? 56 : this.camera.aspect < 1.3 ? 46 : 36;
    this.camera.updateProjectionMatrix();
  }

  private wake = () => {
    cancelAnimationFrame(this.frame);
    const visible = document.visibilityState === "visible";
    this.score?.setLevel(visible ? this.sound : "off");
    if (visible) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.loop);
    }
  };

  /** `ambient` is the quiet backdrop; films run at full frame rate and resolution. */
  setMode(options: { ambient: boolean; still: boolean }) {
    this.ambient = options.ambient;
    this.still = options.still;
    this.resize();
  }

  setSound(level: SoundLevel) {
    this.sound = level;
    if (level === "off") this.score?.setLevel("off");
    else this.play();
  }

  private play() {
    const audio = audioOutput();
    if (!audio || !this.stage || this.sound === "off") return;
    if (!this.score) {
      this.score = new Score(audio.ctx, audio.out, this.stage.spec);
      if (this.calm) this.score.calm();
    }
    this.score.setLevel(this.sound);
  }

  /** Ends the storm, or brings it back when the film is rewound. */
  setCalm(calm: boolean) {
    if (calm === this.calm) return;
    this.calm = calm;
    if (calm) this.score?.calm();
    else {
      this.score?.dispose();
      this.score = null;
      this.play();
    }
  }

  /** Looks around by hand; `zoom` above 0 moves closer. */
  turn(x: number, y: number, zoom: number) {
    const { free } = this;
    free.turn += x;
    free.tilt = Math.max(0.04, Math.min(0.95, free.tilt + y));
    free.far = Math.max(0.55, Math.min(1.7, free.far * (1 - zoom)));
  }

  setShot(shot: Shot, cut: boolean) {
    if (shot.move === "free" && (this.shot.move !== "free" || this.shot.prop !== shot.prop)) {
      const x = this.stage?.props[shot.prop ?? -1]?.at.x ?? 0;
      this.free = { turn: x > 0 ? -0.3 : 0.35, tilt: 0.24, far: 1 };
    }
    this.shot = shot;
    this.shotStart = performance.now() / 1000;
    if (cut) this.place(0, 1);
  }

  /** Builds a set in small steps so the page stays responsive. Resolves false when a newer scene took over. */
  async setScene(spec: SceneSpec, key: string): Promise<boolean> {
    this.job += 1;
    const job = this.job;
    const current = () => job === this.job;
    const root = new Group();
    const stage = await this.build(spec, hash(key), key, root, current);
    if (!stage) {
      release(root);
      return false;
    }
    if (this.stage) {
      this.scene.remove(this.stage.root);
      release(this.stage.root);
      this.stage = null;
    }
    this.score?.dispose();
    this.score = null;
    this.scene.add(root);
    // Shaders depend on where they draw, so compile against the same target the film uses.
    this.renderer.setRenderTarget(this.composer?.renderTarget1 ?? null);
    const compiled = this.renderer.compileAsync(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    await compiled;
    if (!current()) {
      this.scene.remove(root);
      release(root);
      return false;
    }
    this.stage = stage;
    this.last = performance.now();
    this.setShot(this.shot, true);
    this.play();
    return true;
  }

  private async build(spec: SceneSpec, seed: number, key: string, root: Group, current: () => boolean): Promise<Stage | null> {
    const breathe = async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
      return current();
    };
    const flood = /noah|flood|rainbow/u.test(key);
    const babel = key.includes("babel");
    const room = /last-supper|washes-the-feet|waiting-together|^pentecost|thomas-sees|the-passover|mary-and-martha|mary-anoints|the-sinful-woman|elishas-oil|dorcas|eutychus|the-early-community|prays-for-his-friends|the-lost-coin|the-yeast|the-birthright/u.test(key);
    const meadow = key.startsWith("field-sheep");
    const actors = await loadActors(spec.figs.map(([kind]) => kind), spec.props, room ? "prison" : spec.land);
    if (!current()) return null;
    const light = LIGHTS[spec.sky];
    const night = spec.sky === "night";
    const wet = spec.sky === "storm" || spec.fx.includes("rain");
    const indoors = spec.land === "prison" || room;
    const ticks: Stage["ticks"] = [];
    this.renderer.toneMappingExposure = light.exposure;

    const sky = makeSky(light);
    ticks.push((time) => { sky.material.uniforms.time.value = time; });
    this.scene.fog = new FogExp2(new Color(light.low).lerp(new Color(light.mid), 0.35), light.haze);
    root.add(sky.mesh);

    const direction = sunDirection(light);
    const power = light.power * (indoors ? 0.15 : 1);
    setPalette(light, indoors ? 1.7 : light.power);
    const sun = new DirectionalLight(light.sun, power);
    sun.position.copy(direction).multiplyScalar(45);
    if (direction.y < 0.25) sun.position.y = 13;
    if (this.level.shadow) {
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(this.level.shadow);
      Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 5, far: 110 });
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.035;
    }
    root.add(sun, sun.target);

    const sailing = spec.land === "sea" && spec.props.includes("boat") && wet;
    const afloat = spec.land === "sea" && flood && spec.props.includes("ark") ? "ark" : sailing ? "boat" : null;
    const land = room ? "prison" : spec.land;
    const height = afloat ? () => 0 : groundHeight(land, seed);
    if (!afloat) {
      root.add(makeGround(land, seed, height, this.level.ground));
      if (!(await breathe())) return null;
      const wheat = spec.props.includes("wheat") && spec.land === "field";
      for (const extra of [makeGrass(land, seed, height, this.level.grass, wheat), wheat ? null : makeFlowers(land, seed, height, this.level.flowers), makeRocks(land, seed, height)]) if (extra) root.add(extra);
      if (!(await breathe())) return null;
      const place = makePlace(spec.land, seed, height, { night: night || spec.sky === "dusk", leaves: this.level.leaves, rich: this.quality === "high", room, home: builder(actors, night || spec.sky === "dusk") });
      root.add(place.group);
      ticks.push(...place.ticks);
    }
    if (spec.land === "sea" || spec.land === "river") root.add(makeWater(light, afloat ? 0 : spec.land === "sea" ? -0.22 : -0.42, Boolean(afloat)));
    clock.swell.value = afloat ? (wet ? 3.6 : 1.3) : spec.land === "sea" ? (wet ? 1.8 : 0.8) : 0.25;
    clock.wind.value = wet || spec.fx.includes("wind") ? 2.1 : 0.8;

    const floating = afloat ? new Group() : null;
    if (floating) root.add(floating);
    const holder = floating ?? root;
    const props: Stage["props"] = [];
    const people: Stage["people"] = [];
    const spots = { small: [[2.5, 0.5], [-2.9, 0.9], [4.1, -1.1]], large: [[4.6, -6.6], [-6.2, -8.2], [0.6, -10.5]] };
    let smalls = 0;
    let larges = 0;
    for (const [index, id] of spec.props.entries()) {
      if (id === "boat" && afloat === "boat") {
        const craft = makeBoat(true);
        floating!.add(craft.group);
        props.push({ prop: craft, at: new Vector3() });
        continue;
      }
      if (!(await breathe())) return null;
      // On open water only things of the sky and the ark itself can appear.
      if (afloat && !["ark", "star", "rainbow", "cloud", "dove", "raven"].includes(id)) {
        props.push({ prop: { group: new Group(), size: 2, aim: 1.4 }, at: new Vector3() });
        continue;
      }
      let prop = actors && makeHerd(actors, id, seed + index);
      if (!prop) {
        prop = makeProp(id, seed + index * 101, { night, burning: spec.props.includes("fire"), leaves: this.level.leaves, flood, babel, bush: key.includes("burning-bush") });
        if (actors) prop = castAnimals(actors, id, prop, seed + index);
      }
      const at = new Vector3();
      if (["star", "rainbow", "cloud", "dove", "raven", "ladder"].includes(id)) at.set(id === "ladder" ? 3 : 0, 0, id === "ladder" ? -5 : 0);
      else if (id === "ark" && afloat) at.set(0, -0.75, 0);
      else if (id === "boat") at.set(4.4, -0.42, -9);
      else if (LARGE.has(id) && (id !== "ark" || flood)) {
        const [x, z] = spots.large[larges % 3];
        larges += 1;
        at.set(id === "ark" ? x + 1 : id === "wall" ? 0 : x, 0, id === "ark" ? -13 : id === "wall" ? -11.5 : z);
        if (id === "cross") at.set(0.4, 0, -7.5);
        if (spec.land === "sea") at.z = -1.6;
        if (spec.land === "river") at.z = Math.max(-2.4, at.z);
        if (spec.land === "tomb") at.x = -5.4;
        if (indoors) at.set(Math.sign(at.x || 1) * 4.6, 0, -3.4);
      } else {
        const [x, z] = spots.small[smalls % 3];
        smalls += 1;
        at.set(x, 0, id === "sheep" ? z - 1.4 : z);
      }
      if (id !== "boat" && !afloat && at.y === 0) at.y = height(at.x, at.z);
      prop.group.position.copy(at);
      if (!["star", "rainbow", "cloud", "ladder", "wall"].includes(id)) prop.group.rotation.y = id === "ark" ? 0.32 : id === "boat" ? 0.5 : at.x > 0 ? -0.35 : 0.35;
      (id === "ark" && floating ? floating : root).add(prop.group);
      props.push({ prop, at: afloat === "ark" && id === "ark" ? new Vector3(0, 0.5, 0) : at });
    }

    if (afloat !== "ark")
      for (const [index, [kind, percent]] of spec.figs.entries()) {
        if (!(await breathe())) return null;
        const person = (actors && makeActor(actors, kind, seed + index * 37, spec.traits?.[index])) ?? makePerson(kind, seed + index * 37, this.level.head, spec.traits?.[index]);
        const x = afloat ? -1.6 + index * 1.25 : ((percent - 48) / 26) * 2.05;
        const z = afloat ? 0 : (index % 2 ? -0.85 : 0.15) - (kind === "angel" ? 0.8 : 0);
        const at = new Vector3(x, afloat ? 0.85 : height(x, z), z);
        person.group.position.copy(at);
        // Jesus is seen from behind or in profile, never as a detailed face.
        person.group.rotation.y = kind === "jesus" ? Math.PI * (x > 0 ? 1.16 : 0.84) : (x > 0.4 ? -0.6 : x < -0.4 ? 0.6 : 0.15) + ((seed >> index) % 5) * 0.05;
        if (meadow) {
          // Clear of the landing page panel and turned to the audience, beside the flock.
          person.group.position.x += 0.85;
          person.group.rotation.y -= 0.42;
        }
        holder.add(person.group);
        people.push({ person, at });
      }
    if (!(await breathe())) return null;

    const weather: Weather[] = [];
    const rain = spec.fx.includes("rain") ? makeRain(seed, this.level.drops) : null;
    if (rain) weather.push(rain);
    if (spec.fx.includes("embers") || spec.sky === "fire") weather.push(makeEmbers(seed, this.level.motes));
    if (spec.fx.includes("sparkles")) weather.push(makeSparkles(seed, this.level.motes));
    if (!wet) weather.push(makeDust(seed, this.level.motes));
    for (const item of weather) {
      root.add(item.object);
      ticks.push(item.tick);
    }
    if ((spec.fx.includes("rays") || spec.sky === "gold" || indoors) && !wet) root.add(makeRays(direction, light.sun, 0.09));
    paintAll(root);
    for (const { person } of people) ticks.push(person.tick);
    for (const { prop } of props) if (prop.tick) ticks.push(prop.tick);
    return { root, people, props, ticks, height, floating, flash: spec.fx.includes("flash"), shake: spec.fx.includes("shake"), sun, power, indoors, spec, sky: sky.material, rain: (rain?.object as LineSegments | undefined) ?? null, swell: clock.swell.value, peace: 0 };
  }

  /** Works out where the camera should be `t` seconds into the shot. */
  private frameShot(t: number): { at: Vector3; look: Vector3; focus?: Vector3 } {
    const stage = this.stage!;
    // Aboard a boat the sail would block a shot past someone's shoulder.
    const move = stage.floating && this.shot.move === "behind" ? "push" : this.shot.move;
    const ease = 1 - Math.exp(-t * 0.16);
    const lift = stage.floating ? stage.floating.position.y : 0;
    const wide = this.camera.aspect < 0.8 ? 1.28 : 1;
    const big = stage.people.length === 0 ? 2.6 : 1;
    const person = stage.people[this.shot.figure ?? 0] ?? stage.people[0];
    const prop = stage.props[this.shot.prop ?? 0];
    const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
    let at: Vector3;
    let look: Vector3;
    let focus: Vector3 | undefined;
    if (move === "free") {
      const target = this.shot.prop === undefined ? undefined : prop;
      look = target ? target.at.clone().add(v(0, target.prop.aim, 0)) : v(0, 1.25 * big, -0.5);
      const r = (target ? target.prop.size * (target.prop.size > 4 ? 1.9 : 3) : 7.4 * big) * wide * this.free.far;
      const { turn, tilt } = this.free;
      at = look.clone().add(v(Math.sin(turn) * Math.cos(tilt) * r, Math.sin(tilt) * r, Math.cos(turn) * Math.cos(tilt) * r));
      if (target) focus = look;
    } else if (move === "orbit" && prop) {
      const r = prop.prop.size * (prop.prop.size > 4 ? 2.1 : 2.75) * wide;
      const a = (prop.at.x > 0 ? -0.5 : 0.5) + ease * 0.55 * (prop.at.x > 0 ? 1 : -1);
      look = prop.at.clone().add(v(0, prop.prop.aim, 0));
      at = look.clone().add(v(Math.sin(a) * r, Math.max(0.35, prop.prop.size * 0.34), Math.cos(a) * r));
      focus = look;
    } else if ((move === "push" || move === "behind") && person) {
      const h = person.person.height;
      if (move === "push") {
        const side = person.at.x > 0 ? -1 : 1;
        look = person.at.clone().add(v(0, h * 0.8, 0));
        at = look.clone().add(v(side * (1.15 - ease * 0.5), 0.12, (4 - ease * 1.15) * wide));
        focus = look;
      } else {
        look = v(person.at.x * 0.3, h * 0.9 + person.at.y + 0.25, -9);
        at = person.at.clone().add(v(1.05 - ease * 0.7, h * 0.92 + 0.14, (3 + ease * 0.4) * wide));
        focus = person.at.clone().add(v(0, h * 0.9, 0));
      }
    } else if (move === "poster") {
      at = v(-1.35 * big, 1.75 * big, (big > 1 ? 8.4 : 7.8) * wide * big);
      look = v(0.35, (big > 1 ? 1.45 : 1.3) * big, -2.5);
    } else if (move === "low") {
      at = v(-2.8 + ease * 1.7, 0.55, 6.4 * wide * big);
      look = v(0.3, 1.75 * big, -2);
    } else if (move === "aerial") {
      const a = -0.65 + ease * 0.8;
      at = v(Math.sin(a) * 15 * big, 8.5 * big - ease * 1.5, Math.cos(a) * 15 * big);
      look = v(0, 1, -3);
    } else if (move === "track") {
      at = v((-4.8 + ease * 6) * big, 1.75 * big, 8.2 * wide * big);
      look = v(-0.6 + ease * 1.1, 1.35 * big, -1.5);
    } else if (move === "two") {
      at = v(2.4 - ease * 1.4, 1.65 * big, (5.4 - ease * 0.6) * wide * big);
      look = v(0, 1.25 * big, 0);
    } else {
      at = v(-3 + ease * 2.4, (6.2 - ease * 4) * big, (14.5 - ease * 5) * wide * big);
      look = v(0, (2 - ease * 0.6) * big, -2);
    }
    if (stage.floating) {
      // Close shots ride the waves with the crew; wide shots stay above them.
      at.y += focus ? lift * 0.85 : lift * 0.4 + 0.75;
      look.y += focus ? lift * 0.85 : lift * 0.4 + 0.5;
    }
    if (stage.indoors) at.set(Math.max(-6.2, Math.min(6.2, at.x)), Math.min(5.5, at.y), Math.min(8.5, at.z));
    at.y = Math.max(at.y, stage.height(at.x, at.z) + 0.45);
    return { at, look, focus };
  }

  private place(time: number, blend: number) {
    if (!this.stage) return;
    const goal = this.frameShot(this.still ? 3 : time);
    this.at.lerp(goal.at, blend);
    this.look.lerp(goal.look, blend);
    this.camera.position.copy(this.at);
    if (!this.still) {
      const t = performance.now() / 1000;
      const shake = this.stage.shake ? 0.035 : this.stage.floating ? 0.02 : 0.006;
      this.camera.position.x += Math.sin(t * 0.7) * shake + Math.sin(t * (this.stage.shake ? 31 : 1.9)) * shake * 0.6;
      this.camera.position.y += Math.cos(t * 0.9) * shake;
    }
    this.camera.lookAt(this.look);
    const close = goal.focus && !this.ambient ? 1 : 0;
    const settle = Math.min(1, blend * 1.4);
    this.key.position.copy(this.camera.position).add(this.pin.set(-0.5, 0.7, 0));
    this.key.intensity += ((this.ambient ? 3 : 8) - this.key.intensity) * settle;
    if (this.lens) {
      this.lens.blur += (close * 0.013 - this.lens.blur) * settle;
      if (goal.focus) this.lens.focus += (this.camera.position.distanceTo(goal.focus) - this.lens.focus) * settle;
    }
  }

  /** People turn towards whoever the shot is about. */
  private direct() {
    const { people } = this.stage!;
    const star = this.ambient ? undefined : people[this.shot.figure ?? -1];
    for (const entry of people) {
      const { person, at } = entry;
      person.lively = entry === star ? 1 : 0;
      const turn = star && entry !== star ? Math.atan2(star.at.x - at.x, star.at.z - at.z) - person.group.rotation.y : null;
      person.gaze = turn === null ? null : Math.atan2(Math.sin(turn), Math.cos(turn));
    }
  }

  /** Moves the weather between storm and peace over a few seconds. */
  private settle(delta: number) {
    const stage = this.stage!;
    const goal = this.calm ? 1 : 0;
    if (stage.peace === goal) return;
    stage.peace = Math.max(0, Math.min(1, stage.peace + Math.sign(goal - stage.peace) * delta * 0.22));
    const p = stage.peace * stage.peace * (3 - 2 * stage.peace);
    const from = LIGHTS[stage.spec.sky];
    const to = LIGHTS.gold;
    const u = stage.sky.uniforms;
    for (const name of ["top", "mid", "low", "cloudLit", "cloudDark"] as const) u[name].value.set(from[name]).lerp(this.tone.set(to[name]), p);
    u.sunColor.value.set(from.sun).lerp(this.tone.set(to.sun), p);
    u.clouds.value = from.clouds + (to.clouds - from.clouds) * p;
    stage.sun.color.copy(u.sunColor.value);
    stage.power = from.power + (to.power - from.power) * p;
    const fog = this.scene.fog as FogExp2;
    fog.color.copy(u.low.value).lerp(u.mid.value, 0.35);
    fog.density = from.haze + (to.haze - from.haze) * p;
    palette.key.value = Math.PI / Math.max(stage.power, 0.9);
    palette.shade.value.set(from.shade).lerp(this.tone.set(to.shade), p);
    palette.level.value = from.level + (to.level - from.level) * p;
    this.renderer.toneMappingExposure = from.exposure + (to.exposure - from.exposure) * p;
    clock.swell.value = stage.swell + (0.5 - stage.swell) * p;
    if (stage.rain) {
      (stage.rain.material as LineBasicMaterial).opacity = 0.28 * (1 - p);
      stage.rain.visible = p < 0.99;
    }
  }

  private project() {
    const stage = this.stage!;
    this.onPins?.(stage.props.map(({ prop, at }, i) => {
      const id = stage.spec.props[i];
      const spot = this.pin.copy(at);
      spot.y += prop.aim + (stage.floating?.position.y ?? 0);
      spot.project(this.camera);
      // Things out of view keep their light at the edge of the screen, so nothing is hard to find.
      const side = spot.z > 1 ? -1 : 1;
      const edge = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value * side));
      const sky = stage.indoors && ["star", "rainbow", "cloud"].includes(id);
      return { x: edge(spot.x, 0.92) / 2 + 0.5, y: 0.5 - edge(spot.y, 0.62) / 2, shown: prop.group.children.length > 0 && !sky };
    }));
  }

  private loop = (now: number) => {
    this.frame = requestAnimationFrame(this.loop);
    // The quiet backdrop needs only half the frames, saving battery.
    if (this.ambient && now - this.drawn < 31) return;
    const delta = Math.min(0.08, (now - this.last) / 1000);
    this.last = now;
    this.drawn = now;
    if (!this.stage) return;
    const time = now / 1000;
    const pace = this.still ? 0 : delta;
    if (!this.still) clock.time.value = time;
    this.settle(delta);
    this.direct();
    for (const tick of this.stage.ticks) tick(this.still ? 1 : time, pace);
    if (this.stage.floating && !this.still) {
      const s = clock.swell.value;
      this.stage.floating.position.y = Math.sin(time * 1.05) * 0.085 * s;
      this.stage.floating.rotation.set(Math.sin(time * 0.8) * 0.02 * s, 0, Math.sin(time * 1.05 + 0.8) * 0.027 * s);
    }
    // One slow swell of light about every seven seconds, never a strobe.
    const bolt = this.stage.flash && !this.still && !this.calm ? Math.max(0, Math.sin(time * 0.9)) ** 60 : 0;
    this.stage.sun.intensity = this.stage.power * (1 + bolt * 3);
    this.place(time - this.shotStart, 1 - Math.exp(-delta * (this.shot.move === "free" ? 5 : 2.4)));
    if (this.onPins) this.project();
    this.score?.tick();
    if (this.composer) this.composer.render(delta);
    else this.renderer.render(this.scene, this.camera);
    this.watch(delta);
  };

  private watch(delta: number) {
    const s = this.slow;
    s.frames += 1;
    s.time += delta;
    if (s.time < 2) return;
    s.strikes = s.frames / s.time < (this.ambient ? 17 : 21) ? s.strikes + 1 : 0;
    s.frames = 0;
    s.time = 0;
    if (s.strikes >= 3) {
      s.strikes = 0;
      this.onSlow();
    }
  }

  /** Renders one finished frame and returns it as an image; used to make story posters. */
  poster(width: number, height: number, seconds: number): string {
    cancelAnimationFrame(this.frame);
    this.ambient = false;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.composer?.setPixelRatio(1);
    this.composer?.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.fov = 34;
    this.camera.updateProjectionMatrix();
    clock.time.value = seconds;
    for (const tick of this.stage?.ticks ?? []) tick(seconds, 0.016);
    this.place(6, 1);
    if (this.composer) this.composer.render(0.016);
    else this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL("image/webp", 0.78);
  }

  dispose() {
    this.job += 1;
    cancelAnimationFrame(this.frame);
    document.removeEventListener("visibilitychange", this.wake);
    this.observer.disconnect();
    if (this.stage) release(this.stage.root);
    restPictures();
    this.score?.dispose();
    this.lens?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
