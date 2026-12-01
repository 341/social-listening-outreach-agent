import { describe, expect, it } from "vitest";
import { parseKeywords } from "./search";

describe("parseKeywords", () => {
  it("splits comma-separated keywords", () => {
    expect(parseKeywords("new baby, first home")).toEqual(["new baby", "first home"]);
  });

  it("extracts hashtags", () => {
    expect(parseKeywords("#NewBaby #FirstHome")).toEqual(["newbaby", "firsthome"]);
  });

  it("keeps a plain phrase as a single keyword", () => {
    expect(parseKeywords("lost my dad")).toEqual(["lost my dad"]);
  });

  it("trims, lowercases, dedupes and drops empties", () => {
    expect(parseKeywords("  New Baby , new baby,, a ")).toEqual(["new baby"]);
  });

  it("caps the number of keywords", () => {
    expect(parseKeywords("a1, b2, c3, d4, e5, f6, g7")).toHaveLength(5);
  });
});
