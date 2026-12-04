import { describe, expect, it } from "vitest";
import { ageBracket, ageFromBirthdate, ageOn, isFutureDate, parseIsoDate, toIsoDate, todayInUb } from "@/lib/age";

describe("age (Asia/Ulaanbaatar)", () => {
  it("parses only real calendar dates", () => {
    expect(parseIsoDate("2012-02-29")).toEqual({ y: 2012, m: 2, d: 29 });
    expect(parseIsoDate("2013-02-29")).toBeNull();
    expect(parseIsoDate("2013-2-1")).toBeNull();
    expect(toIsoDate(2010, 1, 5)).toBe("2010-01-05");
    expect(toIsoDate(2010, 4, 31)).toBeNull();
  });

  it("uses the Ulaanbaatar day, not UTC", () => {
    // 2026-12-03 17:30 UTC is already 2026-12-04 01:30 in Ulaanbaatar (UTC+8).
    const now = new Date("2026-12-03T17:30:00Z");
    expect(todayInUb(now)).toBe("2026-12-04");
    expect(ageFromBirthdate("2013-12-04", now)).toBe(13);
    expect(ageFromBirthdate("2013-12-05", now)).toBe(12);
  });

  it("counts whole years with the boundary day", () => {
    expect(ageOn("2013-12-03", "2026-12-03")).toBe(13);
    expect(ageOn("2013-12-04", "2026-12-03")).toBe(12);
    expect(ageOn("2010-12-03", "2026-12-03")).toBe(16);
    expect(ageOn("2010-12-04", "2026-12-03")).toBe(15);
  });

  it("treats 29 February birthdays as 1 March in other years", () => {
    expect(ageOn("2012-02-29", "2025-02-28")).toBe(12);
    expect(ageOn("2012-02-29", "2025-03-01")).toBe(13);
  });

  it("maps ages to brackets", () => {
    expect(ageBracket(12)).toBe("under13");
    expect(ageBracket(13)).toBe("teen");
    expect(ageBracket(15)).toBe("teen");
    expect(ageBracket(16)).toBe("main");
  });

  it("detects future dates", () => {
    const now = new Date("2026-12-03T00:00:00Z");
    expect(isFutureDate("2026-12-04", now)).toBe(true);
    expect(isFutureDate("2026-12-03", now)).toBe(false);
  });

  it("throws on invalid input", () => {
    expect(() => ageOn("nope", "2026-12-03")).toThrow();
  });
});
