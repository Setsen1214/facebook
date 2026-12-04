import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mfa = { getAuthenticatorAssuranceLevel: vi.fn(), listFactors: vi.fn(), enroll: vi.fn(), unenroll: vi.fn(), challengeAndVerify: vi.fn() };
const getClaims = vi.fn();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => ({ auth: { mfa, getClaims } }) }));
const endAdminSession = vi.fn();
vi.mock("@/server/services/admin-session.service", () => ({ endAdminSession: (...a: unknown[]) => endAdminSession(...a) }));
const fetchSessionState = vi.fn();
vi.mock("@/server/db/queries/profiles", () => ({ fetchSessionState: (...a: unknown[]) => fetchSessionState(...a) }));

const svc = await import("@/server/services/mfa.service");
const FACTOR = "8e5a1c3e-1111-4222-8333-944455556666";
const factors = (verified: boolean) => ({
  data: { totp: verified ? [{ id: FACTOR }] : [], all: [{ id: FACTOR, factor_type: "totp", status: verified ? "verified" : "unverified" }] },
});

// AC-M1-15: forced TOTP for staff, optional for users.
describe("mfa.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getClaims.mockResolvedValue({ data: { claims: { sub: "s1" } } });
    mfa.listFactors.mockResolvedValue(factors(false));
    mfa.enroll.mockResolvedValue({ data: { id: FACTOR, totp: { qr_code: "data:image/svg+xml;x", secret: "ABC", uri: "otpauth://x" } }, error: null });
    mfa.challengeAndVerify.mockResolvedValue({ error: null });
    mfa.unenroll.mockResolvedValue({ error: null });
    fetchSessionState.mockResolvedValue({ role: "user" });
  });

  it("maps assurance levels to enroll, challenge and done", async () => {
    for (const [cur, next, step] of [["aal1", "aal1", "enroll"], ["aal1", "aal2", "challenge"], ["aal2", "aal2", "done"]]) {
      mfa.getAuthenticatorAssuranceLevel.mockResolvedValueOnce({ data: { currentLevel: cur, nextLevel: next } });
      expect(await svc.mfaStep()).toBe(step);
    }
  });

  it("enrolls after removing a stale unverified factor; refuses a second factor", async () => {
    expect(await svc.startEnroll()).toEqual({ ok: true, data: { factorId: FACTOR, qrCode: "data:image/svg+xml;x", secret: "ABC" } });
    expect(mfa.unenroll).toHaveBeenCalledWith({ factorId: FACTOR });
    mfa.listFactors.mockResolvedValue(factors(true));
    expect(await svc.startEnroll()).toMatchObject({ error: { code: "CONFLICT" } });
    getClaims.mockResolvedValue({ data: null });
    expect(await svc.startEnroll()).toMatchObject({ error: { code: "UNAUTHENTICATED" } });
  });

  it("verifies a code and restarts the admin session window", async () => {
    expect(await svc.verifyEnroll({ factorId: FACTOR, code: "123456" })).toEqual({ ok: true, data: {} });
    expect(mfa.challengeAndVerify).toHaveBeenCalledWith({ factorId: FACTOR, code: "123456" });
    expect(endAdminSession).toHaveBeenCalledWith("s1");
  });

  it("answers a wrong code on the code field and keeps the admin session", async () => {
    mfa.listFactors.mockResolvedValue(factors(true));
    mfa.challengeAndVerify.mockResolvedValue({ error: { status: 422, code: "mfa_verification_failed" } });
    expect(await svc.verifyChallenge({ code: "000000" })).toMatchObject({ error: { code: "VALIDATION", fields: { code: expect.any(String) } } });
    expect(endAdminSession).not.toHaveBeenCalled();
    mfa.challengeAndVerify.mockResolvedValue({ error: { status: 429 } });
    expect(await svc.verifyChallenge({ code: "000000" })).toMatchObject({ error: { code: "RATE_LIMITED" } });
  });

  it("challenge without a verified factor is NOT_FOUND", async () => {
    expect(await svc.verifyChallenge({ code: "123456" })).toMatchObject({ error: { code: "NOT_FOUND" } });
  });

  it("lets users turn MFA off at AAL2 but never staff", async () => {
    mfa.listFactors.mockResolvedValue(factors(true));
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({ data: { currentLevel: "aal2", nextLevel: "aal2" } });
    expect(await svc.disableMfa()).toEqual({ ok: true, data: {} });
    fetchSessionState.mockResolvedValue({ role: "moderator" });
    expect(await svc.disableMfa()).toMatchObject({ error: { code: "FORBIDDEN" } });
    fetchSessionState.mockResolvedValue({ role: "user" });
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({ data: { currentLevel: "aal1", nextLevel: "aal2" } });
    expect(await svc.disableMfa()).toMatchObject({ error: { code: "MFA_REQUIRED" } });
  });
});
