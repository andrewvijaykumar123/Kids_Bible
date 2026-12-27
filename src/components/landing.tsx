"use client";

import { Play } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Brand } from "@/components/brand";
import { useProfile } from "@/components/profile-provider";
import { Sheet } from "@/components/sheet";

export function Landing() {
  const { profile } = useProfile();
  const [about, setAbout] = useState(false);
  return (
    <main className="screen screen-bottom screen-full" id="main-content">
      <header className="landing-top"><Brand /></header>
      <div className="panel landing-panel">
        <h1>Big questions. Gentle truth. Always with you.</h1>
        <p>Bible stories that come alive, the complete Bible, and help for real life, for ages 3–18.</p>
        <Link className="button button-primary button-big" href={profile ? "/home" : "/welcome"} data-autofocus>
          <Play size={22} fill="currentColor" /> {profile ? "Continue" : "Start"}
        </Link>
        <div className="panel-row">
          <Link className="button button-soft" href="/parent">For parents</Link>
          <button type="button" className="button button-soft" onClick={() => setAbout(true)}>About</button>
        </div>
      </div>
      {about && (
        <Sheet title="About Kids Bible" onClose={() => setAbout(false)}>
          <ul className="plain-list">
            <li>Six animated Bible stories, told for five age groups.</li>
            <li>All 66 books in the public-domain World English Bible.</li>
            <li>Guided help for worries, friendship, doubt and more. It is not an open chat.</li>
            <li>No ads, trackers or public profiles. Progress stays on this device.</li>
            <li>Stories and Bible books can be saved for offline use.</li>
          </ul>
        </Sheet>
      )}
    </main>
  );
}
