"use client";

import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "kids-bible:install-dismissed";

export function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone || window.localStorage.getItem(DISMISS_KEY) === "true") return;

    const onPrompt = (event: Event) => {
      if (window.localStorage.getItem(DISMISS_KEY) === "true") return;
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
      window.setTimeout(() => {
        if (window.localStorage.getItem(DISMISS_KEY) !== "true") setVisible(true);
      }, 12000);
    };
    const onInstalled = () => {
      setInstalled(true);
      setVisible(false);
      setInstallEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!visible || installed || !installEvent) return null;

  const dismiss = () => {
    setVisible(false);
    setInstallEvent(null);
    window.localStorage.setItem(DISMISS_KEY, "true");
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
        onClick={async () => {
          await installEvent.prompt();
          const choice = await installEvent.userChoice;
          if (choice.outcome === "accepted") setInstalled(true);
          setVisible(false);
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
