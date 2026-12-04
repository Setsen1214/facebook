import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { adminGate, gateResponse, isAdminArea, requiredLevel } from "@/lib/middleware/admin-gate";

vi.mock("server-only", () => ({}));
const checkAdminSession = vi.fn();
vi.mock("@/server/services/admin-session.service", () => ({ checkAdminSession: (...a: unknown[]) => checkAdminSession(...a) }));
const { enforceAdmin } = await import("@/lib/middleware/admin-enforce");

// AC-M1-14, AC-M1-15, AC-M1-16, AC-M1-42.
const st = (role: "user" | "moderator" | "admin", status: "active" | "deactivated" = "active") => ({ space: "main" as const, status, role, sanctioned: false });
const req = (path: string) => new NextRequest(`http://localhost:3100${path}`);
const signOut = vi.fn(async () => ({}));

describe("admin gate rules", () => {
  it("covers /admin and /api/admin but not the login page", () => {
    expect(isAdminArea("/admin")).toBe(true);
    expect(isAdminArea("/admin/audit")).toBe(true);
    expect(isAdminArea("/api/admin/sources/x/qr")).toBe(true);
    expect(isAdminArea("/admin/login")).toBe(false);
    expect(isAdminArea("/administrator")).toBe(false);
    expect(requiredLevel("/admin/sources")).toBe("admin");
    expect(requiredLevel("/api/admin/sources/1/qr")).toBe("admin");
    expect(requiredLevel("/admin/verification")).toBe("moderator");
  });

  it("decides login, forbidden, mfa, then the session check", () => {
    const base = { pathname: "/admin", signedIn: true, aal: "aal2" };
    expect(adminGate({ ...base, signedIn: false, state: st("user") })).toBe("login");
    expect(adminGate({ ...base, state: st("user") })).toBe("forbidden");
    expect(adminGate({ ...base, state: st("admin", "deactivated") })).toBe("forbidden");
    expect(adminGate({ ...base, aal: "aal1", state: st("moderator") })).toBe("mfa");
    expect(adminGate({ ...base, pathname: "/admin/sources", state: st("moderator") })).toBe("forbidden");
    expect(adminGate({ ...base, pathname: "/admin/sources", state: st("admin") })).toBe("check-session");
  });

  it("maps verdicts to a redirect, a 403 page or JSON for the API", async () => {
    expect(gateResponse("login", req("/admin")).headers.get("location")).toBe("http://localhost:3100/admin/login");
    expect(gateResponse("expired", req("/admin")).headers.get("location")).toBe("http://localhost:3100/admin/login?expired=1");
    const forbidden = gateResponse("forbidden", req("/admin"));
    expect(forbidden.status).toBe(403);
    expect(forbidden.headers.get("x-middleware-rewrite")).toBe("http://localhost:3100/forbidden");
    const api = gateResponse("mfa", req("/api/admin/sources/1/qr"));
    expect(api.status).toBe(401);
    expect(await api.json()).toMatchObject({ ok: false, error: { code: "MFA_REQUIRED" } });
  });
});

describe("enforceAdmin", () => {
  beforeEach(() => vi.clearAllMocks());
  const claims = { sub: "s1", aal: "aal2", amr: [{ method: "totp", timestamp: 50 }] };

  it("passes a live session and ends an idle one (AC-M1-16)", async () => {
    checkAdminSession.mockResolvedValueOnce(true);
    expect(await enforceAdmin(req("/admin"), { auth: { signOut } }, claims, st("admin"), true)).toBeNull();
    expect(checkAdminSession).toHaveBeenCalledWith("s1", 50, expect.any(Number));
    checkAdminSession.mockResolvedValueOnce(false);
    const res = await enforceAdmin(req("/admin"), { auth: { signOut } }, claims, st("admin"), true);
    expect(res?.headers.get("location")).toBe("http://localhost:3100/admin/login?expired=1");
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("never checks the admin session for non-staff", async () => {
    const res = await enforceAdmin(req("/admin"), { auth: { signOut } }, claims, st("user"), true);
    expect(res?.status).toBe(403);
    expect(checkAdminSession).not.toHaveBeenCalled();
  });
});
