import { describe, expect, it } from "vitest";
import { teenNav } from "@/components/layout/TeenShell";

const TEEN_NAV = teenNav();
import { MOBILE_BAR_MAX } from "@/lib/nav";

// Teen frame (spec features M5 UX): at most five mobile tabs, teen routes only.
describe("teen navigation", () => {
  it("keeps to the mobile bar limit and never links into Main", () => {
    expect(TEEN_NAV.length).toBeLessThanOrEqual(MOBILE_BAR_MAX);
    for (const item of TEEN_NAV) expect(item.href === "/teen" || item.href.startsWith("/teen/")).toBe(true);
  });
});
