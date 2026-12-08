import { describe, expect, it } from "vitest";
import { aal2TimeFromAmr, ADMIN_IDLE_SEC, CLOCK_SKEW_SEC, judgeAdminSession } from "@/lib/admin-session";

// AC-M1-16: 8 hours of inactivity force a new admin login (controllable clock).
const NOW = 1_800_000_000;
const iso = (sec: number) => new Date(sec * 1000).toISOString();

describe("admin-session", () => {
  it("keeps a recent session and refreshes it at most once per minute", () => {
    expect(judgeAdminSession({ lastSeenAt: iso(NOW - 30) }, null, NOW)).toBe("ok");
    expect(judgeAdminSession({ lastSeenAt: iso(NOW - 61) }, null, NOW)).toBe("touch");
    expect(judgeAdminSession({ lastSeenAt: iso(NOW - ADMIN_IDLE_SEC + 1) }, null, NOW)).toBe("touch");
  });

  it("expires after 8 hours without activity", () => {
    expect(judgeAdminSession({ lastSeenAt: iso(NOW - ADMIN_IDLE_SEC) }, NOW, NOW)).toBe("expire");
    expect(judgeAdminSession({ lastSeenAt: "not a date" }, NOW, NOW)).toBe("expire");
  });

  it("starts a missing row only after a recent TOTP step", () => {
    expect(judgeAdminSession(null, NOW - 10, NOW)).toBe("start");
    expect(judgeAdminSession(null, NOW - ADMIN_IDLE_SEC, NOW)).toBe("expire");
    expect(judgeAdminSession(null, null, NOW)).toBe("expire");
    expect(judgeAdminSession(null, NOW + 600, NOW)).toBe("expire");
    // The auth server clock may run slightly ahead (whole-second timestamps).
    expect(judgeAdminSession(null, NOW + 1, NOW)).toBe("start");
    expect(judgeAdminSession(null, NOW + 6, NOW)).toBe("expire");
  });

  it("keeps the skew allowance small", () => {
    expect(CLOCK_SKEW_SEC).toBeLessThanOrEqual(5);
  });

  it("reads the latest TOTP time from the amr claim", () => {
    expect(aal2TimeFromAmr([{ method: "password", timestamp: 5 }, { method: "totp", timestamp: 9 }, { method: "totp", timestamp: 7 }])).toBe(9);
    expect(aal2TimeFromAmr([{ method: "password", timestamp: 5 }])).toBeNull();
    expect(aal2TimeFromAmr(["totp"])).toBeNull();
    expect(aal2TimeFromAmr(undefined)).toBeNull();
  });
});
