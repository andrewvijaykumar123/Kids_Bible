"use client";

import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";
import { usePwaInstall } from "@/components/pwa-install";

const DISMISS_KEY = "kids-bible:install-dismissed";

function dismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === "true";
  } catch {
    return true;
  }
}

export function InstallPrompt() {
  const { canInstall, installed, promptInstall } = usePwaInstall();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (installed || !canInstall || dismissed()) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (!dismissed()) setVisible(true);
    }, 12000);

    return () => window.clearTimeout(timer);
  }, [canInstall, installed]);

  if (!visible || installed || !canInstall) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "true");
    } catch {
      // Storage is blocked; it is hidden for this visit.
    }
  };

  return (
    <aside className="install-prompt" aria-label="Install Kids Bible">
      <div className="install-prompt-icon">
        <Download size={19} aria-hidden="true" />
      </div>
      <div>
        <strong>Keep the calm close</strong>
        <span>Install Kids Bible for offline stories and one-tap access.</span>
      </div>
      <button
        className="text-button text-button-light"
        type="button"
        onClick={() => {
          setVisible(false);
          void promptInstall();
        }}
      >
        Install
      </button>
      <button className="icon-button" type="button" onClick={dismiss} aria-label="Dismiss install offer">
        <X size={17} aria-hidden="true" />
      </button>
    </aside>
  );
}
