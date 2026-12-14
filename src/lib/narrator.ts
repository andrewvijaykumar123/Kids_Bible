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

export interface PlayOptions {
  rate: number;
  voiceUri: string | null;
  /** Speak only the start verse, three times, for memorising. */
  repeat?: boolean;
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

export function rankVoices(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const score = (voice: SpeechSynthesisVoice) =>
    (/natural|neural|online/i.test(voice.name) ? 4 : 0) +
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

class Narrator {
  private state: NarratorState = IDLE;
  private listeners = new Set<() => void>();
  private run = 0;
  private verses: NarratorVerse[] = [];
  private options: PlayOptions = { rate: 1, voiceUri: null };
  private estimate: number | null = null;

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

  play(verses: readonly NarratorVerse[], startVerse: number, options: PlayOptions) {
    if (!this.supported) return;
    const synth = window.speechSynthesis;
    const wasBusy = synth.speaking || synth.pending;
    this.run += 1;
    this.clearEstimate();
    if (wasBusy) synth.cancel();

    this.verses = [...verses];
    this.options = options;
    const run = this.run;
    const list = options.repeat
      ? Array.from({ length: 3 }, () => this.verses.filter((v) => v.number === startVerse)).flat()
      : this.verses.filter((v) => v.number >= startVerse);
    if (list.length === 0) return;
    this.set({ status: "playing", verse: null, wordStart: 0, wordEnd: 0 });

    // Everything is queued in this one tap: iOS blocks speech started from an `end` callback.
    const queue = () => {
      if (run !== this.run) return;
      synth.resume();
      const voice = pickNarratorVoice(options.voiceUri);
      const chunks = list.flatMap((verse) =>
        splitSentences(verse.text).map((chunk) => ({ verse: verse.number, ...chunk })),
      );
      chunks.forEach((chunk, index) => {
        const utterance = new SpeechSynthesisUtterance(chunk.text);
        utterance.lang = voice?.lang ?? "en-US";
        if (voice) utterance.voice = voice;
        utterance.rate = options.rate;
        utterance.volume = 1;
        let sawBoundary = false;
        utterance.onstart = () => {
          if (run !== this.run) return;
          this.clearEstimate();
          this.set({ verse: chunk.verse, wordStart: chunk.offset, wordEnd: wordEndAt(chunk.text, 0) + chunk.offset });
          const started = Date.now();
          this.estimate = window.setInterval(() => {
            if (sawBoundary || run !== this.run) return this.clearEstimate();
            if (this.state.status !== "playing") return;
            const at = Math.floor(((Date.now() - started) / 1000) * 14 * options.rate);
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
    window.speechSynthesis.pause();
    this.set({ status: "paused" });
  }

  resume() {
    if (this.state.status !== "paused") return;
    window.speechSynthesis.resume();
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
    if (this.supported) window.speechSynthesis.cancel();
    this.set(IDLE);
  }
}

export const narrator = new Narrator();
