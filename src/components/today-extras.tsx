"use client";

import { ArrowRight, Flame, Map as MapIcon, NotebookPen, Palette, Route } from "lucide-react";
import Link from "next/link";
import { useProfile } from "@/components/profile-provider";
import { LIBRARY_CATALOG } from "@/content/stories/catalog";
import { addDays, dayKey, liveStreak } from "@/lib/gamify";
import { currentPlanStep, percentDone } from "@/lib/plans";
import { useT } from "@/lib/i18n";

const TITLES = new Map(LIBRARY_CATALOG.map((story) => [story.slug, story.title]));

/** The next step of the plan the reader is on, a last-7-days streak strip, and one-tap shortcuts. */
export function TodayExtras() {
  const { profile } = useProfile();
  const t = useT();
  if (!profile) return null;

  const today = dayKey(new Date());
  const streak = liveStreak(profile.streak, today);
  const active = new Set(profile.activity);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const step = currentPlanStep(profile.plans, profile.completedStories);

  return (
    <section className="tx" aria-label="Quick start">
      {step && (
        <Link className="tx-plan" href={`/stories/${step.slug}`}>
          <span className="tx-plan-emoji" aria-hidden="true">{step.plan.emoji}</span>
          <span>
            <small>{step.plan.title}, day {step.day} of {step.plan.slugs.length}</small>
            <strong>{TITLES.get(step.slug) ?? "Today’s story"}</strong>
            <em>{percentDone(step.plan, step.progress, profile.completedStories)}% of the plan done</em>
          </span>
          <ArrowRight size={20} aria-hidden="true" />
        </Link>
      )}

      <Link className="tx-play" href="/games">
        <span className="tx-plan-emoji" aria-hidden="true">🎮</span>
        <span>
          <strong>Play a Bible game</strong>
          <em>The quiz, matching pairs, Who am I? and more</em>
        </span>
        <ArrowRight size={20} aria-hidden="true" />
      </Link>

      <div className="tx-week" role="img" aria-label={`${streak} day streak. Active days this week: ${week.filter((d) => active.has(d)).length}`}>
        <span className="tx-flame" data-lit={streak > 0 ? "true" : "false"}><Flame size={20} aria-hidden="true" /> {streak}</span>
        <ul aria-hidden="true">
          {week.map((day) => (
            <li key={day} data-on={active.has(day) ? "true" : "false"} data-today={day === today ? "true" : undefined}>
              {new Date(`${day}T12:00:00`).toLocaleDateString("en", { weekday: "narrow" })}
            </li>
          ))}
        </ul>
      </div>

      <nav className="tx-quick" aria-label="Shortcuts">
        <Link href="/journey"><MapIcon size={18} aria-hidden="true" /> {t("nav.journey")}</Link>
        <Link href="/plans"><Route size={18} aria-hidden="true" /> {t("nav.plans")}</Link>
        <Link href="/journal"><NotebookPen size={18} aria-hidden="true" /> {t("nav.journal")}</Link>
        <Link href="/cards"><Palette size={18} aria-hidden="true" /> {t("nav.cards")}</Link>
      </nav>
    </section>
  );
}
