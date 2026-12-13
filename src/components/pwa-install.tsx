"use client";

import { Download, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type InstallPlatform = "ios" | "android" | "desktop";

interface PwaInstallContextValue {
  installed: boolean;
  canInstall: boolean;
  promptInstall: () => Promise<void>;
}

const PwaInstallContext = createContext<PwaInstallContextValue | null>(null);

const GUIDES: Record<
  InstallPlatform,
  { eyebrow: string; title: string; intro: string; steps: string[] }
> = {
  ios: {
    eyebrow: "iPhone & iPad",
    title: "Add Kids Bible to your Home Screen",
    intro: "Safari keeps Kids Bible one tap away, ready even when the signal is weak.",
    steps: [
      "Open this page in Safari.",
      "Tap the Share button in the browser toolbar.",
      "Choose Add to Home Screen.",
      "Tap Add, then open Kids Bible from your Home Screen.",
    ],
  },
  android: {
    eyebrow: "Android",
    title: "Install Kids Bible",
    intro: "Chrome can add the full app to your Home Screen without an app store.",
    steps: [
      "Open the browser menu with the three-dot button.",
      "Choose Install app or Add to Home screen.",
      "Confirm Install.",
      "Open Kids Bible from your Home Screen.",
    ],
  },
  desktop: {
    eyebrow: "Desktop",
    title: "Install Kids Bible",
    intro: "Use your browser's install control for a focused, app-like window.",
    steps: [
      "Look for the install icon in the address bar.",
      "Or open the browser menu and choose Install Kids Bible.",
      "Confirm Install.",
    ],
  },
};

function detectPlatform(): InstallPlatform {
  const userAgent = window.navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/u.test(userAgent) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  if (isIos) return "ios";
  if (/Android/u.test(userAgent)) return "android";
  return "desktop";
}

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [guidePlatform, setGuidePlatform] = useState<InstallPlatform>("desktop");
  const [guideOpen, setGuideOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) {
      const timer = window.setTimeout(() => setInstalled(true), 0);
      return () => window.clearTimeout(timer);
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
      setGuideOpen(false);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!guideOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGuideOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, [guideOpen]);

  const openGuide = useCallback(() => {
    setGuidePlatform(detectPlatform());
    setGuideOpen(true);
  }, []);

  const promptInstall = useCallback(async () => {
    if (!installEvent) {
      openGuide();
      return;
    }

    const event = installEvent;
    setInstallEvent(null);
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
    } catch {
      openGuide();
    }
  }, [installEvent, openGuide]);

  const guide = GUIDES[guidePlatform];

  return (
    <PwaInstallContext.Provider
      value={{ installed, canInstall: installEvent !== null, promptInstall }}
    >
      {children}

      {guideOpen && (
        <div
          className="pwa-install-layer"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setGuideOpen(false);
          }}
        >
          <section
            className="pwa-install-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-title"
            aria-describedby="pwa-install-description"
          >
            <button
              ref={closeButtonRef}
              className="pwa-install-close"
              type="button"
              onClick={() => setGuideOpen(false)}
              aria-label="Close install instructions"
            >
              <X size={18} aria-hidden="true" />
            </button>
            <span className="pwa-install-badge" aria-hidden="true">
              <Download size={24} />
            </span>
            <span className="eyebrow">{guide.eyebrow}</span>
            <h2 id="pwa-install-title">{guide.title}</h2>
            <p id="pwa-install-description">{guide.intro}</p>
            <ol className="pwa-install-steps">
              {guide.steps.map((step, index) => (
                <li key={step}>
                  <b aria-hidden="true">{index + 1}</b>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <p className="pwa-install-note">
              No app store. No ads. No account required.
            </p>
          </section>
        </div>
      )}
    </PwaInstallContext.Provider>
  );
}

export function usePwaInstall() {
  const value = useContext(PwaInstallContext);
  if (!value) throw new Error("usePwaInstall must be used within PwaInstallProvider");
  return value;
}

export function PwaInstallButton({
  label = "Download app",
  className = "button button-soft",
}: {
  label?: string;
  className?: string;
}) {
  const { installed, promptInstall } = usePwaInstall();
  if (installed) return null;

  return (
    <button
      className={`${className} pwa-install-button`}
      type="button"
      onClick={() => void promptInstall()}
    >
      <Download size={17} aria-hidden="true" />
      {label}
    </button>
  );
}

