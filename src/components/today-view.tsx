"use client";

import { ArrowRight, BookHeart, Clock3, Compass, Sparkles } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useMemo, useState, ViewTransition } from "react";
import { useMotionSettings } from "@/components/motion";
import { ProgressRing } from "@/components/progress-ring";
import { StoryArtwork } from "@/components/story-artwork";
import { useProfile } from "@/components/profile-provider";
import { RhythmSection } from "@/components/today-rhythm";
import { getAgeBand } from "@/content/ages";
import { SCRIPTURE_TRANSLATION } from "@/content/scriptures";
import { CORE_STORY_DAYS } from "@/content/stories/catalog";
import { buildDailyPlan, type DailyPlan } from "@/lib/daily";
import { storyTransitionName } from "@/lib/motion";
import { clamp, dayKey } from "@/lib/utils";


function previewText(value: string): string {
  const sentences = value.match(/.+?[.!?](?:\s|$)/gu) ?? [value];
  let preview = "";
  for (const sentence of sentences) {
    preview += sentence;
    if (preview.trim().length >= 90) break;
  }
  return preview.trim();
}


export function TodayView() {
  const { profile, ready } = useProfile();
  const { reduce } = useMotionSettings();
  const [remotePlan, setRemotePlan] = useState<{ key: string; plan: DailyPlan } | null>(null);
  const today = useMemo(() => dayKey(), []);
  const planKey = profile ? `${today}:${profile.ageId}` : "";
  const localPlan = useMemo(
    () => (profile ? buildDailyPlan(profile.ageId, [], new Date()) : null),
    [profile],
  );
  const plan = remotePlan?.key === planKey ? remotePlan.plan : localPlan;
  const nowInfo = useMemo(() => {
    if (typeof window === "undefined") {
      return { greeting: "Hello", dateLabel: "", dayPart: "morning" as const };
    }
    const now = new Date();
    const hour = now.getHours();
    return {
      greeting: hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening",
      dayPart: hour < 12 ? ("morning" as const) : hour < 18 ? ("afternoon" as const) : ("evening" as const),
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
      date: today,
    });
    const key = `${today}:${profile.ageId}`;
    fetch(`/api/today?${params.toString()}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((remote: DailyPlan | null) => {
        if (remote) setRemotePlan({ key, plan: remote });
      })
      .catch(() => {
        // The local plan keeps Today usable offline.
      });
    return () => controller.abort();
  }, [profile, today]);

  if (!ready || !profile || !plan) {
    return (
      <div className="content-loading" role="status">
        <span className="loading-orbit" /> Preparing today…
      </div>
    );
  }

  const { greeting, dateLabel, dayPart } = nowInfo;
  const age = getAgeBand(profile.ageId);
  const progress = clamp(
    Math.round((profile.completedStories.length / CORE_STORY_DAYS) * 100),
    0,
    100,
  );
  const verse = plan.scripture;
  const enter = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <div className="today-page" data-day-part={dayPart}>
      <motion.section className="today-heading" {...enter()}>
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
      </motion.section>

      {profile.completedStories.length >= CORE_STORY_DAYS && (
        <motion.div className="celebration-strip" {...enter(0.08)}>
          <Sparkles size={18} />
          You have explored every story. Revisit one, or follow today’s life question.
        </motion.div>
      )}

      <section className="today-grid">
        <motion.article className="today-story" {...enter(0.1)}>
          <ViewTransition
            name={storyTransitionName(plan.story.slug)}
            share="morph"
            default="none"
          >
            <StoryArtwork art={plan.story.art} title={plan.story.title} priority />
          </ViewTransition>
          <div className="today-story-overlay">
            <div className="today-story-tags">
              <span>{age.years} telling</span>
              <span>{plan.story.theme}</span>
              <span><Clock3 size={13} /> {plan.story.minutes} min</span>
            </div>
            <h2>{plan.variant.title}</h2>
            <p>{previewText(plan.variant.pages[0])}</p>
            <Link
              className="button button-cream"
              href={`/stories/${plan.story.slug}`}
              transitionTypes={["story-open"]}
            >
              Begin today’s story <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </motion.article>

        <div className="today-side">
          <motion.article className="promise-card" {...enter(0.16)}>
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
          </motion.article>

          <motion.article className="life-card" {...enter(0.22)}>
            <span className="card-kicker"><Compass size={16} /> Real life, real faith</span>
            <h3>{plan.scenario.title}</h3>
            <p>{plan.scenario.summary}</p>
            <Link href={`/companion?topic=${plan.scenario.id}`} className="life-card-link">
              Find a gentle next step <ArrowRight size={16} />
            </Link>
          </motion.article>
        </div>
      </section>

      <RhythmSection plan={plan} />
    </div>
  );
}
