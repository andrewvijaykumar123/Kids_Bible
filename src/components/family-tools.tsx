"use client";

import { Bell, Clock3, PlayCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { dayKey } from "@/lib/gamify";
import { LIMIT_CHOICES } from "@/lib/profile-extras";
import { cn } from "@/lib/utils";

const DAYS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Reminders, daily time limits and the tour. Everything is per reader and stays on this device. */
export function FamilyTools() {
  const { profile, mutate } = useProfile();
  const router = useRouter();
  const [permission, setPermission] = useState<string>(() =>
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );
  if (!profile) return null;
  const { reminders, limits } = profile;
  const used = profile.usage[dayKey(new Date())] ?? 0;

  const setReminders = (patch: Partial<typeof reminders>) =>
    mutate((current) => ({ ...current, reminders: { ...current.reminders, ...patch } }));
  const setLimits = (patch: Partial<typeof limits>) =>
    mutate((current) => ({ ...current, limits: { ...current.limits, ...patch } }));

  const toggleReminders = async () => {
    if (reminders.enabled) return setReminders({ enabled: false });
    if (typeof Notification === "undefined") return;
    const result = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    setPermission(result);
    if (result === "granted") setReminders({ enabled: true });
  };

  return (
    <section className="settings-card family-tools">
      <div className="panel-heading">
        <span className="panel-icon"><Clock3 /></span>
        <div><h2>Time and reminders</h2><p>For {profile.nickname || "this reader"}. Saved on this device only.</p></div>
      </div>

      <span className="field-label">Daily time</span>
      <div className="parent-age-options" role="group" aria-label="Daily time limit">
        {LIMIT_CHOICES.map((minutes) => (
          <button
            key={minutes}
            type="button"
            className={cn("parent-age-button", limits.minutes === minutes && "is-active")}
            aria-pressed={limits.minutes === minutes}
            onClick={() => setLimits({ minutes })}
          >
            {minutes === 0 ? "No limit" : `${minutes} min`}
          </button>
        ))}
      </div>
      {limits.minutes > 0 && <p className="family-note">Used today: {used} of {limits.minutes} minutes. Talk and Grownups are never locked.</p>}

      <span className="field-label">Quiet hours</span>
      <div className="family-times">
        <label>
          <span>From</span>
          <input
            type="time"
            className="text-input"
            value={limits.quietFrom}
            onChange={(event) => setLimits({ quietFrom: event.target.value, quietTo: limits.quietTo || "07:00" })}
          />
        </label>
        <label>
          <span>Until</span>
          <input
            type="time"
            className="text-input"
            value={limits.quietTo}
            onChange={(event) => setLimits({ quietTo: event.target.value, quietFrom: limits.quietFrom || "20:00" })}
          />
        </label>
        {limits.quietFrom && (
          <button type="button" className="button button-ghost" onClick={() => setLimits({ quietFrom: "", quietTo: "" })}>
            Clear
          </button>
        )}
      </div>

      <span className="field-label">Daily reminder</span>
      <button
        type="button"
        role="switch"
        aria-checked={reminders.enabled}
        className="button button-soft"
        disabled={permission === "unsupported" || permission === "denied"}
        onClick={toggleReminders}
      >
        <Bell size={16} aria-hidden="true" /> {reminders.enabled ? "Reminder on" : "Turn on reminder"}
      </button>
      {permission === "unsupported" && <p className="family-note">This browser does not support notifications.</p>}
      {permission === "denied" && <p className="family-note">Notifications are blocked in your browser settings.</p>}
      {reminders.enabled && (
        <>
          <div className="family-times">
            <label>
              <span>Time</span>
              <input type="time" className="text-input" value={reminders.time} onChange={(event) => event.target.value && setReminders({ time: event.target.value })} />
            </label>
          </div>
          <div className="parent-age-options" role="group" aria-label="Reminder days">
            {DAYS.map((label, day) => (
              <button
                key={DAY_NAMES[day]}
                type="button"
                className={cn("parent-age-button", reminders.days.includes(day) && "is-active")}
                aria-pressed={reminders.days.includes(day)}
                aria-label={DAY_NAMES[day]}
                onClick={() => {
                  const days = reminders.days.includes(day) ? reminders.days.filter((d) => d !== day) : [...reminders.days, day];
                  if (days.length) setReminders({ days: days.sort() });
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      <p className="family-note">Reminders appear while Kids Bible is open or installed on this device. There is no server that sends messages.</p>

      <span className="field-label">Welcome tour</span>
      <button
        type="button"
        className="button button-soft"
        onClick={() => {
          mutate((current) => ({ ...current, tourDone: false }));
          router.push("/home");
        }}
      >
        <PlayCircle size={16} aria-hidden="true" /> Replay the tour
      </button>
    </section>
  );
}
