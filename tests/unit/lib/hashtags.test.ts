import { describe, expect, it } from "vitest";
import { extractHashtags, hashtagHref } from "@/lib/hashtags";

// Hashtag extraction (AC-M2-09), same rule as the DB trigger.
describe("extractHashtags", () => {
  it("finds Cyrillic, Latin, digits and underscores, lowercased and distinct", () => {
    expect(extractHashtags("Сайн #Монгол ба #tech_2026, #монгол #Өглөө!")).toEqual(["монгол", "tech_2026", "өглөө"]);
  });

  it("stops at punctuation and ignores tags over 30 chars", () => {
    expect(extractHashtags("#a-b #ok.")).toEqual(["a", "ok"]);
    expect(extractHashtags(`#${"я".repeat(30)} #${"я".repeat(31)}`)).toEqual(["я".repeat(30)]);
  });

  it("returns nothing for a lone # or none", () => {
    expect(extractHashtags("# # ##")).toEqual([]);
    expect(extractHashtags("no tags")).toEqual([]);
  });

  it("links to the posts search", () => {
    expect(hashtagHref("монгол")).toBe("/search?q=%23%D0%BC%D0%BE%D0%BD%D0%B3%D0%BE%D0%BB&type=posts");
  });
});
