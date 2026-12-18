"use client";

import { useSyncExternalStore } from "react";
import { THEME_EVENT, THEME_KEY, readStoredTheme, type ResolvedTheme, type ThemeChoice } from "@/lib/theme";

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY) onChange();
  };
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The visitor's stored choice (null until they pick one). */
export function useStoredTheme(): ThemeChoice | null {
  return useSyncExternalStore(subscribe, readStoredTheme, () => null);
}

/** The theme currently applied to the page (what the visitor actually sees). */
export function useActiveTheme(): ResolvedTheme {
  return useSyncExternalStore(
    (onChange) => {
      const observer = new MutationObserver(onChange);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      return () => observer.disconnect();
    },
    () => (document.documentElement.dataset.theme as ResolvedTheme | undefined) ?? "day",
    () => "day" as ResolvedTheme,
  );
}

