import { emptyReaderData } from "@/lib/reader-store";
import { describe, expect, it } from "vitest";
import { makeProfile, parseProfile } from "@/lib/profile-storage";
import {
  MAX_READERS,
  addReader,
  canAddReader,
  emptyFamily,
  parseFamily,
  readerCount,
  removeReader,
  switchReader,
} from "@/lib/family";
import { LOCALES, messageKeys, missingKeys, translate } from "@/lib/i18n";

const active = (name: string) => ({ profile: makeProfile("9-12", name), quiz: {}, bible: emptyReaderData() });

describe("multiple readers", () => {
  it("parks the active reader and swaps another in without losing either", () => {
    const start = emptyFamily("r-aaaa");
    const added = addReader(start, active("Ada"), makeProfile("6-8", "Ben"), "r-bbbb");
    expect(added?.family.activeId).toBe("r-bbbb");
    expect(added?.active.profile.nickname).toBe("Ben");
    expect(added?.family.others.map((r) => r.profile.nickname)).toEqual(["Ada"]);

    const back = switchReader(added!.family, added!.active, "r-aaaa");
    expect(back?.active.profile.nickname).toBe("Ada");
    expect(back?.family.others.map((r) => r.profile.nickname)).toEqual(["Ben"]);
    expect(readerCount(back!.family)).toBe(2);
    expect(switchReader(added!.family, added!.active, "missing")).toBeNull();
  });

  it("caps readers and removes only parked ones", () => {
    let family = emptyFamily("r-0000");
    let current = active("0");
    for (let i = 1; i < MAX_READERS; i += 1) {
      const next = addReader(family, current, makeProfile("9-12", String(i)), `r-${i}${i}${i}${i}`);
      expect(next).not.toBeNull();
      family = next!.family;
      current = next!.active;
    }
    expect(canAddReader(family)).toBe(false);
    expect(addReader(family, current, makeProfile("9-12", "x"), "r-zzzz")).toBeNull();
    expect(removeReader(family, "r-0000").others).toHaveLength(MAX_READERS - 2);
  });

  it("sanitises stored family data", () => {
    const good = { id: "r-good1", profile: makeProfile("3-5", "Kit"), quiz: {}, bible: emptyReaderData() };
    const parsed = parseFamily(
      { activeId: "r-main", others: [good, { id: "r-good1", profile: good.profile }, { id: "BAD", profile: good.profile }, { id: "r-nope", profile: { version: 9 } }] },
      "r-fallback",
    );
    expect(parsed.activeId).toBe("r-main");
    expect(parsed.others.map((r) => r.id)).toEqual(["r-good1"]);
    expect(parseFamily("junk", "r-fallback").activeId).toBe("r-fallback");
  });
});

describe("accessibility and language preferences", () => {
  it("defaults and validates avatar, reading, contrast and locale", () => {
    const legacy = { ...makeProfile("9-12") } as Record<string, unknown>;
    for (const key of ["avatar", "reading", "contrast", "locale"]) delete legacy[key];
    const parsed = parseProfile(legacy);
    expect(parsed).toMatchObject({ reading: "standard", contrast: "standard", locale: "en" });
    const bad = parseProfile({ ...makeProfile("9-12"), avatar: "💥", reading: "x", contrast: 3, locale: "fr" });
    expect(bad).toMatchObject({ reading: "standard", contrast: "standard", locale: "en" });
    expect(bad?.avatar).toBe(makeProfile("9-12").avatar);
    expect(parseProfile({ ...makeProfile("9-12"), reading: "easy", contrast: "high", locale: "es" })).toMatchObject({
      reading: "easy",
      contrast: "high",
      locale: "es",
    });
  });

  it("translates every interface key for every offered locale", () => {
    for (const { id } of LOCALES) expect(missingKeys(id)).toEqual([]);
    expect(translate("es", "nav.today")).toBe("Hoy");
    expect(messageKeys().length).toBeGreaterThan(10);
  });
});
