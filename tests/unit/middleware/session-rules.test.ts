import { describe, expect, it } from "vitest";
import { shouldTouchActivity } from "@/lib/middleware/activity";
import { areaOf, isPublicAnonRoute, sessionRedirect } from "@/lib/middleware/session-rules";

// Pure proxy rules (AC-M1-06, AC-M1-20) and the touch_activity throttle.

describe("isPublicAnonRoute", () => {
  it("skips the session work for cacheable public routes only", () => {
    for (const p of ["/api/stats", "/api/health", "/api/stats/"]) expect(isPublicAnonRoute(p)).toBe(true);
    for (const p of ["/api/statsx", "/api/me/export", "/stats", "/feed", "/"]) expect(isPublicAnonRoute(p)).toBe(false);
  });
});

describe("sessionRedirect", () => {
  it("sends signed-out users from private pages to /login", () => {
    for (const p of ["/feed", "/teen", "/settings", "/verify"]) expect(sessionRedirect({ pathname: p, signedIn: false, space: null })).toBe("/login");
    expect(sessionRedirect({ pathname: "/", signedIn: false, space: null })).toBeNull();
    expect(sessionRedirect({ pathname: "/login", signedIn: false, space: null })).toBeNull();
  });

  it("sends signed-in users away from auth pages by space, not from reset-password", () => {
    expect(sessionRedirect({ pathname: "/login", signedIn: true, space: "teen" })).toBe("/teen");
    expect(sessionRedirect({ pathname: "/register", signedIn: true, space: "main" })).toBe("/feed");
    expect(sessionRedirect({ pathname: "/reset-password", signedIn: true, space: "main" })).toBeNull();
  });

  it("keeps teens out of Main pages and Main users out of /teen", () => {
    expect(sessionRedirect({ pathname: "/feed", signedIn: true, space: "teen" })).toBe("/teen");
    expect(sessionRedirect({ pathname: "/teen/groups", signedIn: true, space: "main" })).toBe("/feed");
    expect(sessionRedirect({ pathname: "/settings", signedIn: true, space: "teen" })).toBeNull();
  });

  it("does not confuse prefixes", () => {
    expect(areaOf("/feedback")).toBe("other");
    expect(areaOf("/u/bat")).toBe("main");
  });

  it("M3: market, deals, scam report and respond are login-only; /scam-check stays public", () => {
    const id = "44444444-4444-4444-8444-444444444444";
    const login = ["/market", "/market/new", "/market/mine", `/market/${id}`, `/market/${id}/edit`, "/deals", `/deals/${id}`, "/scam-report/new", `/scam-check/${id}/respond`];
    for (const p of login) expect(sessionRedirect({ pathname: p, signedIn: false, space: null })).toBe("/login");
    for (const p of ["/scam-check", "/scam-check/", `/scam-check/${id}`, "/api/scam-check"]) {
      expect(sessionRedirect({ pathname: p, signedIn: false, space: null })).toBeNull();
    }
    expect(areaOf("/dealsx")).toBe("other");
    expect(areaOf(`/scam-check/${id}/respondx`)).toBe("other");
    expect(sessionRedirect({ pathname: `/scam-check/${id}/respond`, signedIn: true, space: "teen" })).toBe("/teen");
  });
});

describe("deactivated accounts (AC-M1-20)", () => {
  const at = (pathname: string) => sessionRedirect({ pathname, signedIn: true, space: "main", status: "deactivated" });

  it("redirects every page to /settings/deletion and allows only that page", () => {
    for (const p of ["/", "/feed", "/settings", "/login", "/teen", "/stats", "/settings/deletion/x"]) expect(at(p)).toBe("/settings/deletion");
    expect(at("/settings/deletion")).toBeNull();
  });

  it("leaves active sessions alone on the deletion page", () => {
    expect(sessionRedirect({ pathname: "/settings/deletion", signedIn: true, space: "main", status: "active" })).toBeNull();
  });
});

describe("activity throttle", () => {
  it("touches when missing, malformed, stale or in the future", async () => {
    expect(shouldTouchActivity(undefined, 1000)).toBe(true);
    expect(shouldTouchActivity("abc", 1000)).toBe(true);
    expect(shouldTouchActivity("700", 1000)).toBe(true);
    expect(shouldTouchActivity("701", 1000)).toBe(false);
    expect(shouldTouchActivity("5000", 1000)).toBe(true);
  });
});
