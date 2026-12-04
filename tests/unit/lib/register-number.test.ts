import { describe, expect, it } from "vitest";
import { isValidRegisterNumber, normalizeRegisterNumber, parseRegisterNumber } from "@/lib/register-number";

describe("register number", () => {
  it("normalizes case, spaces, dashes and Latin look-alikes to one form", () => {
    expect(normalizeRegisterNumber(" уб 9001-0112 ")).toBe("УБ90010112");
    expect(normalizeRegisterNumber("YA90010112")).toBe("УА90010112");
    expect(normalizeRegisterNumber("уб90010112")).toBe(normalizeRegisterNumber("УБ 90 01 01 12"));
  });

  it("accepts valid numbers, including the +20 month for people born from 2000", () => {
    expect(isValidRegisterNumber("УБ90010112")).toBe(true);
    expect(isValidRegisterNumber("ЧД05251234")).toBe(true);
    expect(isValidRegisterNumber("ӨҮ88123199")).toBe(true);
  });

  it("rejects wrong shapes and impossible dates", () => {
    for (const v of ["У90010112", "УБ9001011", "УБ900101123", "1290010112", "УБ90130112", "УБ90000112", "УБ90013212", "УБ90010012"]) {
      expect(isValidRegisterNumber(v)).toBe(false);
    }
    expect(parseRegisterNumber("abc")).toBeNull();
    expect(parseRegisterNumber("уб-90010112")).toBe("УБ90010112");
  });
});
