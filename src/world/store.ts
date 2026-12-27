import { useEffect, useSyncExternalStore } from "react";
import type { SceneSpec } from "@/world/types";

// Screens and the story player publish what the one shared canvas should show.
let current: SceneSpec | null = null;
const listeners = new Set<() => void>();

function publish(next: SceneSpec | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSceneOverride(): SceneSpec | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}

/** Shows `scene` while the caller is mounted. Pass a stable or memoised object. */
export function useScene(scene: SceneSpec | null): void {
  useEffect(() => {
    if (!scene) return;
    publish(scene);
    return () => publish(null);
  }, [scene]);
}
