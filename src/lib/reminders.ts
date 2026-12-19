import type { ReminderSettings } from "@/content/types";

/** True when a reminder is due this exact minute and has not fired today. */
export function reminderDue(settings: ReminderSettings, now: Date, lastFired: string | null): boolean {
  if (!settings.enabled || !settings.days.includes(now.getDay())) return false;
  const [h, m] = settings.time.split(":").map(Number);
  const at = now.getHours() * 60 + now.getMinutes();
  const due = h * 60 + m;
  const stamp = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  // A short grace window covers timers throttled in background tabs.
  return at >= due && at < due + 30 && lastFired !== stamp;
}

export function reminderStamp(now: Date): string {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}
