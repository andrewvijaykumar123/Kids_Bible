"use client";

import { BookHeart, Download, LockKeyhole, RotateCcw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { exportProfile } from "@/lib/profile-storage";
import { clearEverything } from "@/lib/roster";
import { cn } from "@/lib/utils";

export function ConversationGuides() {
  return (
    <section className="conversation-guides">
      <div className="section-heading">
        <span className="eyebrow"><BookHeart size={14} /> After the screen</span>
        <h2>Three questions worth asking.</h2>
      </div>
      <div className="guide-grid">
        <article><span>01</span><h3>“What did you notice?”</h3><p>Let them lead. Curiosity invites more than correction.</p></article>
        <article><span>02</span><h3>“Where did you disagree?”</h3><p>Make room for honest thought and questions.</p></article>
        <article><span>03</span><h3>“What is one small step?”</h3><p>Help them connect faith with one real action this week.</p></article>
      </div>
    </section>
  );
}

export function DataCard() {
  const { profile, reset } = useProfile();
  const router = useRouter();
  const [confirmReset, setConfirmReset] = useState(false);
  if (!profile) return null;

  const downloadData = () => {
    const blob = new Blob([exportProfile(profile)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "kids-bible-progress.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="data-card">
      <div>
        <span className="eyebrow"><LockKeyhole size={14} /> Your data</span>
        <h2>Private by design</h2>
        <p>
          Progress, Bible reading position, bookmarks, nickname, and settings (for every child) are stored in
          this browser only. There is no server account and no analytics profile. Export or
          erase the local journey below.
        </p>
      </div>
      <div className="data-actions">
        <button className="button button-soft" type="button" onClick={downloadData}>
          <Download size={17} /> Export progress
        </button>
        <button
          className={cn("button", confirmReset ? "button-danger" : "button-ghost-danger")}
          type="button"
          onClick={() => {
            if (!confirmReset) {
              setConfirmReset(true);
              return;
            }
            clearEverything();
            reset();
            router.push("/");
            router.refresh();
          }}
        >
          {confirmReset ? <><Trash2 size={17} /> Tap again to erase</> : <><RotateCcw size={17} /> Reset journey</>}
        </button>
      </div>
    </section>
  );
}
