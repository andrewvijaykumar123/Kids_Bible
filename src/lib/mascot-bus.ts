export type MascotMood = "idle" | "wave" | "cheer" | "think" | "sleep" | "point" | "read";

let mood: MascotMood = "idle";
let resetTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: MascotMood): void {
  mood = next;
  listeners.forEach((fn) => fn());
}

/** Fires a short-lived mood; sticky moods (read, sleep) stay until changed. */
export function emitMascot(next: MascotMood, holdMs = 1800): void {
  clearTimeout(resetTimer);
  set(next);
  if (next !== "read" && next !== "sleep" && next !== "idle") {
    resetTimer = setTimeout(() => set("idle"), holdMs);
  }
}

export function subscribeMascot(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getMascotMood(): MascotMood {
  return mood;
}
