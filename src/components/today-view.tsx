"use client";

import { BookHeart, Compass, Play } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { Sheet } from "@/components/sheet";
import { getAgeBand } from "@/content/ages";
import { SCRIPTURE_TRANSLATION } from "@/content/scriptures";
import { STORIES } from "@/content/stories";
import { buildDailyPlan } from "@/lib/daily";

export function TodayView() {
  const { profile, ready } = useProfile();
  const [open, setOpen] = useState<"verse" | "life" | null>(null);
  const plan = useMemo(
    () => (profile ? buildDailyPlan(profile.ageId, profile.completedStories) : null),
    [profile],
  );

  if (!ready || !profile || !plan) {
    return <div className="content-loading" role="status"><span className="loading-orbit" /> Preparing today…</div>;
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const age = getAgeBand(profile.ageId);
  const verse = plan.scripture;

  return (
    <div className="screen screen-bottom">
      <div className="panel today-panel">
        <span className="eyebrow">{greeting}{profile.nickname ? `, ${profile.nickname}` : ""}</span>
        <h1>{plan.variant.title}</h1>
        <p>{plan.story.subtitle}</p>
        <Link className="button button-primary button-big" href={`/stories/${plan.story.slug}?play=1`} data-autofocus>
          <Play size={22} fill="currentColor" /> Play · {plan.story.minutes} min
        </Link>
        <div className="panel-row">
          <button type="button" className="button button-soft" onClick={() => setOpen("verse")}><BookHeart size={18} /> Today’s promise</button>
          <button type="button" className="button button-soft" onClick={() => setOpen("life")}><Compass size={18} /> Real life</button>
        </div>
        <div className="star-row" aria-label={`${profile.completedStories.length} of ${STORIES.length} stories explored`}>
          {STORIES.map((story) => (
            <span key={story.slug} className={profile.completedStories.includes(story.slug) ? "is-lit" : ""}>✦</span>
          ))}
        </div>
      </div>

      {open === "verse" && (
        <Sheet title="A promise to carry" onClose={() => setOpen(null)}>
          <blockquote className="big-verse">“{verse.text}”</blockquote>
          <p><strong>{verse.reference}</strong> · {SCRIPTURE_TRANSLATION}</p>
          <p>{verse.meaning[age.readingTier]}</p>
          <Link className="button button-soft" href="/scripture">More promises</Link>
        </Sheet>
      )}
      {open === "life" && (
        <Sheet title={plan.scenario.title} onClose={() => setOpen(null)}>
          <p>{plan.scenario.summary}</p>
          <Link className="button button-primary" href={`/companion?topic=${plan.scenario.id}`}>Find a gentle next step</Link>
        </Sheet>
      )}
    </div>
  );
}
