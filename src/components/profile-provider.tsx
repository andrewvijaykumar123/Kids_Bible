"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { AgeId, Profile } from "@/content/types";
import { applyProfileAttributes } from "@/lib/profile-bootstrap";
import {
  STORAGE_EVENT,
  clearProfile,
  makeProfile,
  parseProfile,
  readProfile,
  writeProfile,
} from "@/lib/profile-storage";

interface ProfileContextValue {
  profile: Profile | null;
  ready: boolean;
  begin: (ageId: AgeId, nickname: string) => Profile;
  completeStory: (slug: string) => void;
  toggleSavedStory: (slug: string) => void;
  completeScenario: (id: string) => void;
  addMoment: () => void;
  setAge: (ageId: AgeId) => void;
  setNickname: (nickname: string) => void;
  setTypeScale: (typeScale: Profile["typeScale"]) => void;
  setLastBibleReading: (bookSlug: string, chapter: number) => void;
  toggleBibleBookmark: (reference: string) => void;
  reset: () => void;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

let cachedRaw: string | null | undefined;
let cachedProfile: Profile | null = null;

function getSnapshot(): Profile | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem("kids-bible:profile:v1");
  if (raw === cachedRaw) return cachedProfile;
  cachedRaw = raw;
  try {
    cachedProfile = raw ? parseProfile(JSON.parse(raw)) : null;
  } catch {
    cachedProfile = null;
  }
  return cachedProfile;
}

function subscribe(onChange: () => void): () => void {
  const notify = () => onChange();
  const onStorage = (event: StorageEvent) => {
    if (event.key === "kids-bible:profile:v1") onChange();
  };
  window.addEventListener(STORAGE_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(STORAGE_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}

function subscribeHydration(): () => void {
  return () => {};
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const profile = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const ready = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const hydrated = useRef(false);

  useEffect(() => {
    // The first commit can still hold the server snapshot (null) after hydration.
    // The bootstrap already mirrored LocalStorage for that paint, so only later
    // profile changes need to re-apply the attributes.
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    applyProfileAttributes(profile);
  }, [profile]);

  const commit = useCallback((updater: (current: Profile) => Profile) => {
    const current = readProfile();
    if (!current) return;
    writeProfile(updater(current));
  }, []);

  const value = useMemo<ProfileContextValue>(
    () => ({
      profile,
      ready,
      begin: (ageId, nickname) => {
        const next = makeProfile(ageId, nickname);
        writeProfile(next);
        // Applied immediately so the new path is selected before the next route
        // renders, not one paint later.
        applyProfileAttributes(next);
        return next;
      },
      completeStory: (slug) =>
        commit((current) => {
          if (current.completedStories.includes(slug)) return current;
          return {
            ...current,
            completedStories: [...current.completedStories, slug],
            moments: current.moments + 1,
          };
        }),
      toggleSavedStory: (slug) =>
        commit((current) => ({
          ...current,
          savedStories: current.savedStories.includes(slug)
            ? current.savedStories.filter((item) => item !== slug)
            : [...current.savedStories, slug],
        })),
      completeScenario: (id) =>
        commit((current) => {
          if (current.completedScenarios.includes(id)) return current;
          return {
            ...current,
            completedScenarios: [...current.completedScenarios, id],
            moments: current.moments + 1,
          };
        }),
      addMoment: () => commit((current) => ({ ...current, moments: current.moments + 1 })),
      setAge: (ageId) => commit((current) => ({ ...current, ageId })),
      setNickname: (nickname) =>
        commit((current) => ({ ...current, nickname: nickname.trim().slice(0, 24) })),
      setTypeScale: (typeScale) => commit((current) => ({ ...current, typeScale })),
      setLastBibleReading: (bookSlug, chapter) =>
        commit((current) => ({
          ...current,
          lastBibleReading: { bookSlug, chapter, at: new Date().toISOString() },
        })),
      toggleBibleBookmark: (reference) =>
        commit((current) => ({
          ...current,
          bibleBookmarks: current.bibleBookmarks.includes(reference)
            ? current.bibleBookmarks.filter((item) => item !== reference)
            : [...current.bibleBookmarks, reference].slice(-200),
        })),
      reset: () => {
        clearProfile();
        applyProfileAttributes(null);
      },
    }),
    [commit, profile, ready],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("useProfile must be used inside ProfileProvider");
  return context;
}
