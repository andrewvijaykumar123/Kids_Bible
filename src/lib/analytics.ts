import type { AgeId } from "@/content/types";

export const ANALYTICS_KEY = "kids-bible:analytics-consent";

/** Only these events can ever be sent. No free text, identifiers or content are allowed. */
export const ANALYTICS_EVENTS = ["story_completed", "quiz_completed", "verse_practised", "bedtime_completed"] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

export interface AnalyticsPayload {
  v: 1;
  event: AnalyticsEvent;
  ageBand: AgeId;
  /** UTC calendar day only. No time, device, IP or user identifier. */
  day: string;
}

export function analyticsEndpoint(): string | null {
  const url = process.env.NEXT_PUBLIC_ANALYTICS_URL;
  return url && /^https:\/\//u.test(url) ? url : null;
}

export function isAllowedEvent(value: unknown): value is AnalyticsEvent {
  return typeof value === "string" && (ANALYTICS_EVENTS as readonly string[]).includes(value);
}

export function buildPayload(event: AnalyticsEvent, ageBand: AgeId, now: Date): AnalyticsPayload {
  return { v: 1, event, ageBand, day: now.toISOString().slice(0, 10) };
}

export function hasConsent(): boolean {
  try {
    return window.localStorage.getItem(ANALYTICS_KEY) === "granted";
  } catch {
    return false;
  }
}

export function setConsent(granted: boolean): void {
  try {
    if (granted) window.localStorage.setItem(ANALYTICS_KEY, "granted");
    else window.localStorage.removeItem(ANALYTICS_KEY);
  } catch {
    // Without storage, consent cannot persist, so nothing will be sent.
  }
}

/** Sends one anonymous, aggregate event. Does nothing unless a grownup opted in and an endpoint is configured. */
export function track(event: AnalyticsEvent, ageBand: AgeId): boolean {
  if (typeof window === "undefined" || !hasConsent()) return false;
  if (navigator.doNotTrack === "1") return false;
  const endpoint = analyticsEndpoint();
  if (!endpoint) return false;
  const body = JSON.stringify(buildPayload(event, ageBand, new Date()));
  try {
    return navigator.sendBeacon(endpoint, new Blob([body], { type: "application/json" }));
  } catch {
    return false;
  }
}
