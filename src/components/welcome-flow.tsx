"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Brand } from "@/components/brand";
import { useProfile } from "@/components/profile-provider";
import { AGE_BANDS, DEFAULT_AGE, isAgeId } from "@/content/ages";
import type { AgeId } from "@/content/types";
import { makeProfile } from "@/lib/profile-storage";
import { activateProfile } from "@/lib/roster";
import { cn } from "@/lib/utils";

export function WelcomeFlow({ initialAge, addChild = false }: { initialAge?: string; addChild?: boolean }) {
  const router = useRouter();
  const { profile, begin, setAge, setNickname } = useProfile();
  const [chosen, setChosen] = useState<AgeId | null>(isAgeId(initialAge) ? initialAge : null);
  const [name, setName] = useState<string | null>(null);
  const [grownUpKnows, setGrownUpKnows] = useState(false);
  const editing = profile && !addChild;
  const ageId = chosen ?? (editing ? profile.ageId : DEFAULT_AGE);
  const nickname = name ?? (editing ? profile.nickname : "");

  const finish = () => {
    if (!grownUpKnows) return;
    // Changing age must not wipe an existing child's progress.
    if (editing) {
      setAge(ageId);
      setNickname(nickname);
    } else if (profile) activateProfile(makeProfile(ageId, nickname));
    else begin(ageId, nickname);
    router.push("/home");
  };

  return (
    <main className="screen screen-centre screen-full" id="main-content">
      <header className="landing-top"><Brand /></header>
      <div className="panel welcome-card">
        <h1>{addChild ? "Add a child" : "How old are you?"}</h1>
        <div className="age-row" role="radiogroup" aria-label="Age">
          {AGE_BANDS.map((age) => (
            <button key={age.id} type="button" role="radio" aria-checked={age.id === ageId} className={cn("age-tile", age.id === ageId && "is-active")} onClick={() => setChosen(age.id)}>
              <strong>{age.years}</strong><span>{age.name}</span>
            </button>
          ))}
        </div>
        <input className="text-input" value={nickname} onChange={(event) => setName(event.target.value)} maxLength={24} placeholder="Nickname (optional)" aria-label="Nickname, optional" autoComplete="off" />
        <label className="consent-row">
          <input type="checkbox" checked={grownUpKnows} onChange={(event) => setGrownUpKnows(event.target.checked)} />
          <span>A parent or guardian knows I am using Kids Bible.</span>
        </label>
        <button type="button" className="button button-primary button-big" onClick={finish} disabled={!grownUpKnows}>
          Begin <ArrowRight size={20} />
        </button>
        <Link className="quiet-link" href={profile ? "/home" : "/"}>Not now</Link>
      </div>
    </main>
  );
}
