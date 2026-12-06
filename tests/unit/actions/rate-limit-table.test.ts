import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { LIMITS } = await import("@/server/services/rate-limit.service");

// T-M6-09 (AC-M6-05): every limit of spec 6.3 exists with the specified window and maximum,
// and the code path of the action actually counts it (the call is in the named service).
const MIN = 60;
const HOUR = 3600;
const DAY = 86400;
const call = (scope: string) => new RegExp(`(checkLimit|peekLimit|verifiedViewer|limited)\\([^)]*"${scope}"`);

const TABLE: [scope: keyof typeof LIMITS, windowSec: number, max: number, file: string][] = [
  ["register", HOUR, 5, "auth-register"],
  ["login_fail_email", 15 * MIN, 5, "auth-login"],
  ["login_fail_ip", 15 * MIN, 5, "auth-login"],
  ["report", HOUR, 10, "reports"],
  ["message", MIN, 30, "messages"],
  ["post", HOUR, 20, "posts"],
  ["comment", HOUR, 60, "comments"],
  ["scam_report", DAY, 5, "scam"],
  ["verification_submit", DAY, 5, "verification"],
  ["export", DAY, 3, "export"],
  ["scam_check", MIN, 30, "scam"],
  ["waitlist", HOUR, 5, "growth"],
  ["listing", DAY, 20, "listings"],
];

describe("rate-limit table (spec 6.3)", () => {
  it.each(TABLE)("%s: %i s window, max %i, counted in %s.service", (scope, windowSec, max, file) => {
    expect(LIMITS[scope]).toEqual({ windowSec, max });
    expect(readFileSync(`src/server/services/${file}.service.ts`, "utf8")).toMatch(call(scope));
  });

  it("login checks both keys before sign-in (peek) and counts failures", () => {
    const src = readFileSync("src/server/services/auth-login.service.ts", "utf8");
    expect(src).toMatch(/peekLimit\("login_fail_email"/);
    expect(src).toMatch(/peekLimit\("login_fail_ip"/);
    expect(src).toMatch(/checkLimit\("login_fail_ip"/);
  });

  it("teen writes are limited too", () => {
    for (const scope of ["teen_post", "teen_comment", "teen_message", "teen_friend_request"] as const) {
      expect(LIMITS[scope].max, scope).toBeGreaterThan(0);
    }
  });
});
