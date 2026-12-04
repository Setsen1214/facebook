import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const signOut = vi.fn();
const db = { auth: { signOut } };
const getServerClient = vi.fn(async () => db);
vi.mock("@/server/db/server-client", () => ({ getServerClient: (...a: unknown[]) => getServerClient(...(a as [])) }));
const login = vi.fn();
vi.mock("@/server/services/auth-login.service", () => ({ login: (...a: unknown[]) => login(...a) }));
const fetchSessionState = vi.fn();
vi.mock("@/server/db/queries/profiles", () => ({ fetchSessionState: (...a: unknown[]) => fetchSessionState(...a) }));
const mfaStep = vi.fn();
vi.mock("@/server/services/mfa.service", () => ({ mfaStep: (...a: unknown[]) => mfaStep(...a) }));

const { adminLogin } = await import("@/server/services/admin-auth.service");

const input = { email: "admin@example.mn", password: "Admin-pass-1" };
const ctx = { ip: "1.2.3.4" };
const state = (role: string, status = "active") => ({ space: "main", status, role, sanctioned: false });

// AC-M1-14, AC-M1-15: staff only, lockout reused, MFA step returned.
describe("admin-auth.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    login.mockResolvedValue({ ok: true, data: { redirectTo: "/admin" } });
    fetchSessionState.mockResolvedValue(state("admin"));
    mfaStep.mockResolvedValue("enroll");
  });

  it("returns the MFA step for staff and never remembers the session", async () => {
    expect(await adminLogin(input, ctx)).toEqual({ ok: true, data: { mfa: "enroll" } });
    expect(getServerClient).toHaveBeenCalledWith({ remember: false });
    expect(login).toHaveBeenCalledWith({ ...input, remember: false }, ctx, db);
    mfaStep.mockResolvedValue("challenge");
    fetchSessionState.mockResolvedValue(state("moderator"));
    expect(await adminLogin(input, ctx)).toEqual({ ok: true, data: { mfa: "challenge" } });
    expect(signOut).not.toHaveBeenCalled();
  });

  it("passes on login failures such as RATE_LIMITED or SUSPENDED", async () => {
    const limited = { ok: false, error: { code: "RATE_LIMITED", retryAfterSec: 600 } };
    login.mockResolvedValue(limited);
    expect(await adminLogin(input, ctx)).toBe(limited);
    expect(fetchSessionState).not.toHaveBeenCalled();
  });

  it("ends the session and returns FORBIDDEN for a non-staff account", async () => {
    fetchSessionState.mockResolvedValue(state("user"));
    expect(await adminLogin(input, ctx)).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(mfaStep).not.toHaveBeenCalled();
  });

  it("refuses a deactivated staff account or an unreadable state", async () => {
    for (const s of [state("admin", "deactivated"), null]) {
      fetchSessionState.mockResolvedValue(s);
      expect(await adminLogin(input, ctx)).toMatchObject({ error: { code: "FORBIDDEN" } });
    }
  });
});
