"use client";

import {
  BookOpenText,
  Gamepad2,
  HeartHandshake,
  Home,
  LibraryBig,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { Brand, BrandMark } from "@/components/brand";
import { Mascot } from "@/components/mascot";
import { useSoundOn, setSoundOn } from "@/lib/sfx";
import { OfflineBanner } from "@/components/offline-banner";
import { ThemeToggle } from "@/components/theme-toggle";
import { SeedLauncher } from "@/components/seed-launcher";
import { RestGate, ReminderRunner } from "@/components/family-guard";
import { Tour } from "@/components/tour";
import { PageTransition, useMotionSettings } from "@/components/motion";
import { ProductSignature } from "@/components/product-signature";
import { useProfile } from "@/components/profile-provider";
import { getAgeBand } from "@/content/ages";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/home", key: "nav.today", icon: Home },
  { href: "/stories", key: "nav.stories", icon: LibraryBig },
  { href: "/games", key: "nav.games", icon: Gamepad2 },
  { href: "/companion", key: "nav.talk", icon: HeartHandshake },
  { href: "/bible", key: "nav.bible", icon: BookOpenText },
  { href: "/parent", key: "nav.grownups", icon: ShieldCheck },
] as const;

function isNavActive(pathname: string, href: string): boolean {
  if (href === "/bible") {
    return pathname === "/bible" || pathname.startsWith("/bible/") || pathname === "/scripture";
  }
  if (href === "/games" && /^\/(quiz|scramble|memory)$/u.test(pathname)) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function isReadingRoute(pathname: string): boolean {
  return /^\/(stories\/|bible\/[^/]|games\/|quiz|memory|scramble|bedtime|devotion)/u.test(pathname);
}

function isPublicJourney(pathname: string): boolean {
  return (
    pathname === "/stories" ||
    pathname.startsWith("/stories/") ||
    pathname === "/bible" ||
    pathname.startsWith("/bible/") ||
    pathname === "/scripture"
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { profile, ready } = useProfile();
  const { reduce } = useMotionSettings();
  const soundOn = useSoundOn();
  const t = useT();
  const [scrolled, setScrolled] = useState(false);
  const guestAllowed = !profile && isPublicJourney(pathname);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    if (!profile) return;
    document.documentElement.dataset.typeScale = profile.typeScale;
    return () => {
      delete document.documentElement.dataset.typeScale;
    };
  }, [profile]);

  if (!ready && !guestAllowed) {
    return (
      <div className="app-loading" role="status">
        <BrandMark className="brand-loader" />
        <span>Opening your space…</span>
      </div>
    );
  }

  if (!profile && !guestAllowed) return <ProfileGate />;

  const age = getAgeBand(profile?.ageId ?? "9-12");

  return (
    <div className="app-frame" data-reading={isReadingRoute(pathname) ? "true" : undefined}>
      <header className={cn("app-header", scrolled && "is-scrolled")}>
        <Brand />
        <div className="app-header-right">
          <ThemeToggle />
          <button
            type="button"
            className="icon-button sound-toggle"
            aria-pressed={soundOn}
            aria-label={soundOn ? t("sound.mute") : t("sound.unmute")}
            onClick={() => setSoundOn(!soundOn)}
          >
            {soundOn ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
          </button>
          <Link className="age-chip" href={profile ? "/parent" : "/welcome"}>
            <Sparkles size={14} aria-hidden="true" />
            {profile ? age.years : t("header.choosePath")}
          </Link>
          <Link className="avatar-button" href={profile ? "/who" : "/welcome"} aria-label={profile ? t("header.switchReader") : t("header.choosePath")}>
            {profile ? profile.avatar : "✦"}
          </Link>
        </div>
      </header>

      <aside className="desktop-rail">
        <Brand compact />
        <nav aria-label={t("nav.main")}>
          {NAV.map(({ href, key, icon: Icon }) => {
            const active = isNavActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className={cn("rail-link", active && "is-active")}
                aria-current={active ? "page" : undefined}
              >
                {active && (
                  <motion.span
                    className="nav-active-indicator"
                    layoutId="rail-active-indicator"
                    transition={{ duration: reduce ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                  />
                )}
                <Icon size={20} aria-hidden="true" />
                <span>{t(key)}</span>
              </Link>
            );
          })}
        </nav>
        <div className="rail-theme">
          <span>Dark mode</span>
          <ThemeToggle />
        </div>
        <div className="rail-note">
          <span className="rail-note-icon">
            <Sparkles size={16} aria-hidden="true" />
          </span>
          <p>{t("rail.note")}</p>
        </div>
      </aside>

      <main className="app-main" id="main-content">
        <PageTransition>{children}</PageTransition>
        <ProductSignature />
      </main>

      <nav className="bottom-nav" aria-label={t("nav.main")}>
        {NAV.map(({ href, key, icon: Icon }) => {
          const active = isNavActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn("bottom-link", active && "is-active")}
              aria-current={active ? "page" : undefined}
            >
              {active && (
                <motion.span
                  className="nav-active-indicator"
                  layoutId="bottom-active-indicator"
                  transition={{ duration: reduce ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
                />
              )}
              <Icon size={21} strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
              <span>{t(key)}</span>
            </Link>
          );
        })}
      </nav>
      <SeedLauncher />
      <Mascot />
      <OfflineBanner />
      {profile && (
        <>
          <ReminderRunner />
          <Tour />
          <RestGate />
        </>
      )}
    </div>
  );
}

function ProfileGate() {
  return (
    <main className="profile-gate" id="main-content">
      <div className="profile-gate-art" aria-hidden="true">
        <span className="pg-sun" />
        <span className="pg-hill pg-hill-one" />
        <span className="pg-hill pg-hill-two" />
        <span className="pg-path" />
        <span className="pg-star pg-star-one">✦</span>
        <span className="pg-star pg-star-two">✦</span>
      </div>
      <div className="profile-gate-card">
        <span className="eyebrow">Your space is waiting</span>
        <h1>Where shall we begin?</h1>
        <p>
          Choose an age path so every story, question, and next step meets you where you are.
        </p>
        <Link className="button button-primary" href="/welcome">
          Choose my path
        </Link>
        <Link className="quiet-link" href="/">
          Back to home
        </Link>
        <ProductSignature />
      </div>
    </main>
  );
}
