import { describe, expect, it } from "vitest";
import { THEME_BOOT_SCRIPT, THEME_KEY, isThemeChoice, legacyChoice, resolveTheme } from "../src/lib/theme";

describe("theme resolution", () => {
  it("follows the device until the visitor chooses", () => {
    expect(resolveTheme(null, undefined, false)).toBe("day");
    expect(resolveTheme(null, undefined, true)).toBe("night");
    expect(resolveTheme("system", "system", true)).toBe("night");
  });

  it("honours an explicit light or dark choice over the device", () => {
    expect(resolveTheme("light", "system", true)).toBe("day");
    expect(resolveTheme("dark", "system", false)).toBe("night");
  });

  it("keeps bedtime as the warm dark theme and upgrades older profile themes", () => {
    expect(resolveTheme("light", "bedtime", false)).toBe("bedtime");
    expect(legacyChoice("day")).toBe("light");
    expect(legacyChoice("night")).toBe("dark");
    expect(legacyChoice("system")).toBeNull();
    expect(resolveTheme(null, "night", false)).toBe("night");
    expect(resolveTheme(null, "day", true)).toBe("day");
    expect(resolveTheme("dark", "day", false)).toBe("night");
  });

  it("rejects unknown stored values", () => {
    expect(isThemeChoice("dark")).toBe(true);
    expect(isThemeChoice("neon")).toBe(false);
    expect(isThemeChoice(null)).toBe(false);
  });

  it("ships a no-flash boot script that mirrors the same storage keys", () => {
    expect(THEME_BOOT_SCRIPT).toContain(THEME_KEY);
    expect(THEME_BOOT_SCRIPT).toContain("kids-bible:profile:v1");
    expect(THEME_BOOT_SCRIPT).toContain("prefers-color-scheme");
    expect(() => new Function(THEME_BOOT_SCRIPT)).not.toThrow();
  });
});
