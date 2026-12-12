"use client";

import { LockKeyhole, ShieldCheck } from "lucide-react";
import { useProfile } from "@/components/profile-provider";
import { ConversationGuides, DataCard } from "@/components/parent-guides";
import { ExperienceSettings, SafetyExplainer } from "@/components/parent-settings";
import { STORIES } from "@/content/stories";

export function ParentDashboard() {
  const { profile } = useProfile();
  if (!profile) return null;

  return (
    <div className="parent-page">
      <section className="parent-heading">
        <div>
          <span className="eyebrow"><ShieldCheck size={14} /> Grown-up space</span>
          <h1>Care, clarity,<br /><em>and conversation.</em></h1>
          <p>
            Adjust the experience, understand how guidance works, and keep the important
            conversations open at home.
          </p>
        </div>
        <div className="parent-privacy-seal">
          <LockKeyhole />
          <strong>Local-first</strong>
          <span>No advertising or behavioural tracking</span>
        </div>
      </section>

      <section className="parent-stats">
        <div><strong>{profile.completedStories.length}</strong><span>stories explored</span></div>
        <div><strong>{profile.moments}</strong><span>reflective moments</span></div>
        <div><strong>{profile.savedStories.length}</strong><span>saved stories</span></div>
        <div><strong>{STORIES.length}</strong><span>in the pilot library</span></div>
      </section>

      <div className="parent-grid">
        <ExperienceSettings />
        <SafetyExplainer />
      </div>

      <ConversationGuides />
      <DataCard />
    </div>
  );
}
