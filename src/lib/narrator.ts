import type { Beat } from "@/lib/storyteller";

export interface NarratorVerse {
  number: number;
  text: string;
}

export interface NarratorState {
  status: "idle" | "playing" | "paused";
  verse: number | null;
  /** Character range of the word being spoken inside the active verse. */
  wordStart: number;
  wordEnd: number;
}

/** How a story is told: its recorded lines, and the pace and tone for a device voice. */
export interface StoryVoice {
  lines: (text: string) => { text: string; offset: number }[];
  url: (line: string) => string;
  tell: (text: string) => Beat[];
}

export interface PlayOptions {
  rate: number;
  voiceUri: string | null;
  /** Speak only the start verse, three times, for memorising. */
  repeat?: boolean;
  /** Play the recorded storyteller; without a recording, or when the family chose a device voice, that voice tells it with changing pace and tone. */
  story?: StoryVoice;
  onFinish?: () => void;
}

const IDLE: NarratorState = { status: "idle", verse: null, wordStart: 0, wordEnd: 0 };

/** Sentence-sized chunks keep Chrome from cutting long speech off and make pause reliable. */
export function splitSentences(text: string): { text: string; offset: number }[] {
  const out: { text: string; offset: number }[] = [];
  const pattern = /[^.!?;:]+[.!?;:]*["”’')\]]*\s*/gu;
  for (const match of text.matchAll(pattern)) {
    if (match[0].trim()) out.push({ text: match[0], offset: match.index });
  }
  return out.length ? out : [{ text, offset: 0 }];
}

/** Word that starts at `index`, used when the browser reports only a position. */
export function wordEndAt(text: string, index: number): number {
  const rest = text.slice(index).search(/[\s,.;:!?]/u);
  return rest === -1 ? text.length : index + Math.max(rest, 1);
}

/** Joke and robot voices that Apple devices list beside the real ones. */
const NOVELTY = /^(?:albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i;

export function rankVoices(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const score = (voice: SpeechSynthesisVoice) =>
    (/natural|neural|online|premium|enhanced/i.test(voice.name) ? 4 : 0) +
    // The most expressive voices, best suited to storytelling.
    (/multilingual|\b(?:ava|emma|andrew|brian)\b/i.test(voice.name) ? 2 : 0) +
    (NOVELTY.test(voice.name) ? -8 : 0) +
    (/google|samantha|daniel|serena|aria|jenny|guy/i.test(voice.name) ? 2 : 0) +
    (voice.lang === "en-US" || voice.lang === "en-GB" ? 1 : 0) +
    (voice.localService ? 1 : 0);
  return voices
    .filter((voice) => voice.lang.toLowerCase().startsWith("en"))
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}

export function pickNarratorVoice(uri: string | null): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  return (uri ? voices.find((voice) => voice.voiceURI === uri) : undefined) ?? rankVoices(voices)[0] ?? null;
}

/** A moment of silence. Playing it inside a tap lets iPhones and iPads start later recordings by themselves. */
function silentWav(): Blob {
  const view = new DataView(new ArrayBuffer(44 + 400));
  [...`RIFF    WAVEfmt `].forEach((letter, i) => view.setUint8(i, letter.charCodeAt(0)));
  view.setUint32(4, 436, true);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 16000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  [..."data"].forEach((letter, i) => view.setUint8(36 + i, letter.charCodeAt(0)));
  view.setUint32(40, 400, true);
  return new Blob([view.buffer], { type: "audio/wav" });
}

class Narrator {
  private state: NarratorState = IDLE;
  private listeners = new Set<() => void>();
  private run = 0;
  private verses: NarratorVerse[] = [];
  private options: PlayOptions = { rate: 1, voiceUri: null };
  private estimate: number | null = null;
  /** One player for every recording: phones only trust the one that a tap started. */
  private audio: HTMLAudioElement | null = null;
  private recorded = false;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getState = () => this.state;
  getServerState = () => IDLE;

  get supported(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  private set(next: Partial<NarratorState>) {
    this.state = { ...this.state, ...next };
    for (const listener of this.listeners) listener();
  }

  private clearEstimate() {
    if (this.estimate !== null) window.clearInterval(this.estimate);
    this.estimate = null;
  }

  /** Call inside a tap when a recording will start a little later, such as after a title card. */
  prime() {
    if (this.audio) return;
    this.audio = new Audio();
    const url = URL.createObjectURL(silentWav());
    this.audio.src = url;
    this.audio.play().catch(() => {}).finally(() => URL.revokeObjectURL(url));
  }

  private silenceRecording() {
    this.recorded = false;
    if (!this.audio) return;
    this.audio.onended = this.audio.onerror = this.audio.ontimeupdate = null;
    this.audio.pause();
  }

  private playRecorded(list: readonly NarratorVerse[], story: StoryVoice, options: PlayOptions, run: number) {
    const audio = (this.audio ??= new Audio());
    const clips = list.flatMap((verse) => story.lines(verse.text).map((line) => ({ verse: verse.number, ...line })));
    this.recorded = true;
    const start = (index: number) => {
      const clip = clips[index];
      const useDeviceVoice = () => {
        if (run === this.run) this.play(this.verses, clip.verse, options, true);
      };
      const follow = () => {
        if (run !== this.run) return;
        // Each recording ends with a short pause.
        const length = Math.max(0.1, (audio.duration || clip.text.length / 14) - 0.6);
        const at = Math.min(clip.text.length - 1, Math.floor((audio.currentTime / length) * clip.text.length));
        const word = clip.text.lastIndexOf(" ", at) + 1;
        this.set({ verse: clip.verse, wordStart: clip.offset + word, wordEnd: clip.offset + wordEndAt(clip.text, word) });
      };
      audio.ontimeupdate = follow;
      audio.onerror = useDeviceVoice;
      audio.onended = () => {
        if (run !== this.run) return;
        if (index + 1 < clips.length) return start(index + 1);
        this.silenceRecording();
        this.set(IDLE);
        options.onFinish?.();
      };
      audio.src = story.url(clip.text);
      audio.defaultPlaybackRate = audio.playbackRate = options.rate;
      audio.play().then(follow, (error: DOMException) => {
        // Pausing or moving on interrupts a recording that is still loading; that is not a failure.
        if (error.name !== "AbortError") useDeviceVoice();
      });
      // The next line is fetched early so that the story does not stop for it.
      if (clips[index + 1]) void fetch(story.url(clips[index + 1].text)).catch(() => {});
    };
    start(0);
  }

  play(verses: readonly NarratorVerse[], startVerse: number, options: PlayOptions, deviceVoice = Boolean(options.voiceUri)) {
    const { story } = options;
    const recorded = Boolean(story) && !deviceVoice;
    if (!recorded && !this.supported) return this.stop();
    const synth = this.supported ? window.speechSynthesis : null;
    const wasBusy = Boolean(synth && (synth.speaking || synth.pending));
    this.run += 1;
    this.clearEstimate();
    this.silenceRecording();
    if (wasBusy) synth?.cancel();

    this.verses = [...verses];
    this.options = options;
    const run = this.run;
    const list = options.repeat
      ? Array.from({ length: 3 }, () => this.verses.filter((v) => v.number === startVerse)).flat()
      : this.verses.filter((v) => v.number >= startVerse);
    if (list.length === 0) return;
    this.set({ status: "playing", verse: null, wordStart: 0, wordEnd: 0 });

    if (story && !deviceVoice) return this.playRecorded(list, story, options, run);
    if (!synth) return;

    // Everything is queued in this one tap: iOS blocks speech started from an `end` callback.
    const queue = () => {
      if (run !== this.run) return;
      synth.resume();
      const voice = pickNarratorVoice(options.voiceUri);
      const chunks = list.flatMap((verse) =>
        (story
          ? story.tell(verse.text)
          : splitSentences(verse.text).map((chunk) => ({ ...chunk, rate: 1, pitch: 1, volume: 1 }))
        ).map((chunk) => ({ verse: verse.number, ...chunk })),
      );
      chunks.forEach((chunk, index) => {
        const utterance = new SpeechSynthesisUtterance(chunk.text);
        utterance.lang = voice?.lang ?? "en-US";
        if (voice) utterance.voice = voice;
        utterance.rate = options.rate * chunk.rate;
        utterance.pitch = chunk.pitch;
        utterance.volume = chunk.volume;
        let sawBoundary = false;
        utterance.onstart = () => {
          if (run !== this.run) return;
          this.clearEstimate();
          this.set({ verse: chunk.verse, wordStart: chunk.offset, wordEnd: wordEndAt(chunk.text, 0) + chunk.offset });
          const started = Date.now();
          this.estimate = window.setInterval(() => {
            if (sawBoundary || run !== this.run) return this.clearEstimate();
            if (this.state.status !== "playing") return;
            const at = Math.floor(((Date.now() - started) / 1000) * 14 * utterance.rate);
            if (at >= chunk.text.length) return;
            const start = chunk.text.lastIndexOf(" ", at) + 1;
            this.set({ wordStart: chunk.offset + start, wordEnd: chunk.offset + wordEndAt(chunk.text, start) });
          }, 220);
        };
        utterance.onboundary = (event) => {
          if (run !== this.run || event.name === "sentence") return;
          sawBoundary = true;
          const start = chunk.offset + event.charIndex;
          const length = event.charLength || wordEndAt(chunk.text, event.charIndex) - event.charIndex;
          this.set({ wordStart: start, wordEnd: start + length });
        };
        utterance.onend = () => {
          if (run !== this.run || index !== chunks.length - 1) return;
          this.clearEstimate();
          this.set(IDLE);
          options.onFinish?.();
        };
        utterance.onerror = (event) => {
          if (run !== this.run || event.error === "canceled" || event.error === "interrupted") return;
          this.stop();
        };
        synth.speak(utterance);
      });
    };
    // Chrome drops utterances queued in the same tick as cancel().
    if (wasBusy) window.setTimeout(queue, 60);
    else queue();
  }

  pause() {
    if (this.state.status !== "playing") return;
    if (this.recorded) this.audio?.pause();
    else window.speechSynthesis.pause();
    this.set({ status: "paused" });
  }

  resume() {
    if (this.state.status !== "paused") return;
    const run = this.run;
    if (this.recorded) {
      void this.audio?.play().catch((error: unknown) => {
        // Pausing or skipping before the clip has loaded is not a failure.
        if (run === this.run && !(error instanceof DOMException && error.name === "AbortError")) this.stop();
      });
    }
    else window.speechSynthesis.resume();
    this.set({ status: "playing" });
  }

  /** Jump to the verse before or after the current one. */
  skip(direction: -1 | 1) {
    const current = this.state.verse;
    if (current === null) return;
    const index = this.verses.findIndex((v) => v.number === current);
    const target = this.verses[index + direction];
    if (target) this.play(this.verses, target.number, this.options);
  }

  stop() {
    this.run += 1;
    this.clearEstimate();
    this.silenceRecording();
    if (this.supported) window.speechSynthesis.cancel();
    this.set(IDLE);
  }
}

export const narrator = new Narrator();
