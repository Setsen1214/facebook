import { describe, expect, it } from "vitest";
import { errorMessages } from "@/lib/i18n/copy/errors";
import { formatDate, formatRelative, t } from "@/lib/i18n/format";
import { fail } from "@/server/http";
import { ERROR_CODES } from "@/types/api";

const CYRILLIC = /[Ѐ-ӿ]/;

describe("Mongolian error messages", () => {
  it.each(ERROR_CODES)("%s has a Mongolian message", (code) => {
    const msg = errorMessages[code];
    expect(msg).toBeTruthy();
    expect(msg).toMatch(CYRILLIC);
  });

  it("has no extra keys", () => {
    expect(Object.keys(errorMessages).sort()).toEqual([...ERROR_CODES].sort());
  });

  it.each(ERROR_CODES)("fail(%s) uses the i18n message", (code) => {
    const r = fail(code);
    expect(!r.ok && r.error.message).toBe(errorMessages[code]);
  });
});

describe("format helpers", () => {
  it("fills placeholders", () => {
    expect(t("{n} минут", { n: 5 })).toBe("5 минут");
    expect(t("{x} үлдсэн")).toBe("{x} үлдсэн");
  });

  it("uses the Ulaanbaatar calendar day", () => {
    // 17:30 UTC is 01:30 next day in UTC+8.
    expect(formatDate("2026-03-01T17:30:00Z")).toBe("2026.03.02");
  });

  it("formats relative time", () => {
    const now = new Date("2026-01-01T12:00:00Z");
    expect(formatRelative("2026-01-01T11:59:30Z", now)).toBe("саяхан");
    expect(formatRelative("2026-01-01T11:55:00Z", now)).toBe("5 минутын өмнө");
    expect(formatRelative("2026-01-01T09:00:00Z", now)).toBe("3 цагийн өмнө");
  });
});
