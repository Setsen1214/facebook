import { describe, expect, it } from "vitest";
import { ui } from "@/lib/i18n/mn/ui";
import { navFor } from "@/lib/nav";

// Orchestrator fix: a teen-space account on /settings never sees the Main navigation.
const MAIN = ["/feed", "/search", "/messages", "/notifications", "/u/"];

describe("navFor", () => {
  it("gives Main users the Main links", () => {
    const hrefs = navFor({ space: "main", handle: "bat" }, ui.nav).map((l) => l.href);
    expect(hrefs).toEqual(["/feed", "/search", "/market", "/news", "/messages", "/notifications", "/u/bat"]);
  });

  it("gives teen accounts only their home and settings", () => {
    const hrefs = navFor({ space: "teen", handle: "teen1" }, ui.nav).map((l) => l.href);
    expect(hrefs).toEqual(["/teen", "/settings"]);
    expect(hrefs.some((h) => MAIN.some((m) => h.startsWith(m)))).toBe(false);
  });
});
