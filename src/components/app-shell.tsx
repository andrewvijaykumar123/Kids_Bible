"use client";

import {
  BookOpenText,
  Gamepad2,
  HeartHandshake,
  Home,
  LibraryBig,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { useProfile } from "@/components/profile-provider";
import { AGE_IDS, getAgeBand } from "@/content/ages";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/home", label: "Today", icon: Home },
  { href: "/stories", label: "Stories", icon: LibraryBig },
  { href: "/quiz", label: "Quest", icon: Gamepad2 },
  { href: "/companion", label: "Talk", icon: HeartHandshake },
  { href: "/bible", label: "Bible", icon: BookOpenText },
  { href: "/parent", label: "Grown-ups", icon: ShieldCheck },
] as const;

function isNavActive(pathname: string, href: string): boolean {
  if (href === "/bible") {
    return pathname === "/bible" || pathname.startsWith("/bible/") || pathname === "/scripture";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { profile } = useProfile();
  const initial = profile?.nickname ? profile.nickname.slice(0, 1).toUpperCase() : "G";

  return (
    <div id="main-content">
      {/*
        The gate and the shell are both rendered. `html[data-profile="1"]` is set
        by the pre-paint bootstrap (see src/lib/profile-bootstrap.ts), so CSS shows
        the right one straight away and the shell never waits for hydration.
      */}
      <ProfileGate />
      <div className="app-frame">
        <header className="app-header">
          <Brand />
          <div className="app-header-right">
            <span className="age-chip">
              <Sparkles size={14} aria-hidden="true" />
              {AGE_IDS.map((ageId) => (
                <span key={ageId} className="age-variant" data-age-variant={ageId}>
                  {getAgeBand(ageId).years}
                </span>
              ))}
            </span>
            <Link className="avatar-button" href="/parent" aria-label="Open grown-up space">
              {initial}
            </Link>
          </div>
        </header>

        <aside className="desktop-rail" aria-label="Main navigation">
          <Brand compact />
          <nav>
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = isNavActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn("rail-link", active && "is-active")}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon size={20} aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="rail-note">
            <span className="rail-note-icon">
              <Sparkles size={16} aria-hidden="true" />
            </span>
            <p>Small steps. Deep roots.</p>
            <small className="rail-product">
              A product of Cornerstone Tech Advisory LLP
            </small>
          </div>
        </aside>

        <main className="app-main">
          <div key={pathname} className="page-fade">
            {children}
          </div>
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
                <Icon size={21} strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

function ProfileGate() {
  return (
    <main className="profile-gate">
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
      </div>
    </main>
  );
}
