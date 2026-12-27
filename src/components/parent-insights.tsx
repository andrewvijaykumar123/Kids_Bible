"use client";

import { MessageCircleHeart, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { BADGES, dayKey, liveStreak } from "@/lib/gamify";
import { buildDailyPlan } from "@/lib/daily";
import { loadQuizProgress } from "@/lib/quiz";
import { useCurrentHour } from "@/lib/use-clock";

/** Plain-language progress summary for grownups, with a conversation starter from today's story. */
export function ParentInsights() {
  const { profile } = useProfile();
  const [quiz] = useState(() => (typeof window === "undefined" ? {} : loadQuizProgress()));
  const hour = useCurrentHour();
  const plan = useMemo(
    () => (profile && hour ? buildDailyPlan(profile.ageId, [], new Date(hour)) : null),
    [profile, hour],
  );
  if (!profile || !plan) return null;

  const streak = liveStreak(profile.streak, dayKey(new Date()));
  const learned = Object.values(profile.memory).filter((c) => c.box >= 2).length;
  const games = Object.values(profile.games).reduce((sum, record) => sum + record.plays, 0);
  const sessions = quiz[profile.ageId]?.sessions ?? 0;

  return (
    <section className="settings-card insights" aria-labelledby="insights-title">
      <div className="panel-heading">
        <span className="panel-icon"><Sparkles /></span>
        <div>
          <h2 id="insights-title">How things are going</h2>
          <p>A gentle picture of growth. Missing days is normal and never counted against anyone.</p>
        </div>
      </div>
      <dl className="insight-list">
        <div><dt>Current streak</dt><dd>{streak} day{streak === 1 ? "" : "s"}</dd></div>
        <div><dt>Best streak</dt><dd>{profile.streak.best} day{profile.streak.best === 1 ? "" : "s"}</dd></div>
        <div><dt>Verses learned</dt><dd>{learned}</dd></div>
        <div><dt>Quizzes played</dt><dd>{sessions}</dd></div>
        <div><dt>Games finished</dt><dd>{games}</dd></div>
        <div><dt>Badges</dt><dd>{profile.badges.length} of {BADGES.length}</dd></div>
        <div><dt>Topics explored</dt><dd>{profile.completedScenarios.length}</dd></div>
      </dl>
      <div className="insight-starter">
        <MessageCircleHeart size={18} aria-hidden="true" />
        <p>
          <strong>Talk about it tonight:</strong> {plan.variant.wonder}
        </p>
      </div>
    </section>
  );
}
