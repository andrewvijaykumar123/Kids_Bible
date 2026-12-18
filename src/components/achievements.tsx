"use client";

import { Flame, Lock } from "lucide-react";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { useProfile } from "@/components/profile-provider";
import { useT } from "@/lib/i18n";
import { celebrate } from "@/lib/celebrate";
import { BADGES, dayKey, gardenSlots, liveStreak } from "@/lib/gamify";

/** Streak flame and badge shelf. Streaks forgive a missed day; nothing here shames or ranks. */
export function Achievements() {
  const { profile } = useProfile();
  const t = useT();
  const seen = useRef<number | null>(null);
  const count = profile?.badges.length ?? 0;

  useEffect(() => {
    if (!profile) return;
    if (seen.current !== null && count > seen.current) celebrate();
    seen.current = count;
  }, [count, profile]);

  if (!profile) return null;
  const streak = liveStreak(profile.streak, dayKey(new Date()));
  const earned = new Set(profile.badges);

  return (
    <section className="ach" aria-labelledby="ach-title">
      <div className="ach-streak">
        <span className="ach-flame" data-lit={streak > 0 ? "true" : "false"} aria-hidden="true">
          <Flame size={26} />
        </span>
        <div>
          <h2 id="ach-title">
            {streak > 0 ? `${streak} day${streak === 1 ? "" : "s"} of light` : "Light your first day"}
          </h2>
          <p>
            {streak > 0
              ? `Best: ${profile.streak.best}. Missing a day is okay, your light waits for you.`
              : "Read a story, learn a verse, or take a quiet moment to start a streak."}
          </p>
        </div>
      </div>
      <div className="ach-links">
        <Link className="button button-soft" href="/memory">{t("today.practice.verse")}</Link>
        <Link className="button button-soft" href="/quiz">{t("today.practice.quiz")}</Link>
        <Link className="button button-soft" href="/bedtime">{t("today.practice.bedtime")}</Link>
        <Link className="button button-soft" href="/scramble">Verse scramble</Link>
        <Link className="button button-soft" href="/devotion">Family devotion</Link>
      </div>
      {gardenSlots(profile.completedStories.length).some((kind) => kind !== "empty") && (
      <ul className="ach-garden" aria-label={`Your garden: ${profile.completedStories.length} stories grown`}>
        {gardenSlots(profile.completedStories.length).map((kind, i) => (
          <li key={i} data-kind={kind} aria-hidden="true">
            {kind === "tree" ? "🌳" : kind === "plant" ? "🌿" : kind === "sprout" ? "🌱" : "·"}
          </li>
        ))}
      </ul>
      )}
      <ul className="ach-badges" aria-label={`${earned.size} of ${BADGES.length} badges earned`}>
        {BADGES.map((badge) => {
          const has = earned.has(badge.id);
          return (
            <li key={badge.id} className="ach-badge" data-earned={has ? "true" : "false"} title={badge.hint}>
              <span className="ach-glyph" aria-hidden="true">{has ? badge.glyph : <Lock size={16} />}</span>
              <strong>{badge.title}</strong>
              <small>{has ? "Earned" : badge.hint}</small>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
