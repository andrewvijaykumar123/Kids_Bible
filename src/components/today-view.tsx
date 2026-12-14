"use client";

import { ArrowRight, BookHeart, Clock3, Compass, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ProgressRing } from "@/components/progress-ring";
import { StoryArtwork } from "@/components/story-artwork";
import { useProfile } from "@/components/profile-provider";
import { RhythmSection } from "@/components/today-rhythm";
import { getAgeBand } from "@/content/ages";
import { SCRIPTURE_TRANSLATION } from "@/content/scriptures";
import { CORE_STORY_DAYS } from "@/content/stories/catalog";
import { buildDailyPlan, type DailyPlan } from "@/lib/daily";
import { clamp } from "@/lib/utils";

export function TodayView() {
  const { profile, ready } = useProfile();
  const [remotePlan, setRemotePlan] = useState<{ key: string; plan: DailyPlan } | null>(null);
  const planKey = profile ? `${profile.ageId}:${profile.completedStories.join(",")}` : "";
  const localPlan = useMemo(
    () => (profile ? buildDailyPlan(profile.ageId, profile.completedStories) : null),
    [profile],
  );
  const plan = remotePlan?.key === planKey ? remotePlan.plan : localPlan;
  const nowInfo = useMemo(() => {
    if (typeof window === "undefined") return { greeting: "Hello", dateLabel: "" };
    const now = new Date();
    const hour = now.getHours();
    return {
      greeting: hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening",
      dateLabel: new Intl.DateTimeFormat("en", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }).format(now),
    };
  }, []);

  useEffect(() => {
    if (!profile) return;
    const controller = new AbortController();
    const params = new URLSearchParams({
      age: profile.ageId,
      completed: profile.completedStories.join(","),
    });
    const key = `${profile.ageId}:${profile.completedStories.join(",")}`;
    fetch(`/api/today?${params.toString()}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((remote: DailyPlan | null) => {
        if (remote) setRemotePlan({ key, plan: remote });
      })
      .catch(() => {
        // The local plan keeps Today usable offline.
      });
    return () => controller.abort();
  }, [profile]);

  if (!ready || !profile || !plan) {
    return (
      <div className="content-loading" role="status">
        <span className="loading-orbit" /> Preparing today…
      </div>
    );
  }

  const { greeting, dateLabel } = nowInfo;
  const age = getAgeBand(profile.ageId);
  const progress = clamp(
    Math.round((profile.completedStories.length / CORE_STORY_DAYS) * 100),
    0,
    100,
  );
  const verse = plan.scripture;

  return (
    <div className="today-page">
      <section className="today-heading">
        <div>
          <span className="eyebrow"><Sparkles size={14} /> {dateLabel} · Day {plan.day} of {plan.totalDays}{plan.leapDay ? " · Leap-day bonus" : ""}</span>
          <h1>{greeting}{profile.nickname ? `, ${profile.nickname}` : ""}.</h1>
          <p>Here is a small place to breathe, wonder, and walk with Jesus today.</p>
        </div>
        <div className="today-path">
          <ProgressRing value={progress} />
          <div>
            <small>Your journey</small>
            <strong>{profile.completedStories.length} of {CORE_STORY_DAYS} stories</strong>
            <span>{profile.moments} meaningful moment{profile.moments === 1 ? "" : "s"}</span>
          </div>
        </div>
      </section>

      {profile.completedStories.length >= CORE_STORY_DAYS && (
        <div className="celebration-strip">
          <Sparkles size={18} />
          You have explored every story. Revisit one, or follow today’s life question.
        </div>
      )}

      <section className="today-grid">
        <article className="today-story">
          <StoryArtwork art={plan.story.art} title={plan.story.title} priority />
          <div className="today-story-overlay">
            <div className="today-story-tags">
              <span>{plan.story.theme}</span>
              <span><Clock3 size={13} /> {plan.story.minutes} min</span>
            </div>
            <h2>{plan.variant.title}</h2>
            <p>{plan.story.subtitle}</p>
            <Link className="button button-cream" href={`/stories/${plan.story.slug}`}>
              Begin today’s story <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </article>

        <div className="today-side">
          <article className="promise-card">
            <span className="card-kicker"><BookHeart size={16} /> A promise to carry</span>
            <blockquote>“{verse.text}”</blockquote>
            <div>
              <strong>{verse.reference}</strong>
              <span>{SCRIPTURE_TRANSLATION}</span>
            </div>
            <p>{verse.meaning[age.readingTier]}</p>
            <Link className="text-link text-link-light" href="/scripture">
              Sit with this verse <ArrowRight size={15} />
            </Link>
          </article>

          <article className="life-card">
            <span className="card-kicker"><Compass size={16} /> Real life, real faith</span>
            <h3>{plan.scenario.title}</h3>
            <p>{plan.scenario.summary}</p>
            <Link href={`/companion?topic=${plan.scenario.id}`} className="life-card-link">
              Find a gentle next step <ArrowRight size={16} />
            </Link>
          </article>
        </div>
      </section>

      <RhythmSection plan={plan} />
    </div>
  );
}
