import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

// Public cacheable routes skip session refresh and touch_activity, so no Set-Cookie.
vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({
  getEnv: () => ({ NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" }),
}));
const createServerClient = vi.fn(() => {
  throw new Error("must not create a session client");
});
vi.mock("@supabase/ssr", () => ({ createServerClient: () => createServerClient() }));

const { updateSession } = await import("@/lib/middleware/session");

describe("updateSession on public anonymous routes", () => {
  it("passes /api/stats and /api/health through without cookies", async () => {
    for (const path of ["/api/stats", "/api/health?ref=abc"]) {
      const req = new NextRequest(`http://localhost:3100${path}`, { headers: { cookie: "sb-auth=old; act=1" } });
      const res = await updateSession(req);
      expect(res.headers.get("set-cookie")).toBeNull();
      expect(res.headers.get("location")).toBeNull();
    }
    expect(createServerClient).not.toHaveBeenCalled();
  });
});
