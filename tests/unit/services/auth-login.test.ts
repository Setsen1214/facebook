import { beforeEach, describe, expect, it, vi } from "vitest";
import { authErrors } from "@/lib/i18n/copy/auth";

vi.mock("server-only", () => ({}));
const peekLimit = vi.fn();
const checkLimit = vi.fn();
const clearLimit = vi.fn();
vi.mock("@/server/services/rate-limit.service", () => ({
  peekLimit: (...a: unknown[]) => peekLimit(...a),
  checkLimit: (...a: unknown[]) => checkLimit(...a),
  clearLimit: (...a: unknown[]) => clearLimit(...a),
  subjects: { ip: (v: string) => `ip(${v})`, email: (v: string) => `em(${v})` },
  rateLimited: (d: { retryAfterSec: number }) => ({ ok: false, error: { code: "RATE_LIMITED", retryAfterSec: d.retryAfterSec } }),
}));
const signInWithPassword = vi.fn();
const signOut = vi.fn();
const rpc = vi.fn();
const getServerClient = vi.fn();
vi.mock("@/server/db/server-client", () => ({ getServerClient: (...a: unknown[]) => getServerClient(...a) }));
const fetchSessionProfile = vi.fn();
const fetchSessionState = vi.fn();
vi.mock("@/server/db/queries/profiles", () => ({
  fetchSessionProfile: (...a: unknown[]) => fetchSessionProfile(...a),
  fetchSessionState: (...a: unknown[]) => fetchSessionState(...a),
}));

const { login } = await import("@/server/services/auth-login.service");

const open = { allowed: true, remaining: 5, retryAfterSec: 0 };
const input = { email: "bat@example.mn", password: "abc12345", remember: true };
const ctx = { ip: "9.9.9.9" };

describe("auth-login.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    peekLimit.mockResolvedValue(open);
    checkLimit.mockResolvedValue({ allowed: true, remaining: 3, retryAfterSec: 0 });
    getServerClient.mockResolvedValue({ auth: { signInWithPassword, signOut }, rpc });
    signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
    fetchSessionProfile.mockResolvedValue({ space: "main", role: "user", status: "active" });
    fetchSessionState.mockResolvedValue({ sanctioned: false });
    rpc.mockResolvedValue({ error: null });
  });

  it("logs in, clears the email counter, touches login and redirects by space (AC-M1-06)", async () => {
    expect(await login(input, ctx)).toEqual({ ok: true, data: { redirectTo: "/feed" } });
    expect(getServerClient).toHaveBeenCalledWith({ remember: true });
    expect(clearLimit).toHaveBeenCalledWith("login_fail_email", "em(bat@example.mn)");
    expect(rpc).toHaveBeenCalledWith("touch_login");
  });

  it("redirects teens and staff", async () => {
    fetchSessionProfile.mockResolvedValue({ space: "teen", role: "user", status: "active" });
    expect(await login(input, ctx)).toMatchObject({ data: { redirectTo: "/teen" } });
    fetchSessionProfile.mockResolvedValue({ space: "main", role: "moderator", status: "active" });
    expect(await login(input, ctx)).toMatchObject({ data: { redirectTo: "/admin" } });
  });

  it("blocks a locked email or IP even with the correct password (AC-M1-07)", async () => {
    peekLimit.mockImplementation(async (scope: string) =>
      scope === "login_fail_ip" ? { allowed: false, remaining: 0, retryAfterSec: 600 } : open,
    );
    const r = await login(input, ctx);
    expect(r).toMatchObject({ ok: false, error: { code: "RATE_LIMITED", retryAfterSec: 600 } });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("counts a failure on both keys and answers generically", async () => {
    signInWithPassword.mockResolvedValue({ data: { user: null }, error: { code: "invalid_credentials", status: 400 } });
    const r = await login(input, ctx);
    expect(r).toMatchObject({ ok: false, error: { code: "UNAUTHENTICATED", fields: { _form: authErrors.loginFailed } } });
    expect(checkLimit).toHaveBeenCalledWith("login_fail_email", "em(bat@example.mn)");
    expect(checkLimit).toHaveBeenCalledWith("login_fail_ip", "ip(9.9.9.9)");
    expect(clearLimit).not.toHaveBeenCalled();
  });

  it("returns RATE_LIMITED when the failure pushes a key over the limit", async () => {
    signInWithPassword.mockResolvedValue({ data: { user: null }, error: { code: "invalid_credentials", status: 400 } });
    checkLimit.mockResolvedValue({ allowed: false, remaining: 0, retryAfterSec: 420 });
    expect(await login(input, ctx)).toMatchObject({ error: { code: "RATE_LIMITED", retryAfterSec: 420 } });
  });

  it("tells an unconfirmed user to confirm without counting a failure (AC-M1-06)", async () => {
    signInWithPassword.mockResolvedValue({ data: { user: null }, error: { code: "email_not_confirmed", status: 400 } });
    const r = await login(input, ctx);
    expect(r).toMatchObject({ error: { code: "UNAUTHENTICATED", fields: { email: authErrors.emailNotConfirmed } } });
    expect(checkLimit).not.toHaveBeenCalled();
  });
});
