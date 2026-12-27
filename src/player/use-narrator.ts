import { useEffect, useRef } from "react";
import { readingSeconds } from "@/player/timeline";

/** Reads `text` aloud (or waits a reading-length pause) and then calls `onDone`. */
export function useNarrator({ text, stepKey, playing, voice, rate, onDone }: {
  text: string;
  stepKey: number;
  playing: boolean;
  voice: boolean;
  rate: number;
  onDone: () => void;
}) {
  const done = useRef(onDone);
  const spoken = useRef("");
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    if (!playing) {
      spoken.current = "";
      return;
    }
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      done.current();
    };
    const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
    const seconds = readingSeconds(text, rate);
    // A sentence that spans two shots is not read twice.
    const repeat = spoken.current === text;
    const speak = voice && synth && !repeat;
    spoken.current = text;
    let after = 0;
    // The timer also covers devices whose voices never report the end.
    const timer = window.setTimeout(finish, (repeat ? 3 : speak ? seconds * 1.8 + 3 : seconds) * 1000);
    if (speak) {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = rate;
      const startedAt = performance.now();
      // Some devices report the end at once without speaking; keep a readable pace anyway.
      utterance.onend = () => {
        after = window.setTimeout(finish, Math.max(500, seconds * 700 - (performance.now() - startedAt)));
      };
      synth.speak(utterance);
    }
    return () => {
      finished = true;
      window.clearTimeout(timer);
      window.clearTimeout(after);
      synth?.cancel();
    };
  }, [text, stepKey, playing, voice, rate]);
}
