"use client";

import {
  ArrowRight,
  Cloud,
  Compass,
  Flame,
  HandHeart,
  Heart,
  HelpCircle,
  Rainbow,
  Shield,
  Sparkles,
  Sun,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Stagger, StaggerItem } from "@/components/motion";
import { CompanionBack, CompanionReplyView } from "@/components/companion-reply";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import { SCENARIOS } from "@/content/scenarios";
import type { Scenario } from "@/content/types";
import { buildCompanionReply, type CompanionReply } from "@/lib/companion";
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

export function CompanionView({ initialTopic }: { initialTopic?: string }) {
  const { profile, ready } = useProfile();
  const validInitial = initialTopic && SCENARIOS.some((item) => item.id === initialTopic);
  const [activeTopic, setActiveTopic] = useState<string | null>(validInitial ? initialTopic : null);
  const [remoteReply, setRemoteReply] = useState<CompanionReply | null>(null);

  const localReply = useMemo(
    () =>
      profile && activeTopic ? buildCompanionReply(activeTopic, profile.ageId) : null,
    [activeTopic, profile],
  );
  const reply = remoteReply?.topic.id === activeTopic ? remoteReply : localReply;

  useEffect(() => {
    if (!profile || !activeTopic) return;
    const controller = new AbortController();
    fetch("/api/companion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topicId: activeTopic, ageId: profile.ageId }),
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: CompanionReply | null) => {
        if (data) setRemoteReply(data);
      })
      .catch(() => {
        // The local curated-content engine remains available offline.
      });
    return () => controller.abort();
  }, [activeTopic, profile]);

  const openTopic = (topicId: string) => {
    setRemoteReply(null);
    setActiveTopic(topicId);
  };

  if (!ready || !profile) {
    return <div className="content-loading" role="status"><span className="loading-orbit" /> Making room…</div>;
  }

  const age = getAgeBand(profile.ageId);

  if (reply) {
    return (
      <div className="companion-page">
        <CompanionBack onClick={() => setActiveTopic(null)} />
        <CompanionReplyView reply={reply} onBack={() => setActiveTopic(null)} />
      </div>
    );
  }

  return (
    <div className="companion-page">
      <section className="companion-heading">
        <span className="eyebrow"><Sparkles size={14} /> {age.name} · {age.years}</span>
        <h1>What’s on<br /><em>your heart?</em></h1>
        <p>Choose what feels closest. There is no right answer, and you can take your time.</p>
      </section>

      <section aria-label="Choose a feeling or situation">
        <Stagger className="topic-grid" stagger={0.045}>
          {SCENARIOS.map((scenario) => {
            const Icon = ICONS[scenario.icon];
            return (
              <StaggerItem className="topic-motion-card" key={scenario.id}>
                <button
                  type="button"
                  className={cn("topic-card", `topic-${scenario.color}`)}
                  onClick={() => openTopic(scenario.id)}
                >
                  <span className="topic-icon"><Icon size={22} aria-hidden="true" /></span>
                  <strong>{scenario.shortTitle}</strong>
                  <span>{scenario.summary}</span>
                  <ArrowRight size={16} className="topic-arrow" aria-hidden="true" />
                </button>
              </StaggerItem>
            );
          })}
        </Stagger>
      </section>

      <div className="companion-away">
        <Shield size={20} />
        <p>
          This is a guided space, not a live chat. For something urgent or unsafe, go to a
          trusted adult now. <Link href="/parent">Grown-ups can read how this works.</Link>
        </p>
      </div>

      <footer className="trust-footer">
        <Shield size={17} />
        <p>{TRUSTED_ADULT_NOTICE}</p>
      </footer>
    </div>
  );
}
