"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSettings } from "@/lib/settings";
import { dayKey } from "@/lib/utils";

const KEY = "kids-bible:time:v1";

function usedToday(): number {
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as { day?: string; minutes?: number } | null;
    return value?.day === dayKey() ? (value.minutes ?? 0) : 0;
  } catch {
    return 0;
  }
}

/** Counts visible minutes and offers a gentle rest once the family limit is reached. */
export function DailyLimit() {
  const { dailyLimit } = useSettings();
  const [minutes, setMinutes] = useState(0);
  useEffect(() => {
    const first = window.setTimeout(() => setMinutes(usedToday()), 0);
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const total = usedToday() + 1;
      window.localStorage.setItem(KEY, JSON.stringify({ day: dayKey(), minutes: total }));
      setMinutes(total);
    }, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);

  if (!dailyLimit || minutes < dailyLimit) return null;
  return (
    <div className="rest-screen" role="alertdialog" aria-label="Time to rest" data-focus-scope>
      <div className="panel">
        <h2>Time to rest</h2>
        <p>That was a good visit. The stories will be here tomorrow.</p>
        <Link className="button button-soft" href="/parent">Grown-ups</Link>
      </div>
    </div>
  );
}
