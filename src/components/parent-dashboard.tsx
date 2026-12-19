"use client";

import { LockKeyhole, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import { useMotionSettings } from "@/components/motion";
import { useProfile } from "@/components/profile-provider";
import { ConversationGuides, DataCard } from "@/components/parent-guides";
import { ExperienceSettings, SafetyExplainer } from "@/components/parent-settings";
import { ParentAccount } from "@/components/parent-account";
import { AnalyticsConsent } from "@/components/analytics-consent";
import { ParentInsights } from "@/components/parent-insights";
import { FamilyTools } from "@/components/family-tools";
import { LIBRARY_CATALOG } from "@/content/stories/catalog";

export function ParentDashboard() {
  const { profile } = useProfile();
  const { reduce } = useMotionSettings();
  if (!profile) return null;

  return (
    <div className="parent-page">
      <motion.section
        className="parent-heading"
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduce ? 0 : 0.44, ease: [0.22, 1, 0.36, 1] }}
      >
        <div>
          <span className="eyebrow"><ShieldCheck size={14} /> Grownup space</span>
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
      </motion.section>

      <motion.section
        className="parent-stats"
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 0.07 }}
      >
        <div><strong>{profile.completedStories.length}</strong><span>stories explored</span></div>
        <div><strong>{profile.moments}</strong><span>reflective moments</span></div>
        <div><strong>{profile.savedStories.length}</strong><span>saved stories</span></div>
        <div><strong>{LIBRARY_CATALOG.length}</strong><span>stories in the library</span></div>
      </motion.section>

      <div className="parent-grid">
        <ExperienceSettings />
        <FamilyTools />
        <ParentInsights />
        <ParentAccount />
        <AnalyticsConsent />
        <SafetyExplainer />
      </div>

      <ConversationGuides />
      <DataCard />
    </div>
  );
}
