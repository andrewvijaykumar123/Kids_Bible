"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { TraditionId, TranslationId } from "@/content/bible/translations";
import type { AgeId, GameId, Profile } from "@/content/types";
import { applyActivity, dayKey } from "@/lib/gamify";
import { track } from "@/lib/analytics";
import { recordGame } from "@/lib/games";
import { isDue, reviewCard } from "@/lib/memory";
import {
  STORAGE_EVENT,
  STORY_LIMIT,
  clearProfile,
  makeProfile,
  parseProfile,
  readProfile,
  readRawProfile,
  writeProfile,
} from "@/lib/profile-storage";

const active = (profile: Profile): Profile => applyActivity(profile, dayKey(new Date()));

interface ProfileContextValue {
  profile: Profile | null;
  ready: boolean;
  begin: (ageId: AgeId, nickname: string, tradition?: TraditionId) => Profile;
  completeStory: (slug: string) => void;
  toggleSavedStory: (slug: string) => void;
  completeScenario: (id: string) => void;
  addMoment: () => void;
  /** Saves a finished game and counts it as activity for today. */
  finishGame: (id: GameId, stars: number) => void;
  setAge: (ageId: AgeId) => void;
  setTradition: (tradition: TraditionId) => void;
  setBible: (bible: TranslationId | null) => void;
  setNickname: (nickname: string) => void;
  setTypeScale: (typeScale: Profile["typeScale"]) => void;
  setMotion: (motion: Profile["motion"]) => void;
  setLastBibleReading: (bookSlug: string, chapter: number) => void;
  toggleBibleBookmark: (reference: string) => void;
  setLastStory: (slug: string, page: number) => void;
  setTheme: (theme: Profile["theme"]) => void;
  update: (patch: Partial<Pick<Profile, "avatar" | "reading" | "contrast" | "locale" | "nickname">>) => void;
  /** Apply any change to the profile; pass `counts` when it is real reading/learning activity. */
  mutate: (change: (current: Profile) => Profile, counts?: boolean) => void;
  reviewVerse: (id: string, correct: boolean) => void;
  reset: () => void;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

let cachedRaw: string | null | undefined;
let cachedProfile: Profile | null = null;

function getSnapshot(): Profile | null {
  if (typeof window === "undefined") return null;
  const raw = readRawProfile();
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

  const commit = useCallback((updater: (current: Profile) => Profile) => {
    const current = readProfile();
    if (!current) return;
    writeProfile(updater(current));
  }, []);

  // Kept apart from the profile so these functions stay the same when it changes; timers depend on them.
  const actions = useMemo<Omit<ProfileContextValue, "profile" | "ready">>(
    () => ({
      begin: (ageId, nickname, tradition) => {
        const next = makeProfile(ageId, nickname, tradition);
        writeProfile(next);
        return next;
      },
      completeStory: (slug) =>
        commit((current) => {
          // Returning to a story still counts as time spent today.
          if (current.completedStories.includes(slug)) return active(current);
          track("story_completed", current.ageId);
          return active({
            ...current,
            completedStories: [...current.completedStories, slug].slice(-STORY_LIMIT),
            moments: current.moments + 1,
          });
        }),
      toggleSavedStory: (slug) =>
        commit((current) => ({
          ...current,
          savedStories: current.savedStories.includes(slug)
            ? current.savedStories.filter((item) => item !== slug)
            : [...current.savedStories, slug].slice(-STORY_LIMIT),
        })),
      completeScenario: (id) =>
        commit((current) => {
          if (current.completedScenarios.includes(id)) return active(current);
          return active({
            ...current,
            completedScenarios: [...current.completedScenarios, id],
            moments: current.moments + 1,
          });
        }),
      addMoment: () => commit((current) => active({ ...current, moments: current.moments + 1 })),
      finishGame: (id, stars) =>
        commit((current) =>
          active({ ...current, games: recordGame(current.games, id, stars), moments: current.moments + 1 }),
        ),
      setAge: (ageId) => commit((current) => ({ ...current, ageId })),
      setTradition: (tradition) => commit((current) => ({ ...current, tradition, bible: null })),
      setBible: (bible) => commit((current) => ({ ...current, bible })),
      setNickname: (nickname) =>
        commit((current) => ({ ...current, nickname: nickname.trim().slice(0, 24) })),
      setTypeScale: (typeScale) => commit((current) => ({ ...current, typeScale })),
      setMotion: (motion) => commit((current) => ({ ...current, motion })),
      setLastBibleReading: (bookSlug, chapter) =>
        commit((current) => ({
          ...current,
          lastBibleReading: { bookSlug, chapter, at: new Date().toISOString() },
        })),
      toggleBibleBookmark: (reference) =>
        commit((current) =>
          active({
            ...current,
            bibleBookmarks: current.bibleBookmarks.includes(reference)
              ? current.bibleBookmarks.filter((item) => item !== reference)
              : [...current.bibleBookmarks, reference].slice(-200),
          }),
        ),
      setLastStory: (slug, page) =>
        commit((current) => ({
          ...current,
          lastStory: {
            slug,
            page: Math.max(0, Math.round(page)),
            at: new Date().toISOString(),
          },
        })),
      setTheme: (theme) => commit((current) => ({ ...current, theme })),
      update: (patch) => commit((current) => ({ ...current, ...patch })),
      mutate: (change, counts) =>
        commit((current) => (counts ? applyActivity(change(current), dayKey(new Date())) : change(current))),
      reviewVerse: (id, correct) =>
        commit((current) => {
          const today = dayKey(new Date());
          const card = current.memory[id];
          // Extra practice on the same day is welcome, but only a due verse moves up a step.
          if (correct && !isDue(card, today)) return active(current);
          return active({ ...current, memory: { ...current.memory, [id]: reviewCard(card, correct, today) } });
        }),
      reset: () => {
        clearProfile();
      },
    }),
    [commit],
  );
  const value = useMemo<ProfileContextValue>(() => ({ ...actions, profile, ready }), [actions, profile, ready]);

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("useProfile must be used inside ProfileProvider");
  return context;
}
