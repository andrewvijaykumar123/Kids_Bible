"use client";

import { useEffect, useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import { PACKS, removePacks, savePack, type PackId } from "@/lib/offline";
import { makeBackup, readRoster, removeOtherProfile, restoreBackup } from "@/lib/roster";
import { LIMIT_OPTIONS, QUALITY_OPTIONS, updateSettings, useSettings, type Settings } from "@/lib/settings";

const TOGGLES: Array<[keyof Settings, string]> = [
  ["voice", "Narration voice"],
  ["ambience", "Background sound"],
  ["bedtime", "Bedtime mode (night sky, slower voice)"],
  ["together", "Watch-together prompts"],
  ["reducedMotion", "Reduce motion"],
  ["highContrast", "High contrast"],
  ["easyRead", "Easy-read spacing"],
];

export function PlaySettings() {
  const settings = useSettings();
  return (
    <section className="settings-card">
      <h2>Play and comfort</h2>
      {TOGGLES.map(([key, label]) => (
        <label className="consent-row" key={key}>
          <input type="checkbox" checked={settings[key] as boolean} onChange={(event) => updateSettings({ [key]: event.target.checked })} />
          <span>{label}</span>
        </label>
      ))}
      <label className="field-label" htmlFor="quality">3D picture quality</label>
      <select id="quality" className="text-input" value={settings.quality} onChange={(event) => updateSettings({ quality: event.target.value as Settings["quality"] })}>
        {QUALITY_OPTIONS.map((value) => <option key={value} value={value}>{value === "still" ? "No 3D (saves battery)" : value}</option>)}
      </select>
      <label className="field-label" htmlFor="limit">Daily time limit</label>
      <select id="limit" className="text-input" value={settings.dailyLimit} onChange={(event) => updateSettings({ dailyLimit: Number(event.target.value) as Settings["dailyLimit"] })}>
        {LIMIT_OPTIONS.map((value) => <option key={value} value={value}>{value ? `${value} minutes` : "No limit"}</option>)}
      </select>
    </section>
  );
}

export function OfflineAndFamily() {
  const { profile } = useProfile();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState<string>("");
  const [others, setOthers] = useState(() => (typeof window === "undefined" ? [] : readRoster().others));

  useEffect(() => {
    void navigator.storage?.estimate().then((estimate) => setUsed(`${((estimate.usage ?? 0) / 1_048_576).toFixed(1)} MB used on this device`));
  }, [busy]);

  const save = async (id: PackId) => {
    setBusy(true);
    try {
      await navigator.storage?.persist?.();
      await savePack(id, (fraction) => setStatus(`${PACKS[id].label}: ${Math.round(fraction * 100)}%`));
      setStatus(`${PACKS[id].label} saved for offline use.`);
    } catch {
      setStatus("Saving stopped. Check the connection and free space, then try again.");
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([makeBackup()], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "kids-bible-backup.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="settings-card">
      <h2>Offline</h2>
      <div className="panel-row">
        {(Object.keys(PACKS) as PackId[]).map((id) => (
          <button key={id} type="button" className="button button-soft" disabled={busy} onClick={() => save(id)}>Save {PACKS[id].label.toLowerCase()}</button>
        ))}
        <button type="button" className="button button-ghost-danger" disabled={busy} onClick={() => { void removePacks().then(() => setStatus("Offline downloads removed.")); }}>Remove downloads</button>
      </div>
      <p role="status">{status || used}</p>

      <h2>Children on this device</h2>
      <p>{profile ? `Reading now: ${profile.nickname || "Reader"} (${getAgeBand(profile.ageId).years})` : "No child set up yet."}</p>
      {others.map((other) => (
        <div className="panel-row" key={other.onboardedAt}>
          <span>{other.nickname || "Reader"} ({getAgeBand(other.ageId).years})</span>
          <button type="button" className="quiet-link" onClick={() => { removeOtherProfile(other.onboardedAt); setOthers(readRoster().others); }}>Remove</button>
        </div>
      ))}

      <h2>Backup</h2>
      <div className="panel-row">
        <button type="button" className="button button-soft" onClick={download}>Download backup</button>
        <label className="button button-soft">
          Restore backup
          <input className="sr-only" type="file" accept="application/json" onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file || file.size > 1_000_000) return setStatus("That file is not a Kids Bible backup.");
            const ok = restoreBackup(await file.text());
            setOthers(readRoster().others);
            setStatus(ok ? "Backup restored." : "That file is not a Kids Bible backup.");
          }} />
        </label>
      </div>
    </section>
  );
}
