import { ArrowRight, BookHeart, Check, Flame } from "lucide-react";
import Link from "next/link";
import type { DailyPlan } from "@/lib/daily";

export function RhythmSection({ plan }: { plan: DailyPlan }) {
  return (
    <section className="rhythm-section">
      <div className="section-heading">
        <span className="eyebrow">A rhythm, not a streak</span>
        <h2>Three minutes. One true thing.</h2>
      </div>
      <div className="rhythm-grid">
        <Link className="rhythm-card" href={`/stories/${plan.story.slug}`}>
          <span className="rhythm-number">01</span>
          <BookHeart />
          <h3>Wonder</h3>
          <p>Enter the story and notice what captures you.</p>
        </Link>
        <Link className="rhythm-card" href={`/companion?topic=${plan.scenario.id}`}>
          <span className="rhythm-number">02</span>
          <Flame />
          <h3>Reflect</h3>
          <p>Bring one real feeling or question into the light.</p>
        </Link>
        <Link className="rhythm-card" href="/scripture">
          <span className="rhythm-number">03</span>
          <HeartPulseIcon />
          <h3>Carry</h3>
          <p>Choose one small practice to live out today.</p>
        </Link>
      </div>
      <div className="daily-action">
        <div className="daily-action-icon"><Check size={20} /></div>
        <div>
          <span className="eyebrow">One small step</span>
          <h3>{plan.variant.practice}</h3>
        </div>
        <Link className="button button-soft" href={`/stories/${plan.story.slug}`}>
          Take it into the story <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}

function HeartPulseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
      <path d="M3.5 12h4l1.7-3 3 6 2-4 1.5 2h4.8" />
    </svg>
  );
}
