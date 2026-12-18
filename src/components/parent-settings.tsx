"use client";

import { Check, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { AGE_BANDS } from "@/content/ages";
import { setSoundOn, useSoundOn } from "@/lib/sfx";
import { TRADITIONS, TRADITION_IDS } from "@/content/bible/translations";
import { cn } from "@/lib/utils";
import { LOCALES } from "@/lib/i18n";
import { legacyChoice, writeStoredTheme } from "@/lib/theme";
import { useStoredTheme } from "@/lib/use-theme";

export function ExperienceSettings() {
  const { profile, setAge, setTradition, setNickname, setTypeScale, setMotion, setTheme, update } = useProfile();
  const stored = useStoredTheme();
  const soundOn = useSoundOn();
  const [nickname, setNicknameValue] = useState(profile?.nickname ?? "");
  const [savedMessage, setSavedMessage] = useState(false);

  if (!profile) return null;

  return (
    <section className="settings-card">
      <div className="panel-heading">
        <span className="panel-icon"><Sparkles /></span>
        <div><h2>Experience settings</h2><p>Changes take effect immediately.</p></div>
      </div>

      <label className="field-label" htmlFor="parent-nickname">Nickname</label>
      <div className="inline-field">
        <input
          id="parent-nickname"
          className="text-input"
          value={nickname}
          maxLength={24}
          onChange={(event) => setNicknameValue(event.target.value)}
          placeholder="Optional"
        />
        <button
          className="button button-soft"
          type="button"
          onClick={() => {
            setNickname(nickname);
            setSavedMessage(true);
            window.setTimeout(() => setSavedMessage(false), 1600);
          }}
        >
          {savedMessage ? <Check size={16} /> : "Save"}
        </button>
      </div>

      <span className="field-label">Family tradition</span>
      <div className="parent-age-options">
        {TRADITION_IDS.map((id) => (
          <button
            key={id}
            type="button"
            className={cn("parent-age-button", profile.tradition === id && "is-active")}
            aria-pressed={profile.tradition === id}
            onClick={() => setTradition(id)}
          >
            <strong>{TRADITIONS[id].label}</strong>
          </button>
        ))}
      </div>

      <span className="field-label">Age path</span>
      <div className="parent-age-options">
        {AGE_BANDS.map((age) => (
          <button
            key={age.id}
            type="button"
            className={cn("parent-age-button", profile.ageId === age.id && "is-active")}
            aria-pressed={profile.ageId === age.id}
            onClick={() => setAge(age.id)}
          >
            <strong>{age.years}</strong><span>{age.stage}</span>
          </button>
        ))}
      </div>

      <span className="field-label">Text size</span>
      <div className="segmented-control">
        <button
          type="button"
          className={cn(profile.typeScale === "comfortable" && "is-active")}
          aria-pressed={profile.typeScale === "comfortable"}
          onClick={() => setTypeScale("comfortable")}
        >
          Comfortable
        </button>
        <button
          type="button"
          className={cn(profile.typeScale === "large" && "is-active")}
          aria-pressed={profile.typeScale === "large"}
          onClick={() => setTypeScale("large")}
        >
          Larger text
        </button>
      </div>

      <span className="field-label">Motion</span>
      <div className="segmented-control motion-control" aria-label="Motion preference">
        {([
          ["system", "Follow device"],
          ["reduced", "Calmer"],
          ["full", "Full"],
          ["off", "Off"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={cn(profile.motion === value && "is-active")}
            aria-pressed={profile.motion === value}
            onClick={() => setMotion(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="setting-help">
        Calmer reduces movement and follows the device&apos;s accessibility preference.
      </p>
      <span className="field-label">Look</span>
      <div className="segmented-control theme-control" aria-label="Colour theme">
        {([
          ["system", "Follow device"],
          ["light", "Light"],
          ["dark", "Dark"],
          ["bedtime", "Bedtime"],
        ] as const).map(([value, label]) => {
          const active = value === "bedtime" ? profile.theme === "bedtime" : profile.theme !== "bedtime" && (stored ?? legacyChoice(profile.theme) ?? "system") === value;
          return (
            <button
              key={value}
              type="button"
              className={cn(active && "is-active")}
              aria-pressed={active}
              onClick={() => {
                if (value === "bedtime") {
                  setTheme("bedtime");
                } else {
                  writeStoredTheme(value);
                  if (profile.theme !== "system") setTheme("system");
                }
              }}
            >
              {label}
            </button>
          );
        })}
      </div>      <p className="setting-help">
        Bedtime uses warm, dim colours and slower, calmer reading for winding down.
      </p>
      <span className="field-label">Easy reading</span>
      <div className="segmented-control" aria-label="Easy reading">
        {([["standard", "Standard"], ["easy", "Extra spacing"]] as const).map(([value, label]) => (
          <button key={value} type="button" className={cn(profile.reading === value && "is-active")} aria-pressed={profile.reading === value} onClick={() => update({ reading: value })}>
            {label}
          </button>
        ))}
      </div>
      <span className="field-label">Contrast</span>
      <div className="segmented-control" aria-label="Contrast">
        {([["standard", "Standard"], ["high", "High contrast"]] as const).map(([value, label]) => (
          <button key={value} type="button" className={cn(profile.contrast === value && "is-active")} aria-pressed={profile.contrast === value} onClick={() => update({ contrast: value })}>
            {label}
          </button>
        ))}
      </div>
      <span className="field-label">Language</span>
      <div className="segmented-control" aria-label="Language">
        {LOCALES.map(({ id, label }) => (
          <button key={id} type="button" lang={id} className={cn(profile.locale === id && "is-active")} aria-pressed={profile.locale === id} onClick={() => update({ locale: id })}>
            {label}
          </button>
        ))}
      </div>
      <p className="setting-help">
        Menus and buttons change language. Stories, Bible text and guidance are still in English.
      </p>
      <span className="field-label">Sounds and vibration</span>
      <div className="segmented-control" aria-label="Sounds and vibration">
        {([[true, "On"], [false, "Off"]] as const).map(([value, label]) => (
          <button
            key={label}
            type="button"
            className={cn(soundOn === value && "is-active")}
            aria-pressed={soundOn === value}
            onClick={() => setSoundOn(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}

export function SafetyExplainer() {
  return (
    <section className="safety-explainer">
      <div className="panel-heading">
        <span className="panel-icon sage"><ShieldCheck /></span>
        <div><h2>How the companion works</h2><p>Structured guidance, clear boundaries.</p></div>
      </div>
      <ul>
        <li><Check /><span><strong>One guided question, not open ended chat.</strong> Children choose curated topics and can ask a single follow up; ages 3 to 8 use a grownup led question box.</span></li>
        <li><Check /><span><strong>Scripture is cited.</strong> Exact Bible text is separated from reflection and practical ideas.</span></li>
        <li><Check /><span><strong>AI is bounded.</strong> Study help receives only an age band and selected public content, not a child’s nickname or profile. Follow up is limited to one question for every age band, with a grownup led mode for ages 3 to 8, and crisis language bypasses AI entirely.</span></li>
        <li><Check /><span><strong>Safety escalates to people.</strong> Harm, abuse, and crisis content directs the child to a trusted adult and local emergency support.</span></li>
        <li><Check /><span><strong>No divine impersonation.</strong> The app never claims to be Jesus or to speak with new divine authority.</span></li>
      </ul>
      <p className="safety-limits">
        If a child needs help now (India): emergency 112, Childline 1098, Tele-MANAS 14416.
        <br />
        Kids Bible supports families; it does not replace a church community, professional care,
        or emergency services.
      </p>
    </section>
  );
}
