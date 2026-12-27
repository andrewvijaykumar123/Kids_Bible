"use client";

import { BookOpenText, Flame, Home, LibraryBig, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Brand } from "@/components/brand";
import { DailyLimit } from "@/components/daily-limit";
import { PageTransition } from "@/components/motion";
import { useProfile } from "@/components/profile-provider";
import { ProfileSwitcher } from "@/components/profile-switcher";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/home", label: "Today", icon: Home },
  { href: "/stories", label: "Stories", icon: LibraryBig },
  { href: "/bible", label: "Bible", icon: BookOpenText },
  { href: "/companion", label: "Talk", icon: Flame },
] as const;

function isNavActive(pathname: string, href: string): boolean {
  if (href === "/bible") {
    return pathname === "/bible" || pathname.startsWith("/bible/") || pathname === "/scripture";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { profile, ready } = useProfile();

  useEffect(() => {
    if (!profile) return;
    document.documentElement.dataset.typeScale = profile.typeScale;
    return () => {
      delete document.documentElement.dataset.typeScale;
    };
  }, [profile]);

  if (!ready) {
    return (
      <div className="app-loading" role="status">
        <span className="loading-orbit" />
        <span>Opening your space…</span>
      </div>
    );
  }

  const isGrownUp = pathname.startsWith("/parent");
  if (!profile && !isGrownUp) return <ProfileGate />;

  // The story player takes the whole screen.
  if (pathname.startsWith("/stories/")) {
    return (
      <main id="main-content">
        {children}
        <DailyLimit />
      </main>
    );
  }

  return (
    <div className="app-frame">
      <header className="app-header">
        <Brand compact />
        <div className="app-header-right">
          <ProfileSwitcher />
          <Link className="round-button" href="/parent" aria-label="Grown-ups">
            <ShieldCheck />
          </Link>
        </div>
      </header>

      <main className="app-main" id="main-content">
        <PageTransition>{children}</PageTransition>
      </main>

      <nav className="bottom-nav" aria-label="Main navigation">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isNavActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn("bottom-link", active && "is-active")}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={24} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      {!isGrownUp && <DailyLimit />}
    </div>
  );
}

function ProfileGate() {
  return (
    <main className="screen screen-centre" id="main-content">
      <div className="panel">
        <span className="eyebrow">Your space is waiting</span>
        <h1>Where shall we begin?</h1>
        <p>Choose an age so every story and question meets you where you are.</p>
        <Link className="button button-primary" href="/welcome">Choose my age</Link>
        <Link className="quiet-link" href="/">Back</Link>
      </div>
    </main>
  );
}
