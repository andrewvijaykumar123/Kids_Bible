"use client";

import Link from "next/link";
import { useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { Sheet } from "@/components/sheet";
import { getAgeBand } from "@/content/ages";
import { activateProfile, readRoster } from "@/lib/roster";

export function ProfileSwitcher() {
  const { profile } = useProfile();
  const [open, setOpen] = useState(false);
  if (!profile) return null;
  const name = profile.nickname || "Me";

  return (
    <>
      <button type="button" className="avatar-button" aria-label="Who is reading?" onClick={() => setOpen(true)}>
        {name.slice(0, 1).toUpperCase()}
      </button>
      {open && (
        <Sheet title="Who is reading?" onClose={() => setOpen(false)}>
          <div className="choice-list">
            <button type="button" className="choice is-active" onClick={() => setOpen(false)}>
              <strong>{name}</strong><span>{getAgeBand(profile.ageId).years}</span>
            </button>
            {readRoster().others.map((other) => (
              <button type="button" className="choice" key={other.onboardedAt} onClick={() => { activateProfile(other); setOpen(false); }}>
                <strong>{other.nickname || "Reader"}</strong><span>{getAgeBand(other.ageId).years}</span>
              </button>
            ))}
            <Link className="choice" href="/welcome?new=1"><strong>+ Add a child</strong></Link>
          </div>
        </Sheet>
      )}
    </>
  );
}
