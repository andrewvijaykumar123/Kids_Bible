import { describe, expect, it } from "vitest";
import { searchAll } from "@/lib/search";

describe("searchAll", () => {
  it("jumps straight to a passage reference", () => {
    const [first] = searchAll("John 3:16");
    expect(first.href).toBe("/bible/john?chapter=3&verse=16");
  });

  it("matches short names from the start of a book's name", () => {
    expect(searchAll("Is 40")[0].href).toBe("/bible/isaiah?chapter=40");
    expect(searchAll("am 5")[0].href).toBe("/bible/amos?chapter=5");
  });

  it("offers the deuterocanon only to readers whose Bible has it", () => {
    expect(searchAll("Tobit 4", 8, "catholic")[0].href).toBe("/bible/tobit?chapter=4");
    expect(searchAll("Daniel 13", 8, "catholic")[0].href).toBe("/bible/daniel?chapter=13");
    expect(searchAll("4 Maccabees", 8, "catholic")).toEqual([]);
    expect(searchAll("Daniel 13").some((hit) => hit.id.startsWith("r-"))).toBe(false);
    expect(searchAll("Tobit 4")).toEqual([]);
  });

  it("rejects chapters beyond the book", () => {
    expect(searchAll("Jude 99").some((hit) => hit.id.startsWith("r-"))).toBe(false);
  });

  it("finds pages and books", () => {
    expect(searchAll("stor").some((hit) => hit.href === "/stories")).toBe(true);
    expect(searchAll("psalm").some((hit) => hit.hint === "Bible book")).toBe(true);
  });

  it("returns nothing for an empty query", () => {
    expect(searchAll("  ")).toEqual([]);
  });
});
