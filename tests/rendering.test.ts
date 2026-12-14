import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AGE_IDS } from "@/content/ages";
import { STORIES, STORY_LIST } from "@/content/stories";
import { PROFILE_KEY } from "@/lib/profile-storage";
import { applyProfileAttributes, profileBootstrapScript } from "@/lib/profile-bootstrap";

describe("pre-paint age selection", () => {
  it("marks the stored age path before first paint", () => {
    const script = profileBootstrapScript();
    expect(script).toContain(JSON.stringify(PROFILE_KEY));
    for (const ageId of AGE_IDS) {
      expect(script).toContain(ageId);
    }
    expect(script).toContain("root.dataset.age=profile.ageId");
    expect(script).toContain('root.dataset.profile="1"');
    expect(script).not.toContain("</script");
  });

  it("has a CSS rule for every age band so no variant can be hidden forever", () => {
    const css = readFileSync("src/styles/base.css", "utf8");
    for (const ageId of AGE_IDS) {
      expect(css, `missing age variant rule for ${ageId}`).toContain(
        `html[data-age="${ageId}"] .age-variant[data-age-variant="${ageId}"]`,
      );
    }
  });

  it("ignores the document when there is no DOM", () => {
    expect(() => applyProfileAttributes(null)).not.toThrow();
  });
});

describe("story library projection", () => {
  it("keeps the library order and gives every card an age-specific title", () => {
    expect(STORY_LIST.map((story) => story.slug)).toEqual(STORIES.map((story) => story.slug));
    for (const item of STORY_LIST) {
      for (const ageId of AGE_IDS) {
        expect(item.variantTitles[ageId]).toBeTruthy();
      }
    }
  });

  it("does not ship story pages to the library bundle", () => {
    const serialized = JSON.stringify(STORY_LIST);
    const firstPage = STORIES[0].variants["9-12"].pages[0];
    expect(serialized).not.toContain(firstPage);
    expect(serialized).not.toContain('"pages"');
  });
});
