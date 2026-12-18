export type ThemeChoice = "system" | "light" | "dark";
export type ResolvedTheme = "day" | "night" | "bedtime";

export const THEME_KEY = "kids-bible:theme";
export const THEME_EVENT = "kids-bible:theme-changed";

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === "system" || value === "light" || value === "dark";
}

/** Older profiles stored day/night; honour them until the visitor picks a theme. */
export function legacyChoice(profileTheme: string | undefined): ThemeChoice | null {
  return profileTheme === "day" ? "light" : profileTheme === "night" ? "dark" : null;
}

export function resolveTheme(
  stored: ThemeChoice | null,
  profileTheme: string | undefined,
  systemDark: boolean,
): ResolvedTheme {
  if (profileTheme === "bedtime") return "bedtime";
  const choice = stored ?? legacyChoice(profileTheme) ?? "system";
  if (choice === "system") return systemDark ? "night" : "day";
  return choice === "dark" ? "night" : "day";
}

export function readStoredTheme(): ThemeChoice | null {
  try {
    const value = window.localStorage.getItem(THEME_KEY);
    return isThemeChoice(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeStoredTheme(choice: ThemeChoice): void {
  try {
    window.localStorage.setItem(THEME_KEY, choice);
  } catch {
    // Storage can be blocked; the choice then lasts only for this visit.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

/**
 * Runs before first paint so the page never flashes the wrong theme. Mirrors resolveTheme(),
 * including the bedtime override saved in the profile.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var d=document.documentElement,s=localStorage.getItem("${THEME_KEY}"),p=null;try{p=JSON.parse(localStorage.getItem("kids-bible:profile:v1"))}catch(e){}var pt=p&&p.theme,t;if(pt==="bedtime")t="bedtime";else{var c=s==="light"||s==="dark"||s==="system"?s:pt==="day"?"light":pt==="night"?"dark":"system";t=c==="dark"||(c==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)?"night":"day"}d.dataset.theme=t;d.style.colorScheme=t==="day"?"light":"dark"}catch(e){}})();`;
