"use client";

import { Printer, Users } from "lucide-react";
import { useMemo } from "react";
import { useProfile } from "@/components/profile-provider";
import { buildDailyPlan } from "@/lib/daily";

/** A family devotion card to read together or print. Sharing a screen is the point, so it is simple. */
export function FamilyDevotion() {
  const { profile, ready } = useProfile();
  const plan = useMemo(
    () => (profile ? buildDailyPlan(profile.ageId, [], new Date()) : null),
    [profile],
  );
  if (!ready || !profile || !plan) {
    return <div className="content-loading" role="status">Preparing the family card…</div>;
  }

  const steps = [
    { who: "A grownup reads", title: plan.scripture.reference, text: `\u201C${plan.scripture.text}\u201D` },
    { who: "A child retells", title: plan.story.title, text: plan.variant.pages[0] },
    { who: "Everyone wonders", title: "Wonder together", text: plan.variant.wonder },
    { who: "Try it this week", title: "One small step", text: plan.variant.practice },
    { who: "Pray together", title: "A family prayer", text: plan.variant.prayer },
  ];

  return (
    <div className="devotion-page">
      <span className="eyebrow"><Users size={14} /> Family devotion</span>
      <h1>Together tonight</h1>
      <p className="devotion-lead">Take turns. There are no wrong answers, only good conversations.</p>
      <ol className="devotion-steps">
        {steps.map((step) => (
          <li key={step.who} className="devotion-step">
            <small>{step.who}</small>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
      <div className="devotion-actions">
        <button type="button" className="button button-primary" onClick={() => window.print()}>
          <Printer size={17} aria-hidden="true" /> Print this card
        </button>
      </div>
    </div>
  );
}
