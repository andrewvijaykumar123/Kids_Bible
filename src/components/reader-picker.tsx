"use client";

import { Plus, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { ParentGate } from "@/components/parent-gate";
import { useProfile } from "@/components/profile-provider";
import { AGE_BANDS } from "@/content/ages";
import { AVATARS } from "@/content/avatars";
import type { AgeId } from "@/content/types";
import {
  addNewReader,
  canAddReader,
  deleteReader,
  loadFamily,
  switchToReader,
} from "@/lib/family";
import { makeProfile } from "@/lib/profile-storage";
import { cn } from "@/lib/utils";

const FULL = "There is no room left on this device to save another change. Nothing was lost. Ask a grownup to free some space, then try again.";

/** "Who's reading?" lets several children share one device, each with their own progress. */
export function ReaderPicker() {
  const router = useRouter();
  const { profile, ready, update } = useProfile();
  const [version, setVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [ageId, setAgeId] = useState<AgeId>("9-12");
  const [avatar, setAvatar] = useState<string>(AVATARS[1]);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<{ id: string; who: string } | null>(null);
  const nameId = useId();
  const ageFieldId = useId();

  const family = useMemo(() => (version >= 0 && ready && profile ? loadFamily() : null), [ready, profile, version]);

  if (!ready || !profile || !family) {
    return <div className="content-loading" role="status">Looking for readers…</div>;
  }

  const label = (nickname: string, years: string) => nickname || `Reader ${years}`;
  const years = (id: AgeId) => AGE_BANDS.find((band) => band.id === id)?.years ?? id;

  const choose = (id: string) => {
    if (switchToReader(id)) router.push("/home");
    else setError(FULL);
  };

  const create = () => {
    // The family's time limit follows the device, so a new reader is not a way around it.
    const next = { ...makeProfile(ageId, name, profile.tradition), avatar, limits: profile.limits, usage: profile.usage };
    if (!addNewReader(next)) {
      setError(FULL);
      return;
    }
    setError("");
    setAdding(false);
    setName("");
    setVersion((v) => v + 1);
    router.push("/home");
  };

  const remove = (id: string, who: string) => {
    if (window.confirm(`Remove ${who} and all of their progress from this device?`)) {
      deleteReader(id);
      setVersion((v) => v + 1);
    }
    setRemoving(null);
  };

  if (removing) {
    return (
      <ParentGate>
        <div className="who-page">
          <h1>Remove {removing.who}?</h1>
          <p className="who-lead">Their stories, streak, verses, notes and quiz progress will be erased from this device.</p>
          <div className="who-actions">
            <button type="button" className="button button-primary" onClick={() => remove(removing.id, removing.who)}>Remove {removing.who}</button>
            <button type="button" className="button button-soft" onClick={() => setRemoving(null)}>Keep</button>
          </div>
        </div>
      </ParentGate>
    );
  }

  return (
    <div className="who-page">
      <span className="eyebrow"><Users size={14} /> This device</span>
      <h1>Who&apos;s reading?</h1>
      <p className="who-lead">Each reader keeps their own stories, streak, verses and quiz progress.</p>

      <ul className="who-list">
        <li className="who-card is-current">
          <span className="who-avatar" aria-hidden="true">{profile.avatar}</span>
          <strong>{label(profile.nickname, years(profile.ageId))}</strong>
          <small>{years(profile.ageId)} · reading now</small>
        </li>
        {family.others.map((reader) => {
          const who = label(reader.profile.nickname, years(reader.profile.ageId));
          return (
            <li key={reader.id} className="who-card">
              <button type="button" className="who-pick" onClick={() => choose(reader.id)}>
                <span className="who-avatar" aria-hidden="true">{reader.profile.avatar}</span>
                <strong>{who}</strong>
                <small>{years(reader.profile.ageId)}</small>
                <span className="sr-only">Switch to {who}</span>
              </button>
              <button type="button" className="icon-button who-remove" aria-label={`Remove ${who}`} onClick={() => setRemoving({ id: reader.id, who })}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      {error && <p role="alert">{error}</p>}

      <fieldset className="who-avatars">
        <legend>Your picture</legend>
        {AVATARS.map((item) => (
          <button
            key={item}
            type="button"
            className={cn("who-avatar-option", profile.avatar === item && "is-active")}
            aria-pressed={profile.avatar === item}
            aria-label={`Picture ${item}`}
            onClick={() => update({ avatar: item })}
          >
            <span aria-hidden="true">{item}</span>
          </button>
        ))}
      </fieldset>

      {adding ? (
        <form
          className="who-form"
          onSubmit={(event) => {
            event.preventDefault();
            create();
          }}
        >
          <label htmlFor={nameId}>Nickname (optional)</label>
          <input id={nameId} className="text-input" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          <label htmlFor={ageFieldId}>Age path</label>
          <select id={ageFieldId} className="text-input" value={ageId} onChange={(e) => setAgeId(e.target.value as AgeId)}>
            {AGE_BANDS.map((band) => (
              <option key={band.id} value={band.id}>{band.years}, {band.name}</option>
            ))}
          </select>
          <div className="who-avatars" role="group" aria-label="Choose a picture">
            {AVATARS.map((item) => (
              <button key={item} type="button" className={cn("who-avatar-option", avatar === item && "is-active")} aria-pressed={avatar === item} aria-label={`Picture ${item}`} onClick={() => setAvatar(item)}>
                <span aria-hidden="true">{item}</span>
              </button>
            ))}
          </div>
          <div className="who-actions">
            <button type="submit" className="button button-primary">Add reader</button>
            <button type="button" className="button button-soft" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className="button button-soft" disabled={!canAddReader(family)} onClick={() => setAdding(true)}>
          <Plus size={17} aria-hidden="true" /> Add a reader
        </button>
      )}
    </div>
  );
}
