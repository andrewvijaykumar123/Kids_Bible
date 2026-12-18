"use client";

import { Moon, Sun } from "lucide-react";
import { useProfile } from "@/components/profile-provider";
import { writeStoredTheme } from "@/lib/theme";
import { useActiveTheme } from "@/lib/use-theme";
import { cn } from "@/lib/utils";

/** A light/dark switch that works on every page, with or without a profile. */
export function ThemeToggle({ className }: { className?: string }) {
  const { profile, setTheme } = useProfile();
  const dark = useActiveTheme() !== "day";

  const flip = () => {
    writeStoredTheme(dark ? "light" : "dark");
    // Clear a saved bedtime or legacy theme so the switch is the single source of truth.
    if (profile && profile.theme !== "system") setTheme("system");
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      className={cn("theme-toggle", className)}
      data-on={dark ? "true" : "false"}
      onClick={flip}
    >
      <span className="theme-toggle-track" aria-hidden="true">
        <Sun size={14} className="theme-toggle-sun" />
        <Moon size={14} className="theme-toggle-moon" />
        <span className="theme-toggle-thumb" />
      </span>
    </button>
  );
}
