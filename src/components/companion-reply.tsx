"use client";

import {
  ArrowLeft,
  Check,
  Cloud,
  Compass,
  Flame,
  HandHeart,
  Heart,
  HelpCircle,
  MessageCircleHeart,
  Rainbow,
  Shield,
  ShieldAlert,
  Sparkles,
  Sun,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { AiCompanionFollowUp } from "@/components/ai/ai-companion-followup";
import { useProfile } from "@/components/profile-provider";
import { SCENARIOS } from "@/content/scenarios";
import type { Scenario } from "@/content/types";
import type { CompanionReply } from "@/lib/companion";
import { TRUSTED_ADULT_NOTICE } from "@/lib/safety";
import { cn } from "@/lib/utils";

const ICONS: Record<Scenario["icon"], LucideIcon> = {
  cloud: Cloud,
  users: Users,
  shield: Shield,
  heart: Heart,
  flame: Flame,
  sun: Sun,
  rain: Rainbow,
  hands: HandHeart,
  compass: Compass,
  question: HelpCircle,
};

export function CompanionReplyView({
  reply,
  loading,
  onBack,
}: {
  reply: CompanionReply;
  loading?: boolean;
  onBack: () => void;
}) {
  const { profile, completeScenario } = useProfile();
  const [acknowledged, setAcknowledged] = useState(false);
  const Icon = ICONS[SCENARIOS.find((item) => item.id === reply.topic.id)?.icon ?? "heart"];

  return (
    <section className={cn("reply-shell", `topic-${reply.topic.color}`, loading && "is-loading")}>
      <header className="reply-header">
        <span className="reply-icon"><Icon size={24} aria-hidden="true" /></span>
        <div>
          <span className="eyebrow"><Sparkles size={14} /> A gentle place to begin</span>
          <h1>{reply.topic.title}</h1>
          <p>Shaped for ages {reply.ageLabel}</p>
        </div>
      </header>

      <div className="reply-conversation">
        <div className="reply-user-bubble">
          <MessageCircleHeart size={17} /> I chose this because it feels close to what I’m carrying.
        </div>
        <div className="reply-bubble">
          <p className="reply-empathy">{reply.variant.empathy}</p>
          <div className="reply-question">
            <span>Stay here for a moment</span>
            <strong>{reply.variant.prompt}</strong>
          </div>
        </div>
      </div>

      {reply.topic.needsAdult && (
        <div className="trusted-adult-banner">
          <ShieldAlert size={21} />
          <p>
            <strong>This is too important to carry alone.</strong> Tell a trusted adult today. If
            you are in immediate danger, contact local emergency services.
          </p>
        </div>
      )}

      <div className="reply-guidance">
        <article className="scripture-card">
          <span className="card-kicker">God’s word to hold</span>
          <blockquote>“{reply.scripture.text}”</blockquote>
          <strong>{reply.scripture.reference} · World English Bible</strong>
        </article>
        <article className="next-step-card">
          <span className="card-kicker">One next step</span>
          <p>{reply.variant.practice}</p>
        </article>
        <article className="prayer-card">
          <span className="card-kicker">A prayer you can make your own</span>
          <p>{reply.variant.prayer}</p>
        </article>
      </div>

      {profile && (
        <AiCompanionFollowUp topicId={reply.topic.id} ageId={profile.ageId} />
      )}

      <div className="reply-actions">
        <button
          className="button button-primary"
          type="button"
          onClick={() => {
            completeScenario(reply.topic.id);
            setAcknowledged(true);
          }}
          disabled={acknowledged}
        >
          {acknowledged ? <><Check size={17} /> Next step noted</> : "I’ll try this next step"}
        </button>
        <button className="button button-soft" type="button" onClick={onBack}>
          Explore another feeling
        </button>
      </div>

      {acknowledged && (
        <div className="reply-thanks">
          <Sparkles size={18} /> Small steps count. You can return to this any time.
        </div>
      )}

      <footer className="trust-footer">
        <Shield size={17} />
        <p>{TRUSTED_ADULT_NOTICE}</p>
      </footer>
    </section>
  );
}

export function CompanionBack({ onClick }: { onClick: () => void }) {
  return (
    <button className="back-link" type="button" onClick={onClick}>
      <ArrowLeft size={17} /> All feelings
    </button>
  );
}
