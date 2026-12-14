import { AGE_IDS } from "@/content/ages";
import type { Profile } from "@/content/types";
import { PROFILE_KEY } from "@/lib/profile-storage";

export const AGE_ATTRIBUTE = "data-age";
export const PROFILE_ATTRIBUTE = "data-profile";

/**
 * Inline bootstrap that runs before the document paints.
 *
 * The profile lives in LocalStorage, so the server cannot know a child's age
 * path. Rather than waiting for hydration (which used to leave the page empty),
 * every page paints all age variants once and this script marks the chosen one
 * on `<html>` before the first paint. CSS then shows the matching variant
 * immediately. No profile data is ever sent to the server.
 */
export function profileBootstrapScript(): string {
  const ageIds = JSON.stringify(AGE_IDS);
  return [
    "(function(){try{",
    "var root=document.documentElement;",
    `var raw=window.localStorage.getItem(${JSON.stringify(PROFILE_KEY)});`,
    "if(!raw)return;",
    "var profile=JSON.parse(raw);",
    "if(!profile||profile.version!==1)return;",
    `if(${ageIds}.indexOf(profile.ageId)===-1)return;`,
    "root.dataset.age=profile.ageId;",
    'root.dataset.profile="1";',
    "}catch(error){}})();",
  ].join("");
}

/**
 * Keeps the pre-paint attributes in sync after hydration, so changing the age
 * path or resetting the profile re-renders the right variant straight away.
 */
export function applyProfileAttributes(profile: Profile | null): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (!profile) {
    delete root.dataset.age;
    delete root.dataset.profile;
    delete root.dataset.typeScale;
    return;
  }
  root.dataset.age = profile.ageId;
  root.dataset.profile = "1";
  root.dataset.typeScale = profile.typeScale;
}
