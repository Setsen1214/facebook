import { describe, expect, it } from "vitest";
import { mustEndSession, parseSessionState } from "@/lib/middleware/session-state";

// my_session_state parsing and the rule that ends a session (decision 3, AC-M1-20a).
describe("session-state", () => {
  it("parses known values and drops unknown ones", () => {
    const full = { space: "main", status: "deactivated", role: "admin", sanctioned: true };
    expect(parseSessionState(full)).toEqual(full);
    const none = { space: null, status: null, role: "user", sanctioned: false };
    expect(parseSessionState({ space: "x", status: "y", role: "root", sanctioned: "yes" })).toEqual(none);
    expect(parseSessionState(null)).toEqual(none);
  });

  it("ends sanctioned, suspended, banned and deleted sessions only", () => {
    expect(mustEndSession({ space: "main", status: "deactivated", role: "user", sanctioned: true })).toBe(true);
    expect(mustEndSession({ space: "main", status: "active", role: "user", sanctioned: true })).toBe(true);
    for (const status of ["suspended", "banned", "deleted"] as const) expect(mustEndSession({ space: "main", status, role: "user", sanctioned: false })).toBe(true);
    for (const status of ["active", "deactivated", null] as const) expect(mustEndSession({ space: "main", status, role: "user", sanctioned: false })).toBe(false);
  });
});
