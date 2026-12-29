"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useProfile } from "@/components/profile-provider";
import {
  TRADITIONS,
  TRADITION_BIBLES,
  TRADITION_IDS,
  TRANSLATIONS,
  isTraditionId,
  isTranslationId,
  type TraditionId,
  type TranslationId,
} from "@/content/bible/translations";

const GUEST_KEY = "kids-bible:reading:v1";
const GUEST_EVENT = "kids-bible:reading-changed";

interface Prefs {
  tradition: TraditionId;
  bible: TranslationId | null;
}

const DEFAULT_PREFS: Prefs = { tradition: "protestant", bible: null };

let cachedRaw: string | null | undefined;
let cachedPrefs: Prefs = DEFAULT_PREFS;

function guestSnapshot(): Prefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(GUEST_KEY);
  } catch {
    // Storage is blocked; the family default stays in use.
  }
  if (raw === cachedRaw) return cachedPrefs;
  cachedRaw = raw;
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<Prefs>) : {};
    cachedPrefs = {
      tradition: isTraditionId(parsed.tradition) ? parsed.tradition : "protestant",
      bible: isTranslationId(parsed.bible) ? parsed.bible : null,
    };
  } catch {
    cachedPrefs = DEFAULT_PREFS;
  }
  return cachedPrefs;
}

function subscribeGuest(onChange: () => void): () => void {
  window.addEventListener(GUEST_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(GUEST_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function writeGuest(next: Prefs): void {
  try {
    window.localStorage.setItem(GUEST_KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked; the family default stays in use.
  }
  window.dispatchEvent(new Event(GUEST_EVENT));
}

/** Denomination and Bible choice: saved on the profile when there is one, otherwise on this device. */
export function useReadingPrefs() {
  const { profile, setTradition: saveTradition, setBible: saveBible } = useProfile();
  const guest = useSyncExternalStore(subscribeGuest, guestSnapshot, () => DEFAULT_PREFS);

  const tradition = profile?.tradition ?? guest.tradition;
  const bible = profile ? profile.bible : guest.bible;

  const setTradition = useCallback(
    (next: TraditionId) => {
      if (profile) saveTradition(next);
      else writeGuest({ tradition: next, bible: null });
    },
    [profile, saveTradition],
  );

  const setBible = useCallback(
    (next: TranslationId | null) => {
      if (profile) saveBible(next);
      else writeGuest({ tradition: guest.tradition, bible: next });
    },
    [profile, saveBible, guest.tradition],
  );

  return { tradition, bible, setTradition, setBible };
}

export function ReadingChoices() {
  const { tradition, bible, setTradition, setBible } = useReadingPrefs();
  const options = TRADITION_BIBLES[tradition];
  const selected = bible && options.includes(bible) ? bible : options[0];

  return (
    <div className="reading-choices" aria-label="Choose how to read">
      <label className="reading-choice">
        <span>Denomination</span>
        <select
          className="text-input"
          value={tradition}
          onChange={(event) => setTradition(event.target.value as TraditionId)}
        >
          {TRADITION_IDS.map((id) => (
            <option value={id} key={id}>{TRADITIONS[id].label}</option>
          ))}
        </select>
      </label>
      <label className="reading-choice">
        <span>Bible</span>
        <select
          className="text-input"
          value={selected}
          onChange={(event) => setBible(event.target.value as TranslationId)}
        >
          {options.map((id) => (
            <option value={id} key={id}>{TRANSLATIONS[id].name}</option>
          ))}
        </select>
        <small className="reading-full-name">{TRANSLATIONS[selected].name} ({TRANSLATIONS[selected].abbreviation})</small>
      </label>
    </div>
  );
}
