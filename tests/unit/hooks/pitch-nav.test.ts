import { describe, expect, it } from "vitest";
import {
  SLIDE_SLUGS,
  clampIndex,
  clickDirection,
  indexForKey,
  indexFromHash,
  swipeDirection,
} from "@/components/features/pitch/nav";

const total = SLIDE_SLUGS.length;

describe("pitch deck navigation", () => {
  it("has the required slide order", () => {
    expect(SLIDE_SLUGS.slice(0, 10)).toEqual([
      "title", "problem", "dramas", "champion", "solution", "audience", "business", "leaders", "laws-support", "laws-risk",
    ]);
    expect(SLIDE_SLUGS.at(-1)).toBe("closing");
  });

  it("reads slugs and 1-based numbers from the hash", () => {
    expect(indexFromHash("", SLIDE_SLUGS)).toBe(0);
    expect(indexFromHash("#problem", SLIDE_SLUGS)).toBe(1);
    expect(indexFromHash("#3", SLIDE_SLUGS)).toBe(2);
    expect(indexFromHash("#99", SLIDE_SLUGS)).toBe(total - 1);
    expect(indexFromHash("#nope", SLIDE_SLUGS)).toBe(0);
  });

  it("maps deck keys and clamps at both ends", () => {
    expect(indexForKey("ArrowRight", 0, total)).toBe(1);
    expect(indexForKey(" ", 2, total)).toBe(3);
    expect(indexForKey("ArrowLeft", 0, total)).toBe(0);
    expect(indexForKey("ArrowRight", total - 1, total)).toBe(total - 1);
    expect(indexForKey("End", 0, total)).toBe(total - 1);
    expect(indexForKey("Home", 5, total)).toBe(0);
    expect(indexForKey("ArrowDown", 2, total)).toBeNull();
    expect(indexForKey("a", 2, total)).toBeNull();
  });

  it("treats horizontal swipes as navigation and vertical ones as scroll", () => {
    expect(swipeDirection(-80, 10)).toBe(1);
    expect(swipeDirection(80, 10)).toBe(-1);
    expect(swipeDirection(20, 0)).toBe(0);
    expect(swipeDirection(-80, 90)).toBe(0);
  });

  it("goes back on the left third of a click, forward elsewhere", () => {
    expect(clickDirection(100, 900)).toBe(-1);
    expect(clickDirection(600, 900)).toBe(1);
    expect(clampIndex(Number.NaN, total)).toBe(0);
  });
});
