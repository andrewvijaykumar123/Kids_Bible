import type { SceneSpec } from "@/components/scene/spec";

export type SoundLevel = "off" | "low" | "full";
export type Mood = "warm" | "still" | "tense";

/** Chords as semitones above the root; four bars that loop. */
const CHORDS: Record<Mood, { root: number; bars: number[][]; pluck: number }> = {
  warm: { root: 146.83, bars: [[0, 7, 16], [-5, 2, 11], [-3, 4, 12], [5, 9, 14]], pluck: 0.62 },
  still: { root: 130.81, bars: [[0, 7, 14], [-4, 3, 8], [-2, 5, 14], [-5, 3, 10]], pluck: 0.4 },
  tense: { root: 110, bars: [[0, 7, 12], [0, 8, 12], [-2, 5, 10], [-4, 3, 7]], pluck: 0.16 },
};
const BAR = 7.5;

export function moodFor(spec: Pick<SceneSpec, "sky" | "fx">): Mood {
  if (spec.sky === "storm" || spec.sky === "fire" || spec.fx.includes("shake")) return "tense";
  return spec.sky === "night" || spec.sky === "dusk" ? "still" : "warm";
}

/** Which natural sounds belong to a place. */
export function ambienceFor(spec: Pick<SceneSpec, "sky" | "land" | "fx" | "props">) {
  const wet = spec.sky === "storm" || spec.fx.includes("rain");
  const indoors = spec.land === "prison" || spec.land === "palace" || spec.land === "temple";
  return {
    wind: indoors ? 0.15 : wet || spec.fx.includes("wind") ? 1 : ["desert", "mountain", "wilderness"].includes(spec.land) ? 0.7 : 0.35,
    water: spec.land === "sea" ? 1 : spec.land === "river" ? 0.6 : 0,
    rain: wet ? 1 : 0,
    fire: spec.props.includes("fire") || spec.sky === "fire" ? 1 : 0,
    birds: !wet && !indoors && ["day", "dawn", "gold"].includes(spec.sky) && spec.land !== "desert",
    crickets: !wet && !indoors && ["night", "dusk"].includes(spec.sky),
  };
}

/** An original score and natural sounds, played by the device itself: nothing is downloaded. */
export class Score {
  private limiter: DynamicsCompressorNode;
  private master: GainNode;
  private music: GainNode;
  private nature: GainNode;
  private rain: GainNode;
  private sea: GainNode;
  private noise: AudioBuffer;
  private sources: AudioScheduledSourceNode[] = [];
  private mood: Mood;
  private place: ReturnType<typeof ambienceFor>;
  private level: SoundLevel = "off";
  private bar = 0;
  private nextBar: number;
  private nextPluck: number;
  private nextCall: number;

  constructor(private ctx: AudioContext, out: AudioNode, spec: SceneSpec) {
    this.mood = moodFor(spec);
    this.place = ambienceFor(spec);
    const now = ctx.currentTime;
    this.nextBar = now + 0.2;
    this.nextPluck = now + 3;
    this.nextCall = now + 2.5;
    const gain = (value: number, to: AudioNode) => {
      const node = ctx.createGain();
      node.gain.value = value;
      node.connect(to);
      return node;
    };
    // Holds back sudden peaks such as thunder so nothing distorts or startles.
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -16;
    this.limiter.ratio.value = 12;
    this.limiter.connect(out);
    this.master = gain(0, this.limiter);
    this.music = gain(1.1, this.master);
    this.nature = gain(1, this.master);

    const seconds = 4;
    this.noise = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      brown = brown * 0.97 + white * 0.03;
      data[i] = white * 0.35 + brown * 2.2;
    }
    // A long hall, made from fading noise.
    const hall = ctx.createBuffer(2, ctx.sampleRate * 2.8, ctx.sampleRate);
    for (let c = 0; c < 2; c += 1) {
      const tail = hall.getChannelData(c);
      for (let i = 0; i < tail.length; i += 1) tail[i] = (Math.random() * 2 - 1) * (1 - i / tail.length) ** 3.2;
    }
    const reverb = ctx.createConvolver();
    reverb.buffer = hall;
    this.music.connect(reverb);
    reverb.connect(gain(0.5, this.master));

    this.rain = gain(0, this.nature);
    this.sea = gain(1, this.nature);
    this.bed("bandpass", 420, this.place.wind * 0.2, 0.07, this.nature);
    if (this.place.water) this.bed("lowpass", 620, this.place.water * 0.34, 0.12, this.sea);
    if (this.place.rain) {
      this.rain.gain.value = 1;
      this.bed("highpass", 1900, 0.12, 0.05, this.rain);
    }
    if (this.place.fire) this.bed("lowpass", 260, 0.3, 0.4, this.nature);
  }

  /** Looping filtered noise that slowly swells and falls. */
  private bed(type: BiquadFilterType, frequency: number, level: number, sway: number, to: AudioNode) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    gain.gain.value = level;
    const swell = this.ctx.createOscillator();
    swell.frequency.value = sway;
    const depth = this.ctx.createGain();
    depth.gain.value = level * 0.55;
    swell.connect(depth).connect(gain.gain);
    source.connect(filter).connect(gain).connect(to);
    source.start(0, Math.random() * 3);
    swell.start();
    this.sources.push(source, swell);
  }

  private note(frequency: number, at: number, length: number, peak: number, attack: number, type: OscillatorType, to: AudioNode, slide?: number) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, at);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(to);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  private burst(at: number, length: number, frequency: number, peak: number) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = frequency;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + length * 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(this.nature);
    source.start(at, Math.random() * 1.2, length);
  }

  setLevel(level: SoundLevel) {
    if (level === this.level) return;
    this.level = level;
    // Quiet enough under the narrator that every word stays clear.
    this.master.gain.setTargetAtTime(level === "off" ? 0 : level === "low" ? 0.9 : 2.2, this.ctx.currentTime, level === "off" ? 0.12 : 0.5);
  }

  /** The storm is over: rain and waves fade and the music turns warm. */
  calm() {
    if (this.mood === "warm") return;
    this.mood = "warm";
    this.nextPluck = this.ctx.currentTime + 1.5;
    this.rain.gain.setTargetAtTime(0, this.ctx.currentTime, 1.1);
    this.sea.gain.setTargetAtTime(0.35, this.ctx.currentTime, 1.6);
    this.place = { ...this.place, rain: 0, birds: true };
  }

  /** Called every frame; writes the next few notes a moment ahead. */
  tick() {
    if (this.level === "off") return;
    const now = this.ctx.currentTime;
    // After a pause, carry on from now instead of playing everything that was missed.
    if (this.nextBar < now - 1) this.nextBar = now + 0.1;
    if (this.nextPluck < now - 1) this.nextPluck = now + 0.5;
    if (this.nextCall < now - 1) this.nextCall = now + 1;
    const { root, bars, pluck } = CHORDS[this.mood];
    const pitch = (semitones: number) => root * 2 ** (semitones / 12);
    if (now + 0.25 > this.nextBar) {
      for (const [i, step] of bars[this.bar % bars.length].entries())
        for (const detune of [0.998, 1.002]) this.note(pitch(step) * detune, this.nextBar + i * 0.12, BAR + 2.4, 0.075, 2.6, "triangle", this.music);
      this.note(pitch(bars[this.bar % bars.length][0]) / 2, this.nextBar, BAR + 1.5, 0.13, 1.8, "sine", this.music);
      this.bar += 1;
      this.nextBar += BAR;
    }
    if (now + 0.25 > this.nextPluck) {
      const chord = bars[Math.max(0, this.bar - 1) % bars.length];
      if (Math.random() < pluck + 0.2) this.note(pitch(chord[Math.floor(Math.random() * 3)] + 12), this.nextPluck, 2.6, 0.12, 0.008, "triangle", this.music);
      this.nextPluck += BAR / 12;
    }
    if (now + 0.25 > this.nextCall) {
      const at = this.nextCall;
      this.nextCall += this.call(at);
    }
  }

  /** One bird song, cricket chirp, crackle or roll of thunder. Returns the wait before the next. */
  private call(at: number): number {
    const { rain, fire, birds, crickets } = this.place;
    if (rain && Math.random() < 0.5) {
      this.burst(at, 3.4, 130, 0.9);
      return 9 + Math.random() * 7;
    }
    if (fire) {
      this.burst(at, 0.03 + Math.random() * 0.05, 2600, 0.25);
      return 0.08 + Math.random() * 0.5;
    }
    if (crickets) {
      for (let i = 0; i < 3; i += 1) this.note(4300, at + i * 0.07, 0.05, 0.012, 0.01, "sine", this.nature);
      return 0.8 + Math.random() * 1.6;
    }
    if (birds) {
      const base = 2300 + Math.random() * 1500;
      for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i += 1) this.note(base * (1 + Math.random() * 0.2), at + i * 0.16, 0.13, 0.02, 0.02, "sine", this.nature, base * (0.8 + Math.random() * 0.5));
      return 3 + Math.random() * 6;
    }
    return 4;
  }

  dispose() {
    const end = this.ctx.currentTime + 0.9;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
    this.sources.forEach((source) => source.stop(end));
    window.setTimeout(() => {
      this.master.disconnect();
      this.limiter.disconnect();
    }, 1000);
  }
}
