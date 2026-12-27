"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function ServiceWorkerRegistration() {
  const pathname = usePathname();
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        if (registration.waiting) setWaiting(registration.waiting);
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) setWaiting(worker);
          });
        });
      } catch {
        // Offline support is an enhancement; the online app remains usable.
      }
    };

    void register();
  }, []);

  // An update never takes over in the middle of a story.
  useEffect(() => {
    if (waiting && !pathname.startsWith("/stories/")) waiting.postMessage({ type: "SKIP_WAITING" });
  }, [waiting, pathname]);

  return null;
}
