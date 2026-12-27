"use client";

import { useSyncExternalStore } from "react";

export const SETTINGS_KEY = "kids-bible:settings:v1";
const EVENT = "kids-bible:settings-changed";

export const QUALITY_OPTIONS = ["auto", "high", "medium", "low", "still"] as const;
export const LIMIT_OPTIONS = [0, 15, 30, 45, 60] as const;

export interface Settings {
  quality: (typeof QUALITY_OPTIONS)[number];
  ambience: boolean;
  voice: boolean;
  bedtime: boolean;
  together: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  easyRead: boolean;
  dailyLimit: (typeof LIMIT_OPTIONS)[number];
}

export const DEFAULT_SETTINGS: Settings = {
  quality: "auto",
  ambience: true,
  voice: true,
  bedtime: false,
  together: false,
  reducedMotion: false,
  highContrast: false,
  easyRead: false,
  dailyLimit: 0,
};

export function parseSettings(value: unknown): Settings {
  const input = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const flag = (key: keyof Settings) =>
    typeof input[key] === "boolean" ? (input[key] as boolean) : (DEFAULT_SETTINGS[key] as boolean);
  return {
    quality: QUALITY_OPTIONS.find((item) => item === input.quality) ?? DEFAULT_SETTINGS.quality,
    ambience: flag("ambience"),
    voice: flag("voice"),
    bedtime: flag("bedtime"),
    together: flag("together"),
    reducedMotion: flag("reducedMotion"),
    highContrast: flag("highContrast"),
    easyRead: flag("easyRead"),
    dailyLimit: LIMIT_OPTIONS.find((item) => item === input.dailyLimit) ?? 0,
  };
}

let cachedRaw: string | null | undefined;
let cached = DEFAULT_SETTINGS;

export function readSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(SETTINGS_KEY);
  } catch {
    return DEFAULT_SETTINGS;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    cached = parseSettings(raw ? JSON.parse(raw) : null);
  } catch {
    cached = DEFAULT_SETTINGS;
  }
  return cached;
}

export function updateSettings(patch: Partial<Settings>): void {
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...readSettings(), ...patch }));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, readSettings, () => DEFAULT_SETTINGS);
}
