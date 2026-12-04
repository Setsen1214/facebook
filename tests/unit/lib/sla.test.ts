import { describe, expect, it } from "vitest";
import { ageHours, ageParts, isOverdue, oldestFirst } from "@/lib/sla";

const NOW = new Date("2026-12-10T12:00:00Z");

// AC-M1-43: age shown, over 48 hours highlighted, oldest first.
describe("sla", () => {
  it("counts whole hours and never goes negative", () => {
    expect(ageHours("2026-12-10T09:30:00Z", NOW)).toBe(2);
    expect(ageHours("2026-12-11T00:00:00Z", NOW)).toBe(0);
    expect(ageHours("not a date", NOW)).toBe(0);
    expect(ageParts("2026-12-08T09:00:00Z", NOW)).toEqual({ days: 2, hours: 3 });
  });

  it("is overdue only after 48 hours", () => {
    expect(isOverdue("2026-12-08T12:00:00Z", NOW)).toBe(false);
    expect(isOverdue("2026-12-08T11:59:00Z", NOW)).toBe(true);
    expect(isOverdue("2026-12-10T00:00:00Z", NOW, 6)).toBe(true);
  });

  it("orders oldest first", () => {
    const items = [{ submittedAt: "2026-12-09T00:00:00Z" }, { submittedAt: "2026-12-01T00:00:00Z" }];
    expect(oldestFirst(items).map((i) => i.submittedAt)).toEqual(["2026-12-01T00:00:00Z", "2026-12-09T00:00:00Z"]);
  });
});
