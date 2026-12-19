import { describe, expect, it } from "vitest";
import { LIBRARY_CATALOG } from "@/content/stories/catalog";
import { makeProfile, parseProfile } from "@/lib/profile-storage";
import { addEntry, newEntry, toggleAnswered } from "@/lib/journal";
import { addUsage, inQuietHours, restReason } from "@/lib/limits";
import { PLANS, currentPlanStep, markDay, nextDay, percentDone, startPlan } from "@/lib/plans";
import { reminderDue } from "@/lib/reminders";
import { applyActivity } from "@/lib/gamify";

describe("reading plans", () => {
  const slugs = new Set(LIBRARY_CATALOG.map((story) => story.slug));
  it("only reference stories that exist", () => {
    for (const plan of PLANS) for (const slug of plan.slugs) expect(slugs.has(slug), `${plan.id}: ${slug}`).toBe(true);
  });
  it("tracks progress and picks the next day", () => {
    const plan = PLANS[0];
    let plans = startPlan({}, plan.id, "2026-01-01");
    expect(nextDay(plan, plans[plan.id])).toBe(1);
    plans = markDay(plans, plan.id, 1, "2026-01-01");
    plans = markDay(plans, plan.id, 2, "2026-01-01");
    expect(nextDay(plan, plans[plan.id])).toBe(3);
    expect(percentDone(plan, plans[plan.id])).toBe(Math.round((2 / plan.slugs.length) * 100));
    expect(currentPlanStep(plans)?.day).toBe(3);
    expect(markDay(plans, plan.id, 999)).toBe(plans);
  });
});

describe("profile upgrade", () => {
  it("fills new fields on an older profile", () => {
    const old = { ...makeProfile("6-8", "Ada", "protestant") } as Record<string, unknown>;
    for (const key of ["activity", "journal", "plans", "tourDone", "reminders", "limits", "usage"]) delete old[key];
    const upgraded = parseProfile(old);
    expect(upgraded?.journal).toEqual([]);
    expect(upgraded?.reminders.enabled).toBe(false);
    expect(upgraded?.limits.minutes).toBe(0);
    expect(upgraded?.tourDone).toBe(false);
  });
  it("rejects malformed extras", () => {
    const base = makeProfile("6-8", "Ada", "protestant") as unknown as Record<string, unknown>;
    const parsed = parseProfile({
      ...base,
      journal: [{ id: "x", kind: "bad", text: "hi" }, "nope"],
      plans: { "life-of-jesus": { startedOn: "nonsense", done: [1] } },
      limits: { minutes: 7, quietFrom: "25:00", quietTo: "06:00" },
      reminders: { enabled: true, time: "99:99", days: [9] },
      usage: { "2026-01-01": -4 },
    });
    expect(parsed?.journal).toEqual([]);
    expect(parsed?.plans).toEqual({});
    expect(parsed?.limits).toEqual({ minutes: 0, quietFrom: "", quietTo: "" });
    expect(parsed?.reminders.time).toBe("18:30");
    expect(parsed?.usage).toEqual({});
  });
  it("records activity days once", () => {
    const profile = makeProfile("6-8", "Ada", "protestant");
    const once = applyActivity(profile, "2026-02-01");
    expect(once.activity).toEqual(["2026-02-01"]);
    expect(applyActivity(once, "2026-02-01").activity).toEqual(["2026-02-01"]);
  });
});

describe("journal", () => {
  it("adds, trims and toggles", () => {
    expect(newEntry("prayer", "   ")).toBeNull();
    const entry = newEntry("thanks", "  For friends  ")!;
    expect(entry.text).toBe("For friends");
    const list = addEntry([], entry);
    expect(toggleAnswered(list, entry.id)[0].answered).toBe(true);
  });
});

describe("limits and reminders", () => {
  const at = (h: number, m = 0) => new Date(2026, 0, 5, h, m);
  it("handles quiet hours across midnight", () => {
    const limits = { minutes: 0, quietFrom: "20:00", quietTo: "07:00" };
    expect(inQuietHours(limits, at(21))).toBe(true);
    expect(inQuietHours(limits, at(6, 59))).toBe(true);
    expect(inQuietHours(limits, at(7))).toBe(false);
    expect(inQuietHours({ ...limits, quietFrom: "" }, at(21))).toBe(false);
  });
  it("rests after the daily limit", () => {
    const limits = { minutes: 30, quietFrom: "", quietTo: "" };
    expect(restReason(limits, 29, at(12))).toBeNull();
    expect(restReason(limits, 30, at(12))).toBe("limit");
  });
  it("prunes old usage", () => {
    let usage: Record<string, number> = {};
    for (let d = 1; d <= 35; d += 1) usage = addUsage(usage, `2026-01-${String(d).padStart(2, "0")}`, 1);
    expect(Object.keys(usage).length).toBe(30);
  });
  it("fires a reminder once per day inside the window", () => {
    const settings = { enabled: true, time: "18:30", days: [1] };
    expect(reminderDue(settings, at(18, 31), null)).toBe(true);
    expect(reminderDue(settings, at(18, 31), "2026-1-5")).toBe(false);
    expect(reminderDue(settings, at(18, 29), null)).toBe(false);
    expect(reminderDue({ ...settings, days: [2] }, at(18, 31), null)).toBe(false);
  });
});
