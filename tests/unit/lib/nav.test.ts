import { describe, expect, it } from "vitest";
import { ui } from "@/lib/i18n/copy/ui";
import { MOBILE_BAR_MAX, navFor } from "@/lib/nav";

// Orchestrator fix: a teen-space account on /settings never sees the Main navigation.
// M4 follow-up: the mobile bar keeps at most 5 tabs; the rest live behind "More".
const MAIN = ["/feed", "/search", "/messages", "/notifications", "/u/"];
const hrefs = (links: { href: string }[]) => links.map((l) => l.href);

describe("navFor", () => {
  const nav = navFor({ space: "main", handle: "bat" }, ui.nav);

  it("mobile bar: Feed, Market, Messages, Notifications plus More (5 tabs max)", () => {
    expect(hrefs(nav.bar)).toEqual(["/feed", "/market", "/messages", "/notifications"]);
    expect(nav.bar.length + (nav.more.length > 0 ? 1 : 0)).toBeLessThanOrEqual(MOBILE_BAR_MAX);
  });

  it("More holds Search, Directory, News, Scam check, Settings", () => {
    expect(hrefs(nav.more)).toEqual(["/search", "/directory", "/news", "/scam-check", "/settings"]);
  });

  it("desktop sidebar lists every link once, including bar and More entries", () => {
    const all = hrefs(nav.all);
    expect(new Set(all).size).toBe(all.length);
    for (const h of [...hrefs(nav.bar), ...hrefs(nav.more), "/u/bat"]) expect(all).toContain(h);
    expect(nav.all.every((l) => l.label.length > 0)).toBe(true);
  });

  it("gives teen accounts only their home and settings", () => {
    const teen = navFor({ space: "teen", handle: "teen1" }, ui.nav);
    expect(hrefs(teen.all)).toEqual(["/teen", "/settings"]);
    expect(teen.more).toEqual([]);
    expect(hrefs(teen.all).some((h) => MAIN.some((m) => h.startsWith(m)))).toBe(false);
  });
});
