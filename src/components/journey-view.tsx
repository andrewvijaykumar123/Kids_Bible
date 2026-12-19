"use client";

import { Flame, Lock, Map as MapIcon, NotebookPen, Route, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo, type CSSProperties } from "react";
import { useProfile } from "@/components/profile-provider";
import { BrandMark } from "@/components/brand";
import { ERAS, ERA_TONES, eraOf } from "@/components/story-map";
import { LIBRARY_CATALOG } from "@/content/stories/catalog";
import { BADGES, addDays, dayKey, gardenSlots, liveStreak } from "@/lib/gamify";
import { PLANS, percentDone } from "@/lib/plans";

const WEEKS = 12;

/** Twelve weeks of days, aligned so each column is Sunday to Saturday. */
function calendarCells(today: string): (string | null)[] {
  const start = addDays(today, -(WEEKS * 7 - 1));
  const lead = new Date(`${start}T12:00:00`).getDay();
  return [...Array.from({ length: lead }, () => null), ...Array.from({ length: WEEKS * 7 }, (_, i) => addDays(start, i))];
}

export function JourneyView() {
  const { profile, ready } = useProfile();
  const today = dayKey(new Date());

  const eraStats = useMemo(() => {
    const totals = new Map<string, number>();
    const done = new Map<string, number>();
    const finished = new Set(profile?.completedStories ?? []);
    for (const story of LIBRARY_CATALOG) {
      const era = eraOf(story);
      if (!era) continue;
      totals.set(era, (totals.get(era) ?? 0) + 1);
      if (finished.has(story.slug)) done.set(era, (done.get(era) ?? 0) + 1);
    }
    return ERAS.map((era, index) => ({
      era,
      tone: ERA_TONES[index],
      total: totals.get(era.id) ?? 0,
      done: done.get(era.id) ?? 0,
    }));
  }, [profile?.completedStories]);

  if (!ready || !profile) {
    return (
      <div className="content-loading" role="status">
        <BrandMark className="brand-loader" /> Opening your journey…
      </div>
    );
  }

  const streak = liveStreak(profile.streak, today);
  const active = new Set(profile.activity);
  const cells = calendarCells(today);
  const earned = new Set(profile.badges);
  const verses = Object.keys(profile.memory).length;
  const garden = gardenSlots(profile.completedStories.length);
  const activeDays = profile.activity.filter((day) => day >= cells.find(Boolean)!).length;

  return (
    <div className="jy-page">
      <header className="jy-head">
        <span className="eyebrow"><MapIcon size={14} /> Your journey</span>
        <h1>Look how far you have walked{profile.nickname ? `, ${profile.nickname}` : ""}.</h1>
        <p>Every story, verse and quiet moment is a step. Missing a day is okay, your light waits for you.</p>
      </header>

      <section className="jy-stats" aria-label="Your numbers">
        <div className="jy-stat" data-accent="flame">
          <Flame size={22} aria-hidden="true" />
          <strong>{streak}</strong>
          <span>{streak === 1 ? "day of light" : "days of light"}</span>
          <small>Best: {profile.streak.best}</small>
        </div>
        <div className="jy-stat">
          <Sparkles size={22} aria-hidden="true" />
          <strong>{profile.completedStories.length}</strong>
          <span>stories finished</span>
          <small>of {LIBRARY_CATALOG.length}</small>
        </div>
        <div className="jy-stat">
          <Route size={22} aria-hidden="true" />
          <strong>{verses}</strong>
          <span>verses practised</span>
          <small>{profile.moments} quiet moments</small>
        </div>
        <div className="jy-stat">
          <NotebookPen size={22} aria-hidden="true" />
          <strong>{profile.journal.length}</strong>
          <span>journal notes</span>
          <small>{profile.journal.filter((entry) => entry.answered).length} answered</small>
        </div>
      </section>

      <section className="jy-card" aria-labelledby="jy-cal">
        <div className="jy-card-head">
          <h2 id="jy-cal">The last 12 weeks</h2>
          <span>{activeDays} active {activeDays === 1 ? "day" : "days"}</span>
        </div>
        <div className="jy-cal" role="img" aria-label={`${activeDays} active days in the last 12 weeks`}>
          {cells.map((day, index) => (
            <span
              key={day ?? `pad-${index}`}
              className="jy-cell"
              data-state={day === null ? "pad" : active.has(day) ? "on" : "off"}
              data-today={day === today ? "true" : undefined}
              title={day ?? undefined}
            />
          ))}
        </div>
        <div className="jy-legend" aria-hidden="true">
          <span className="jy-cell" data-state="off" /> a quiet day
          <span className="jy-cell" data-state="on" /> a day of light
        </div>
      </section>

      <section className="jy-card" aria-labelledby="jy-eras">
        <div className="jy-card-head">
          <h2 id="jy-eras">Through the Bible</h2>
          <Link className="text-link" href="/stories">Find a story</Link>
        </div>
        <ul className="jy-eras">
          {eraStats.map(({ era, tone, total, done }) => (
            <li key={era.id} style={{ "--era-day": tone.day, "--era-night": tone.night } as CSSProperties}>
              <div>
                <strong>{era.label}</strong>
                <span>{done} of {total}</span>
              </div>
              <div
                className="jy-bar"
                role="progressbar"
                aria-label={`${era.label} progress`}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={done}
              >
                <span style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="jy-card" aria-labelledby="jy-plans">
        <div className="jy-card-head">
          <h2 id="jy-plans">Reading plans</h2>
          <Link className="text-link" href="/plans">All plans</Link>
        </div>
        <ul className="jy-plan-list">
          {PLANS.map((plan) => {
            const progress = profile.plans[plan.id];
            return (
              <li key={plan.id}>
                <Link href={`/plans/${plan.id}`}>
                  <span aria-hidden="true">{plan.emoji}</span>
                  <strong>{plan.title}</strong>
                  <small>{progress ? `${percentDone(plan, progress, profile.completedStories)}% done` : "Not started"}</small>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {garden.some((kind) => kind !== "empty") && (
        <section className="jy-card" aria-labelledby="jy-garden">
          <h2 id="jy-garden">Your garden</h2>
          <ul className="ach-garden" aria-label={`${profile.completedStories.length} stories grown`}>
            {garden.map((kind, i) => (
              <li key={i} data-kind={kind} aria-hidden="true">
                {kind === "tree" ? "🌳" : kind === "plant" ? "🌿" : kind === "sprout" ? "🌱" : "·"}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="jy-card" aria-labelledby="jy-badges">
        <div className="jy-card-head">
          <h2 id="jy-badges">Badges</h2>
          <span>{earned.size} of {BADGES.length}</span>
        </div>
        <ul className="ach-badges">
          {BADGES.map((badge) => {
            const has = earned.has(badge.id);
            return (
              <li key={badge.id} className="ach-badge" data-earned={has ? "true" : "false"}>
                <span className="ach-glyph" aria-hidden="true">{has ? badge.glyph : <Lock size={16} />}</span>
                <strong>{badge.title}</strong>
                <small>{has ? "Earned" : badge.hint}</small>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
