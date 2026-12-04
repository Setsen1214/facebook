import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { applyRefCookie } from "@/lib/middleware/ref-cookie";

// AC-M1-24: only an existing active slug sets the 30-day ref cookie.
const run = async (query: string, active: boolean) => {
  const request = new NextRequest(`http://localhost:3100/${query}`);
  const response = NextResponse.next();
  const isActive = vi.fn(async () => active);
  await applyRefCookie(request, response, isActive);
  return { cookie: response.headers.get("set-cookie"), isActive };
};

describe("ref cookie", () => {
  it("sets an HttpOnly 30-day cookie for an active source", async () => {
    const { cookie, isActive } = await run("?ref=ub-uni", true);
    expect(isActive).toHaveBeenCalledWith("ub-uni");
    expect(cookie).toMatch(/^ref=ub-uni;/);
    expect(cookie).toMatch(/Max-Age=2592000/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
  });

  it("sets nothing for an unknown or inactive slug", async () => {
    expect((await run("?ref=no-such", false)).cookie).toBeNull();
  });

  it("never asks the DB about malformed slugs", async () => {
    for (const q of ["?ref=UB", "?ref=a", "?ref=%3Cscript%3E", "?ref=", ""]) {
      const { cookie, isActive } = await run(q, true);
      expect(cookie).toBeNull();
      expect(isActive).not.toHaveBeenCalled();
    }
  });
});
