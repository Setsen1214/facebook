import { describe, expect, it } from "vitest";
import { formatMnt, isValidPriceMnt, parseMnt } from "@/lib/money";

// Tugrik formatting (AC-M2-03).
describe("money", () => {
  it("formats with thousands separators and the ₮ sign", () => {
    expect(formatMnt(0)).toBe("0₮");
    expect(formatMnt(999)).toBe("999₮");
    expect(formatMnt(12500)).toBe("12,500₮");
    expect(formatMnt(1234567)).toBe("1,234,567₮");
    expect(formatMnt(-2500)).toBe("-2,500₮");
  });

  it("accepts only whole non-negative amounts", () => {
    expect(isValidPriceMnt(0)).toBe(true);
    expect(isValidPriceMnt(2500)).toBe(true);
    for (const v of [-1, 1.5, NaN, "100", 3_000_000_000]) expect(isValidPriceMnt(v)).toBe(false);
  });

  it("parses typed amounts", () => {
    expect(parseMnt("12 500")).toBe(12500);
    expect(parseMnt("12,500₮")).toBe(12500);
    expect(parseMnt("12.5")).toBeNull();
    expect(parseMnt("-5")).toBeNull();
    expect(parseMnt("")).toBeNull();
  });
});
