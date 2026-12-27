"use client";

import { useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { ConversationGuides, DataCard } from "@/components/parent-guides";
import { OfflineAndFamily, PlaySettings } from "@/components/parent-extras";
import { ExperienceSettings, SafetyExplainer } from "@/components/parent-settings";
import { STORIES } from "@/content/stories";
import { cn } from "@/lib/utils";

const TABS = ["Child", "Play", "Offline", "Safety"] as const;

export function ParentDashboard() {
  const { profile } = useProfile();
  const [tab, setTab] = useState<(typeof TABS)[number]>(profile ? "Child" : "Play");

  return (
    <div className="screen screen-centre">
      <div className="panel parent-panel">
        <div className="tab-row" role="tablist" aria-label="Grown-up sections">
          {TABS.map((name) => (
            <button key={name} type="button" role="tab" aria-selected={tab === name} className={cn("tab", tab === name && "is-active")} onClick={() => setTab(name)}>{name}</button>
          ))}
        </div>
        <div className="parent-body" role="tabpanel">
          {tab === "Child" && (profile ? (
            <>
              <p>{profile.completedStories.length} of {STORIES.length} stories explored · {profile.moments} reflective moments</p>
              <ExperienceSettings key={profile.onboardedAt} />
              <DataCard />
            </>
          ) : <p>Set up a child from the start screen first.</p>)}
          {tab === "Play" && <PlaySettings />}
          {tab === "Offline" && <OfflineAndFamily />}
          {tab === "Safety" && (<><SafetyExplainer /><ConversationGuides /></>)}
        </div>
      </div>
    </div>
  );
}
