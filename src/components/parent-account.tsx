"use client";

import { Cloud } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { accountApi } from "@/lib/account-api";
import { mergeRestored, parseProfile, profileForSync, readProfile, writeProfile } from "@/lib/profile-storage";

const SYNCED_KEY = "kb:synced";

/** Marks which reader, account and version were last saved together; anything else must be confirmed. */
const syncMark = (email: string, reader: string, version: number) => JSON.stringify([email, reader, version]);

function lastSynced(): string | null {
  try {
    return window.localStorage.getItem(SYNCED_KEY);
  } catch {
    return null;
  }
}

function rememberSync(mark: string): void {
  try {
    window.localStorage.setItem(SYNCED_KEY, mark);
  } catch {
    // Without storage the grownup is simply asked again next time.
  }
}

const nameOf = (nickname: string | undefined) => nickname || "a reader with no nickname";

type Status = "loading" | "signed-out" | "signed-in";

export function ParentAccount() {
  const { profile } = useProfile();
  const [status, setStatus] = useState<Status>("loading");
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [signedInAs, setSignedInAs] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const result = await accountApi.session();
    if (result.ok && result.data.authenticated) {
      setSignedInAs(result.data.guardian?.email ?? "");
      setStatus("signed-in");
    } else {
      setStatus("signed-out");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial session check on mount
    void refresh();
  }, [refresh]);

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    setMessage("");
    try {
      setMessage(await action());
    } finally {
      setBusy(false);
    }
  };

  const sendLink = () =>
    run(async () => {
      const result = await accountApi.requestLink(email.trim());
      return result.ok ? result.data.message : result.error;
    });

  const save = () =>
    run(async () => {
      if (!profile) return "Create a profile first.";
      const current = await accountApi.pull();
      if (!current.ok) return current.error;
      const stored = parseProfile(current.data.data);
      if (stored && lastSynced() !== syncMark(signedInAs, profile.onboardedAt, current.data.version) && !window.confirm(`Your account already holds progress for ${nameOf(stored.nickname)}, saved from another device or reader. Replace it with ${nameOf(profile.nickname)}?`)) return "";
      const saved = await accountApi.push(current.data.version, profileForSync(profile));
      if (saved.ok) rememberSync(syncMark(signedInAs, profile.onboardedAt, saved.data.version));
      return saved.ok ? "Saved to your account." : saved.error;
    });

  const restore = () =>
    run(async () => {
      const current = await accountApi.pull();
      if (!current.ok) return current.error;
      const restored = parseProfile(current.data.data);
      if (!restored) return "Nothing has been saved to this account yet.";
      const local = readProfile();
      if (local && !window.confirm(`Replace the progress of ${nameOf(local.nickname)} on this device with the saved progress of ${nameOf(restored.nickname)}?`)) return "";
      writeProfile(mergeRestored(restored, local));
      rememberSync(syncMark(signedInAs, restored.onboardedAt, current.data.version));
      return "Restored from your account.";
    });

  const download = () =>
    run(async () => {
      const result = await accountApi.exportData();
      if (!result.ok) return result.error;
      const url = URL.createObjectURL(new Blob([JSON.stringify(result.data, null, 2)], { type: "application/json" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "kids-bible-account.json";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      return "Your account data was downloaded.";
    });

  const signOut = () =>
    run(async () => {
      const result = await accountApi.logout();
      if (!result.ok) return result.error;
      setStatus("signed-out");
      return "Signed out.";
    });

  const deleteAll = () =>
    run(async () => {
      if (!window.confirm("Delete your account and everything saved in it? Progress on this device is kept.")) {
        return "";
      }
      const result = await accountApi.deleteAccount();
      if (result.ok) setStatus("signed-out");
      return result.ok ? "Your account and saved data were deleted." : result.error;
    });

  if (status === "loading") return null;

  return (
    <section className="settings-card" aria-labelledby="account-title">
      <div className="panel-heading">
        <span className="panel-icon"><Cloud /></span>
        <div>
          <h2 id="account-title">Grownup account</h2>
          <p>Optional. Keep progress safe across devices. Everything works without it.</p>
        </div>
      </div>

      {status === "signed-out" ? (
        <>
          <label className="field-label" htmlFor="account-email">Grownup email</label>
          <input
            id="account-email"
            className="text-input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
          />
          <label className="consent-row">
            <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
            <span>I am a parent or guardian and agree that only an age path, nickname and progress are saved. Journal notes never leave this device.</span>
          </label>
          <button className="button button-soft" type="button" onClick={sendLink} disabled={busy || !agreed || !email.includes("@")}>
            Email me a sign in link
          </button>
        </>
      ) : (
        <>
          <p>Signed in as <strong>{signedInAs}</strong>.</p>
          <div className="account-actions">
            <button className="button button-soft" type="button" onClick={save} disabled={busy}>Save to account</button>
            <button className="button button-soft" type="button" onClick={restore} disabled={busy}>Restore from account</button>
            <button className="button button-soft" type="button" onClick={download} disabled={busy}>Download account data</button>
            <button className="button button-soft" type="button" onClick={signOut} disabled={busy}>Sign out</button>
            <button className="button button-soft" type="button" onClick={deleteAll} disabled={busy}>Delete account</button>
          </div>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
