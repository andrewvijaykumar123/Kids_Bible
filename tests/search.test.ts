import { describe, expect, it } from "vitest";
import { searchAll } from "@/lib/search";

describe("searchAll", () => {
  it("jumps straight to a passage reference", () => {
    const [first] = searchAll("John 3:16");
    expect(first.href).toBe("/bible/john?chapter=3#verse-16");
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
