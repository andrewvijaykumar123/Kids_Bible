import { useSyncExternalStore } from "react";

export type SfxName = "tap" | "page" | "chime" | "cheer" | "oops" | "whoosh";

const KEY = "kids-bible:sound";
const listeners = new Set<() => void>();
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let duck = 1;

export function isSoundOn(): boolean {
  try {
    return window.localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean): void {
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Storage can be blocked; the toggle then lasts only for this session.
  }
  listeners.forEach((fn) => fn());
}

export function useSoundOn(): boolean {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    isSoundOn,
    () => true,
  );
}

function motionAllowsFeedback(): boolean {
  const motion = document.documentElement.dataset.motion;
  return motion !== "off";
}

/** Browsers only start audio after a gesture, so this is called from the first pointer/key event. */
export function unlockAudio(): void {
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume();
    return;
  }
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

/** The shared audio output for film music, once the visitor has tapped or pressed a key. */
export function audioOutput(): { ctx: AudioContext; out: AudioNode } | null {
  return ctx && master ? { ctx, out: master } : null;
}

/** Lowers effects while narration is playing. */
export function duckSfx(active: boolean): void {
  duck = active ? 0.25 : 1;
}

function tone(freq: number, start: number, length: number, type: OscillatorType, peak: number, slideTo?: number): void {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + length);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak * duck, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

function noise(start: number, length: number, peak: number): void {
  if (!ctx || !master) return;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  gain.gain.value = peak * duck;
  src.buffer = buffer;
  src.connect(filter).connect(gain).connect(master);
  src.start(ctx.currentTime + start);
}

const RECIPES: Record<SfxName, () => void> = {
  tap: () => tone(620, 0, 0.09, "sine", 0.18, 880),
  page: () => noise(0, 0.22, 0.12),
  whoosh: () => noise(0, 0.32, 0.08),
  chime: () => {
    tone(784, 0, 0.5, "sine", 0.2);
    tone(1175, 0.09, 0.6, "sine", 0.14);
  },
  cheer: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.45, "triangle", 0.2));
  },
  oops: () => tone(300, 0, 0.28, "sine", 0.16, 200),
};

export function playSfx(name: SfxName): void {
  if (typeof window === "undefined" || !ctx || !isSoundOn() || !motionAllowsFeedback()) return;
  if (ctx.state === "suspended") void ctx.resume();
  RECIPES[name]();
}

const HAPTICS: Record<SfxName, number | number[]> = {
  tap: 8,
  page: 12,
  whoosh: 6,
  chime: [10, 40, 10],
  cheer: [14, 40, 14, 40, 24],
  oops: 30,
};

export function haptic(name: SfxName): void {
  if (typeof navigator === "undefined" || !("vibrate" in navigator) || !isSoundOn()) return;
  const motion = document.documentElement.dataset.motion;
  if (motion === "off" || motion === "reduced") return;
  navigator.vibrate(HAPTICS[name]);
}

/** Sound plus haptic in one call. */
export function feedback(name: SfxName): void {
  playSfx(name);
  haptic(name);
}
