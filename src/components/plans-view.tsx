"use client";

import { ArrowLeft, ArrowRight, Check, CircleDashed, Play } from "lucide-react";
import Link from "next/link";
import { useProfile } from "@/components/profile-provider";
import { BrandMark } from "@/components/brand";
import { LIBRARY_CATALOG } from "@/content/stories/catalog";
import { PLANS, doneDays, markDay, nextDay, percentDone, planById, startPlan, unmarkDay } from "@/lib/plans";

const TITLES = new Map(LIBRARY_CATALOG.map((story) => [story.slug, story.title]));

function Loading() {
  return (
    <div className="content-loading" role="status">
      <BrandMark className="brand-loader" /> Opening plans…
    </div>
  );
}

export function PlansList() {
  const { profile, ready, mutate } = useProfile();
  if (!ready || !profile) return <Loading />;

  return (
    <div className="jy-page">
      <header className="jy-head">
        <span className="eyebrow">Reading plans</span>
        <h1>One story a day, in a good order.</h1>
        <p>Pick a plan and follow it at your own pace. Finish a story and its day is ticked off for you.</p>
      </header>
      <ul className="plan-grid">
        {PLANS.map((plan) => {
          const progress = profile.plans[plan.id];
          const percent = percentDone(plan, progress, profile.completedStories);
          const next = nextDay(plan, progress, profile.completedStories);
          return (
            <li key={plan.id} className="plan-card">
              <span className="plan-emoji" aria-hidden="true">{plan.emoji}</span>
              <h2>{plan.title}</h2>
              <p>{plan.blurb}</p>
              <small>{plan.slugs.length} days</small>
              {progress && (
                <div className="jy-bar" role="progressbar" aria-label={`${plan.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
                  <span style={{ width: `${percent}%` }} />
                </div>
              )}
              <div className="plan-actions">
                {progress ? (
                  <Link className="button button-primary" href={`/plans/${plan.id}`}>
                    {next ? `Continue, day ${next}` : "Review plan"} <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                ) : (
                  <Link
                    className="button button-primary"
                    href={`/plans/${plan.id}`}
                    onClick={() => mutate((current) => ({ ...current, plans: startPlan(current.plans, plan.id) }))}
                  >
                    Start this plan <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function PlanDetail({ id }: { id: string }) {
  const { profile, ready, mutate } = useProfile();
  const plan = planById(id);
  if (!ready || !profile) return <Loading />;
  if (!plan) return null;

  const progress = profile.plans[id];
  const done = doneDays(plan, progress, profile.completedStories);
  const next = nextDay(plan, progress, profile.completedStories);
  const percent = percentDone(plan, progress, profile.completedStories);

  return (
    <div className="jy-page">
      <Link className="quiet-link" href="/plans"><ArrowLeft size={15} /> All plans</Link>
      <header className="jy-head">
        <span className="eyebrow"><span aria-hidden="true">{plan.emoji}</span> {plan.slugs.length} days</span>
        <h1>{plan.title}</h1>
        <p>{plan.blurb}</p>
        {progress ? (
          <div className="jy-bar" role="progressbar" aria-label="Plan progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <span style={{ width: `${percent}%` }} />
          </div>
        ) : (
          <button
            type="button"
            className="button button-primary"
            onClick={() => mutate((current) => ({ ...current, plans: startPlan(current.plans, id) }))}
          >
            <Play size={16} aria-hidden="true" /> Start this plan
          </button>
        )}
      </header>

      <ol className="plan-days">
        {plan.slugs.map((slug, index) => {
          const day = index + 1;
          const finished = done.has(day);
          return (
            <li key={slug} data-done={finished ? "true" : "false"} data-next={day === next && progress ? "true" : undefined}>
              <span className="plan-day-mark" aria-hidden="true">{finished ? <Check size={16} /> : <CircleDashed size={16} />}</span>
              <Link href={`/stories/${slug}`} className="plan-day-link">
                <small>Day {day}</small>
                <strong>{TITLES.get(slug) ?? slug}</strong>
              </Link>
              <button
                type="button"
                className="button button-ghost"
                aria-pressed={finished}
                disabled={profile.completedStories.includes(slug)}
                onClick={() =>
                  mutate(
                    (current) => ({
                      ...current,
                      plans: finished && !profile.completedStories.includes(slug)
                        ? unmarkDay(current.plans, id, day)
                        : markDay(startPlan(current.plans, id), id, day),
                    }),
                    !finished,
                  )
                }
              >
                {finished ? "Done" : "Mark done"}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
