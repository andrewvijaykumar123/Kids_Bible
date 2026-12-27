"use client";

import { useEffect, useState } from "react";

type AiFeature = "helpers" | "companion";

interface AiStatus {
  enabled?: boolean;
  helpers?: boolean;
  companion?: boolean;
}

let statusRequest: Promise<AiStatus | null> | null = null;

function loadStatus(): Promise<AiStatus | null> {
  if (!statusRequest) {
    statusRequest = fetch("/api/ai/status", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<AiStatus>) : null))
      .catch(() => null)
      .then((status) => {
        // Do not remember a failed check, so help can appear once the connection returns.
        if (!status) statusRequest = null;
        return status;
      });
  }
  return statusRequest;
}

/**
 * Keeps AI controls in sync with the server. Build-time public flags can be
 * missing on a deployment even when the server is configured; in that case the
 * controls previously never appeared (desktop or mobile). This checks the
 * runtime status once per session and reveals the matching surface.
 */
export function useAiEnabled(feature: AiFeature, initial: boolean): boolean {
  const [enabled, setEnabled] = useState(initial);

  useEffect(() => {
    if (initial) return;
    let active = true;
    void loadStatus().then((status) => {
      if (!active || status?.enabled !== true) return;
      setEnabled(feature === "companion" ? status.companion === true : status.helpers === true);
    });
    return () => {
      active = false;
    };
  }, [feature, initial]);

  return enabled;
}
