import { beforeEach, describe, expect, it, vi } from "vitest";
import { authErrors } from "@/lib/i18n/copy/auth";
import type { RegisterInput } from "@/server/validators/auth.schema";

vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({ getEnv: () => ({ SITE_URL: "http://localhost:3100" }) }));
const checkLimit = vi.fn();
vi.mock("@/server/services/rate-limit.service", () => ({
  checkLimit: (...a: unknown[]) => checkLimit(...a),
  subjects: { ip: (ip: string) => `hash(${ip})` },
  rateLimited: (d: { retryAfterSec: number }) => ({ ok: false, error: { code: "RATE_LIMITED", retryAfterSec: d.retryAfterSec } }),
}));
const isFeatureOn = vi.fn();
vi.mock("@/server/services/flags.service", () => ({ isFeatureOn: (...a: unknown[]) => isFeatureOn(...a) }));
vi.mock("@/server/services/cron-teen-cap.service", () => ({ teenSignupOpen: async () => true }));
const signUp = vi.fn();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => ({ auth: { signUp } }) }));

const { register, signupMetadata } = await import("@/server/services/auth-register.service");

const NOW = new Date("2026-12-03T04:00:00Z"); // 12:00 in Ulaanbaatar
const input = (birthdate: string): RegisterInput => ({
  email: "bat@example.mn",
  password: "abc12345",
  confirmPassword: "abc12345",
  displayName: "Бат",
  birthdate,
  consents: { terms: true, privacy: true, crossBorder: true },
});
const ctx = { ip: "1.2.3.4", now: NOW };

describe("auth-register.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    checkLimit.mockResolvedValue({ allowed: true, remaining: 4, retryAfterSec: 0 });
    isFeatureOn.mockResolvedValue(false);
    signUp.mockResolvedValue({ data: {}, error: null });
  });

  it("signs up a 16+ user with metadata and consent versions (AC-M1-01)", async () => {
    const r = await register(input("2010-12-03"), { ...ctx, refSource: "qr-ub" });
    expect(r).toEqual({ ok: true, data: { next: "verify-email" } });
    expect(checkLimit).toHaveBeenCalledWith("register", "hash(1.2.3.4)");
    const arg = signUp.mock.calls[0]?.[0];
    expect(arg.options.data).toMatchObject({ display_name: "Бат", birthdate: "2010-12-03", ref_source: "qr-ub" });
    expect(Object.keys(arg.options.data.consents)).toEqual(["terms", "privacy", "cross_border"]);
    expect(arg.options.data).not.toHaveProperty("role");
  });

  it("rejects under 13 on the Ulaanbaatar boundary day and creates nothing (AC-M1-03)", async () => {
    const r = await register(input("2013-12-04"), ctx);
    expect(r).toMatchObject({ ok: false, error: { code: "AGE_RESTRICTED", fields: { birthdate: authErrors.underAge } } });
    expect(signUp).not.toHaveBeenCalled();
    isFeatureOn.mockResolvedValue(true);
    expect((await register(input("2013-12-03"), ctx)).ok).toBe(true);
  });

  it("rejects 13-15 while teen_space is off, allows when on (AC-M1-04)", async () => {
    const off = await register(input("2012-01-01"), ctx);
    expect(off).toMatchObject({ ok: false, error: { code: "AGE_RESTRICTED", fields: { birthdate: authErrors.teenComingSoon } } });
    expect(signUp).not.toHaveBeenCalled();
    isFeatureOn.mockResolvedValue(true);
    expect((await register(input("2012-01-01"), ctx)).ok).toBe(true);
  });

  it("returns RATE_LIMITED before anything else (AC-M1-21)", async () => {
    checkLimit.mockResolvedValue({ allowed: false, remaining: 0, retryAfterSec: 900 });
    const r = await register(input("2000-01-01"), ctx);
    expect(r).toMatchObject({ ok: false, error: { code: "RATE_LIMITED", retryAfterSec: 900 } });
    expect(signUp).not.toHaveBeenCalled();
  });

  it("answers identically for an existing email", async () => {
    signUp.mockResolvedValue({ data: {}, error: { code: "user_already_exists", status: 422 } });
    expect(await register(input("2000-01-01"), ctx)).toEqual({ ok: true, data: { next: "verify-email" } });
  });

  it("maps GoTrue weak_password to a password field error (review N1)", async () => {
    signUp.mockResolvedValue({ data: {}, error: { code: "weak_password", status: 422, reasons: ["length"] } });
    const r = await register(input("2000-01-01"), ctx);
    expect(r).toMatchObject({ ok: false, error: { code: "VALIDATION", fields: { password: authErrors.passwordShort } } });
  });

  it("maps other auth errors to INTERNAL without leaking them", async () => {
    signUp.mockResolvedValue({ data: {}, error: { code: "unexpected", status: 500, message: "db detail" } });
    const r = await register(input("2000-01-01"), ctx);
    expect(r).toMatchObject({ ok: false, error: { code: "INTERNAL" } });
    expect(JSON.stringify(r)).not.toContain("db detail");
  });

  it("drops a malformed ref source", () => {
    expect(signupMetadata(input("2000-01-01"), "BAD!")).not.toHaveProperty("ref_source");
  });
});
