export type Ambience = "none" | "wind" | "waves" | "storm" | "night" | "fire";

// Synthesised at runtime so there are no audio files to download or license.
let context: AudioContext | null = null;
let current: { kind: Ambience; stop: () => void } | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

const LAYERS: Record<Exclude<Ambience, "none">, { cutoff: number; gain: number; swell: number; speed: number }> = {
  wind: { cutoff: 420, gain: 0.05, swell: 0.02, speed: 0.11 },
  waves: { cutoff: 650, gain: 0.07, swell: 0.05, speed: 0.16 },
  storm: { cutoff: 1100, gain: 0.14, swell: 0.07, speed: 0.34 },
  night: { cutoff: 240, gain: 0.04, swell: 0.01, speed: 0.07 },
  fire: { cutoff: 1900, gain: 0.02, swell: 0.015, speed: 7 },
};

export function playAmbience(kind: Ambience): void {
  if (current?.kind === kind) return;
  current?.stop();
  current = null;
  const ctx = kind === "none" ? null : audio();
  if (kind === "none" || !ctx) return;
  const layer = LAYERS[kind];
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = layer.cutoff;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(layer.gain, ctx.currentTime + 1.2);
  const lfo = ctx.createOscillator();
  lfo.frequency.value = layer.speed;
  const depth = ctx.createGain();
  depth.gain.value = layer.swell;
  lfo.connect(depth).connect(gain.gain);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
  lfo.start();
  current = {
    kind,
    stop: () => {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      source.stop(ctx.currentTime + 1);
      lfo.stop(ctx.currentTime + 1);
    },
  };
}

export function chime(): void {
  const ctx = audio();
  if (!ctx) return;
  [523.25, 659.25, 783.99].forEach((frequency, index) => {
    const tone = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + index * 0.09;
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.09, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
    tone.connect(gain).connect(ctx.destination);
    tone.start(start);
    tone.stop(start + 1);
  });
}
