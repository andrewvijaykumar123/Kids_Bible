"use client";

import { BarChart3 } from "lucide-react";
import { useState } from "react";
import { analyticsEndpoint, hasConsent, setConsent } from "@/lib/analytics";

/** Grownup-only opt-in for anonymous usage counts. Rendered only on builds with a collector configured. */
export function AnalyticsConsent() {
  const [on, setOn] = useState(() => (typeof window === "undefined" ? false : hasConsent()));
  if (!analyticsEndpoint()) return null;

  return (
    <section className="settings-card" aria-labelledby="analytics-title">
      <div className="panel-heading">
        <span className="panel-icon"><BarChart3 /></span>
        <div>
          <h2 id="analytics-title">Anonymous usage counts</h2>
          <p>
            Help improve the app. Only an activity name, the age band and the date are counted. Never names, devices,
            or what your child reads or types. Off by default.
          </p>
        </div>
      </div>
      <label className="consent-row">
        <input
          type="checkbox"
          checked={on}
          onChange={(event) => {
            setConsent(event.target.checked);
            setOn(event.target.checked);
          }}
        />
        <span>I am a parent or guardian and agree to anonymous usage counts.</span>
      </label>
    </section>
  );
}
