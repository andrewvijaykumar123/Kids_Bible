import { useSyncExternalStore } from "react";
import type { SceneSpec } from "@/components/scene/spec";
import type { CinemaEngine } from "@/cinema/engine";
import type { Shot } from "@/cinema/film";
import type { SoundLevel } from "@/cinema/score";

export interface Feature {
  spec: SceneSpec;
  /** Same key means the same set, so only the camera moves. */
  key: string;
  shot: Shot;
  film: boolean;
  sound?: SoundLevel;
  /** The storm in this scene has passed. */
  calm?: boolean;
}

let feature: Feature | null = null;
let live = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Lets a page or film choose what the shared 3D stage shows. */
export function setFeature(next: Feature | null): void {
  feature = next;
  emit();
}

type Control = { turn: CinemaEngine["turn"]; watchPins: (watch: CinemaEngine["onPins"]) => void };
let control: Control | null = null;
export const stageControl = () => control;
export function setStageControl(next: Control | null): void {
  control = next;
}

export function setStageLive(next: boolean): void {
  if (live === next) return;
  live = next;
  emit();
}

export const useFeature = () => useSyncExternalStore(subscribe, () => feature, () => null);
/** True once the 3D stage is running on this device. */
export const useStageLive = () => useSyncExternalStore(subscribe, () => live, () => false);
