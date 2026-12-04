import { describe, expect, it } from "vitest";
import { applyCookiePolicy } from "@/lib/middleware/cookie-policy";

describe("cookie policy (AC-M1-09)", () => {
  it("makes auth cookies HttpOnly, Secure, Lax session cookies without remember-me", () => {
    const o = applyCookiePolicy({ path: "/", maxAge: 34560000, httpOnly: false, sameSite: "lax" }, false);
    expect(o).toEqual({ path: "/", httpOnly: true, secure: true, sameSite: "lax" });
    expect(o).not.toHaveProperty("maxAge");
  });

  it("persists for 30 days with remember-me and keeps deletions", () => {
    expect(applyCookiePolicy({ maxAge: 34560000 }, true).maxAge).toBe(30 * 86400);
    expect(applyCookiePolicy({ maxAge: 0 }, true).maxAge).toBe(0);
    expect(applyCookiePolicy({ maxAge: 0 }, false).maxAge).toBe(0);
  });
});
