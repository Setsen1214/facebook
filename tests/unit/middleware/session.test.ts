import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const checkAdminSession = vi.fn(async () => true);
vi.mock("@/server/services/admin-session.service", () => ({ checkAdminSession: (...a: unknown[]) => checkAdminSession(...(a as [])) }));
vi.mock("@/config/env", () => ({
  getEnv: () => ({ NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" }),
}));
const state = { sub: null as string | null, space: "main", status: "active", sanctioned: false, refresh: false };
const rpc = vi.fn(async (name: string) =>
  name === "my_session_state"
    ? { data: { space: state.space, status: state.status, sanctioned: state.sanctioned }, error: null }
    : { error: null },
);
const signOut = vi.fn(async () => ({ error: null }));
vi.mock("@supabase/ssr", () => ({
  createServerClient: (_u: string, _k: string, opts: { cookies: { setAll: (c: unknown[], h: Record<string, string>) => void } }) => ({
    auth: {
      getClaims: async () => {
        if (state.refresh) {
          opts.cookies.setAll([{ name: "sb-auth", value: "new", options: { path: "/", maxAge: 34560000 } }], { "Cache-Control": "private, no-store" });
        }
        return { data: state.sub ? { claims: { sub: state.sub } } : null };
      },
      signOut,
    },
    rpc,
  }),
}));

const s = await import("@/lib/middleware/session");

const req = (path: string, cookie = "") => new NextRequest(`http://localhost:3100${path}`, { headers: { cookie } });

describe("updateSession", () => {
  beforeEach(() => {
    Object.assign(state, { sub: null, space: "main", status: "active", sanctioned: false, refresh: false });
    rpc.mockClear();
    signOut.mockClear();
  });

  it("redirects an anonymous visitor of /feed to /login", async () => {
    const res = await s.updateSession(req("/feed"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3100/login");
  });

  it("writes refreshed cookies with the policy and the no-store headers", async () => {
    Object.assign(state, { sub: "u1", refresh: true });
    const res = await s.updateSession(req("/feed", "remember_me=1"));
    expect(res.headers.get("location")).toBeNull();
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("sb-auth=new");
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    expect(cookie).toContain("Max-Age=2592000");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it("keeps refreshed cookies on a redirect", async () => {
    Object.assign(state, { sub: "u1", space: "teen", refresh: true });
    const res = await s.updateSession(req("/login"));
    expect(res.headers.get("location")).toBe("http://localhost:3100/teen");
    expect(res.headers.get("set-cookie")).toContain("sb-auth=new");
    expect(res.headers.get("set-cookie")).not.toContain("Max-Age");
  });

  it("keeps a deactivated session on the deletion page only (AC-M1-20)", async () => {
    Object.assign(state, { sub: "u1", status: "deactivated" });
    for (const p of ["/feed", "/", "/settings", "/login"]) {
      expect((await s.updateSession(req(p))).headers.get("location")).toBe("http://localhost:3100/settings/deletion");
    }
    expect((await s.updateSession(req("/settings/deletion"))).headers.get("location")).toBeNull();
    expect(rpc).not.toHaveBeenCalledWith("touch_activity");
    expect(signOut).not.toHaveBeenCalled();
  });

  it("ends a sanctioned session, also a deletion-pending one, and sends it to /login (decision 3)", async () => {
    for (const extra of [{ sanctioned: true }, { status: "deactivated", sanctioned: true }, { status: "banned" }, { status: "suspended" }]) {
      Object.assign(state, { sub: "u1", status: "active", sanctioned: false, ...extra });
      signOut.mockClear();
      for (const p of ["/settings/deletion", "/feed"]) {
        expect((await s.updateSession(req(p))).headers.get("location")).toBe("http://localhost:3100/login");
      }
      expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    }
    expect(rpc).not.toHaveBeenCalledWith("touch_activity");
  });

  it("touches activity at most once per 5 minutes per session cookie", async () => {
    Object.assign(state, { sub: "u1" });
    const first = await s.updateSession(req("/feed"));
    expect(rpc).toHaveBeenCalledWith("touch_activity");
    expect(first.headers.get("set-cookie")).toMatch(/act_at=\d+; Path=\/; Secure; HttpOnly; SameSite=lax/i);
    rpc.mockClear();
    const now = Math.floor(Date.now() / 1000);
    await s.updateSession(req("/feed", `act_at=${now - 60}`));
    expect(rpc).not.toHaveBeenCalledWith("touch_activity");
    await s.updateSession(req("/feed", `act_at=${now - 301}`));
    expect(rpc).toHaveBeenCalledWith("touch_activity");
  });
});
