"use client";

import { ArrowRight, BookHeart, Clock3, Compass, Play, Sparkles } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useMemo, ViewTransition } from "react";
import { useMotionSettings } from "@/components/motion";
import { AnimatedTitle } from "@/components/titles";
import { ContinueCard } from "@/components/continue-card";
import { TodayExtras } from "@/components/today-extras";
import { Achievements } from "@/components/achievements";
import { ProgressRing } from "@/components/progress-ring";
import { Scene } from "@/components/scene/scene";
import { StoryPoster } from "@/components/story-poster";
import { BrandMark } from "@/components/brand";
import { useProfile } from "@/components/profile-provider";
import { RhythmSection } from "@/components/today-rhythm";
import { getAgeBand } from "@/content/ages";
import { SCRIPTURE_TRANSLATION } from "@/content/scriptures";
import { CORE_STORY_DAYS } from "@/content/stories/catalog";
import { buildDailyPlan } from "@/lib/daily";
import { sceneSpecFor } from "@/components/scene/spec";
import { litForTheme } from "@/cinema/backdrops";
import { useDarkTheme } from "@/cinema/stage";
import { setFeature, useStageLive } from "@/cinema/store";
import { getCatalogStory } from "@/content/stories/catalog";
import { storyTransitionName } from "@/lib/motion";
import { useT } from "@/lib/i18n";
import { useCurrentHour } from "@/lib/use-clock";
import { clamp, cn } from "@/lib/utils";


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
  const t = useT();
  const hourKey = useCurrentHour();
  const plan = useMemo(
    () => (profile && hourKey ? buildDailyPlan(profile.ageId, [], new Date(hourKey)) : null),
    [profile, hourKey],
  );
  const dark = useDarkTheme();
  const stageLive = useStageLive();
  const todaySlug = plan?.story.slug;
  const entry = todaySlug ? getCatalogStory(todaySlug) : undefined;
  useEffect(() => {
    if (!entry) return;
    // Today opens onto the set of today's story.
    setFeature({ spec: litForTheme(sceneSpecFor(entry), dark), key: `today-${entry.slug}-${dark}`, shot: { move: "track" }, film: false });
    return () => setFeature(null);
  }, [entry, dark]);
  const nowInfo = useMemo(() => {
    if (!hourKey) {
      return { greetingKey: "greeting.morning" as const, dateLabel: "", dayPart: "morning" as const };
    }
    const now = new Date(hourKey);
    const hour = now.getHours();
    return {
      greetingKey: hour < 12 ? ("greeting.morning" as const) : hour < 18 ? ("greeting.afternoon" as const) : ("greeting.evening" as const),
      dayPart: hour < 12 ? ("morning" as const) : hour < 18 ? ("afternoon" as const) : ("evening" as const),
      dateLabel: new Intl.DateTimeFormat("en", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }).format(now),
    };
  }, [hourKey]);

  if (!ready || !profile || !plan) {
    return (
      <div className="content-loading" role="status">
        <BrandMark className="brand-loader" /> Preparing today…
      </div>
    );
  }

  const { greetingKey, dateLabel, dayPart } = nowInfo;
  const greeting = t(greetingKey);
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
          <span className="eyebrow"><Sparkles size={14} /> {dateLabel}, Day {plan.day} of {plan.totalDays}{plan.leapDay ? ", Leap-day bonus" : ""}</span>
          <AnimatedTitle text={`${greeting}${profile.nickname ? `, ${profile.nickname}` : ""}.`} />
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

      <section className="today-grid">
        <motion.article className={cn("today-story", stageLive && "is-live")} {...enter(0.1)}>
          <ViewTransition
            name={storyTransitionName(plan.story.slug)}
            share="morph"
            default="none"
          >
            <StoryPoster
              slug={plan.story.slug}
              title={plan.story.title}
              className="story-artwork"
              priority
              fallback={entry && <Scene spec={sceneSpecFor(entry)} title={plan.story.title} className="story-artwork" />}
            />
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
            {stageLive && (
              <Link className="button today-film" href={`/stories/${plan.story.slug}?film=1`}>
                <Play size={17} fill="currentColor" aria-hidden="true" /> Watch in 3D
              </Link>
            )}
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
            <Link className="text-link text-link-light" href="/memory">
              Learn it by heart <ArrowRight size={15} />
            </Link>
            <Link className="text-link text-link-light" href={`/cards?verse=${verse.id}`}>
              Make a verse card <ArrowRight size={15} />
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

      <ContinueCard />

      <TodayExtras />

      <Achievements />

      {profile.completedStories.length >= CORE_STORY_DAYS && (
        <motion.div className="celebration-strip" {...enter(0.08)}>
          <Sparkles size={18} />
          You have explored every story. Revisit one, or follow today’s life question.
        </motion.div>
      )}

      <RhythmSection plan={plan} />
    </div>
  );
}
