import { beforeEach, describe, expect, it, vi } from "vitest";
import { authErrors } from "@/lib/i18n/copy/auth";

vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({ getEnv: () => ({ SITE_URL: "http://localhost:3100" }) }));
const checkLimit = vi.fn();
const peekLimit = vi.fn();
vi.mock("@/server/services/rate-limit.service", () => ({
  checkLimit: (...a: unknown[]) => checkLimit(...a),
  peekLimit: (...a: unknown[]) => peekLimit(...a),
  subjects: { ip: (v: string) => `ip(${v})`, email: (v: string) => `em(${v})` },
  rateLimited: (d: { retryAfterSec: number }) => ({ ok: false, error: { code: "RATE_LIMITED", retryAfterSec: d.retryAfterSec } }),
}));
const auth = {
  getUser: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  resend: vi.fn(),
};
const check = { signInWithPassword: vi.fn(), signOut: vi.fn() };
vi.mock("@/server/db/server-client", () => ({
  getServerClient: async () => ({ auth }),
  getPasswordCheckClient: () => ({ auth: check }),
}));

const svc = await import("@/server/services/auth-password.service");
const allowed = { allowed: true, remaining: 4, retryAfterSec: 0 };
const ctx = { ip: "5.5.5.5" };

describe("auth-password.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    checkLimit.mockResolvedValue(allowed);
    peekLimit.mockResolvedValue(allowed);
    auth.getUser.mockResolvedValue({ data: { user: { id: "u1", email: "bat@example.mn" } } });
    auth.updateUser.mockResolvedValue({ error: null });
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    auth.resend.mockResolvedValue({ error: null });
    check.signInWithPassword.mockResolvedValue({ error: null });
  });

  it("reset request answers the same for unknown emails and is rate limited (AC-M1-11)", async () => {
    expect(await svc.requestPasswordReset({ email: "a@b.mn" }, ctx)).toEqual({ ok: true, data: {} });
    auth.resetPasswordForEmail.mockResolvedValue({ error: { code: "user_not_found", status: 404 } });
    expect(await svc.requestPasswordReset({ email: "x@b.mn" }, ctx)).toEqual({ ok: true, data: {} });
    expect(checkLimit).toHaveBeenCalledWith("password_reset", "ip(5.5.5.5)");
    checkLimit.mockResolvedValue({ allowed: false, remaining: 0, retryAfterSec: 300 });
    expect(await svc.requestPasswordReset({ email: "a@b.mn" }, ctx)).toMatchObject({ error: { code: "RATE_LIMITED" } });
  });

  it("resend verification always answers the same and is rate limited", async () => {
    auth.resend.mockResolvedValue({ error: { code: "over_email_send_rate_limit", status: 429 } });
    expect(await svc.resendVerification({ email: "a@b.mn" }, ctx)).toEqual({ ok: true, data: {} });
    expect(checkLimit).toHaveBeenCalledWith("resend_verification", "ip(5.5.5.5)");
  });

  it("reset sets the new password and ends every session", async () => {
    expect((await svc.resetPassword({ password: "abc12345", confirmPassword: "abc12345" })).ok).toBe(true);
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "abc12345" });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "global" });
  });

  it("reset without a recovery session is UNAUTHENTICATED", async () => {
    auth.getUser.mockResolvedValue({ data: { user: null } });
    expect(await svc.resetPassword({ password: "abc12345", confirmPassword: "abc12345" })).toMatchObject({ error: { code: "UNAUTHENTICATED" } });
  });

  it("change password needs the current password (AC-M1-12)", async () => {
    check.signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials" } });
    const r = await svc.changePassword({ current: "wrong", next: "abc12345", confirm: "abc12345" });
    expect(r).toMatchObject({ error: { code: "UNAUTHENTICATED", fields: { current: authErrors.loginFailed } } });
    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(checkLimit).toHaveBeenCalledWith("login_fail_email", "em(bat@example.mn)");
  });

  it("change password updates after a correct check, without replacing the session", async () => {
    expect((await svc.changePassword({ current: "old12345", next: "abc12345", confirm: "abc12345" })).ok).toBe(true);
    expect(check.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it("maps weak_password reasons to field messages (review N1)", async () => {
    auth.updateUser.mockResolvedValue({ error: { code: "weak_password", status: 422, reasons: ["characters"] } });
    const c = await svc.changePassword({ current: "old12345", next: "abc12345", confirm: "abc12345" });
    expect(c).toMatchObject({ error: { code: "VALIDATION", fields: { next: authErrors.passwordLetterDigit } } });
    auth.updateUser.mockResolvedValue({ error: { code: "weak_password", status: 422, reasons: ["length"] } });
    const r = await svc.resetPassword({ password: "abc12345", confirmPassword: "abc12345" });
    expect(r).toMatchObject({ error: { code: "VALIDATION", fields: { password: authErrors.passwordShort } } });
  });

  it("change password is blocked while the email key is locked", async () => {
    peekLimit.mockResolvedValue({ allowed: false, remaining: 0, retryAfterSec: 99 });
    expect(await svc.changePassword({ current: "x", next: "abc12345", confirm: "abc12345" })).toMatchObject({ error: { code: "RATE_LIMITED" } });
    expect(check.signInWithPassword).not.toHaveBeenCalled();
  });

  it("change email sends a confirmation and returns pending (AC-M1-12)", async () => {
    const r = await svc.changeEmail({ newEmail: "new@b.mn", password: "abc12345" });
    expect(r).toEqual({ ok: true, data: { pendingConfirmation: true } });
    expect(auth.updateUser.mock.calls[0]?.[0]).toEqual({ email: "new@b.mn" });
  });

  it("logoutEverywhere uses the global scope (AC-M1-10)", async () => {
    await svc.logoutEverywhere();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "global" });
    await svc.logout();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
});
