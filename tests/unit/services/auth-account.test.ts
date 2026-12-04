import { beforeEach, describe, expect, it, vi } from "vitest";
import { verifyReauth } from "@/lib/reauth";

vi.mock("server-only", () => ({}));
const KEY = "test-salt-with-at-least-16-chars";
vi.mock("@/config/env", () => ({ getEnv: () => ({ REAUTH_SECRET: KEY }) }));
const verifyPassword = vi.fn();
vi.mock("@/server/services/auth-password.service", () => ({ verifyPassword: (...a: unknown[]) => verifyPassword(...a) }));
const getUser = vi.fn();
const rpc = vi.fn();
const row = vi.fn();
const db = {
  auth: { getUser },
  rpc,
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: row }) }) }),
};
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => db }));

const svc = await import("@/server/services/auth-account.service");
const wrong = { ok: false, error: { code: "UNAUTHENTICATED", fields: { password: "x" } } };

describe("auth-account.service (AC-M1-20)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockResolvedValue({ data: { user: { id: "u1", email: "bat@example.mn" } } });
    verifyPassword.mockResolvedValue(null);
  });

  it("deleteAccount needs a session and the right password, and deactivates nothing otherwise", async () => {
    getUser.mockResolvedValueOnce({ data: { user: null } });
    expect(await svc.deleteAccount({ password: "p" })).toMatchObject({ error: { code: "UNAUTHENTICATED" } });
    verifyPassword.mockResolvedValueOnce(wrong);
    expect(await svc.deleteAccount({ password: "bad" })).toBe(wrong);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("deleteAccount deactivates and returns the anonymization date", async () => {
    rpc.mockResolvedValue({ data: "2027-01-02T03:04:05+00:00", error: null });
    expect(await svc.deleteAccount({ password: "good" })).toEqual({ ok: true, data: { anonymizeBy: "2027-01-02T03:04:05.000Z" } });
    expect(rpc).toHaveBeenCalledWith("request_account_deletion");
    expect(verifyPassword).toHaveBeenCalledWith("bat@example.mn", "good", "password");
  });

  it("deleteAccount maps a non-active account to FORBIDDEN", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
    expect(await svc.deleteAccount({ password: "good" })).toMatchObject({ error: { code: "FORBIDDEN" } });
  });

  it("cancelDeletion returns {} or NOT_FOUND when nothing is open", async () => {
    rpc.mockResolvedValueOnce({ error: null });
    expect(await svc.cancelDeletion()).toEqual({ ok: true, data: {} });
    rpc.mockResolvedValueOnce({ error: { code: "P0002" } });
    expect(await svc.cancelDeletion()).toMatchObject({ error: { code: "NOT_FOUND" } });
    expect(rpc).toHaveBeenCalledWith("cancel_account_deletion");
  });

  it("deletionStatus shows the open request with a date 30 days later, else null", async () => {
    row.mockResolvedValueOnce({ data: { requested_at: "2026-12-01T00:00:00.000Z", cancelled_at: null, anonymized_at: null } });
    expect(await svc.deletionStatus()).toEqual({ requestedAt: "2026-12-01T00:00:00.000Z", anonymizeBy: "2026-12-31T00:00:00.000Z" });
    row.mockResolvedValueOnce({ data: { requested_at: "2026-12-01T00:00:00Z", cancelled_at: "2026-12-02T00:00:00Z", anonymized_at: null } });
    expect(await svc.deletionStatus()).toBeNull();
  });

  it("reauthenticate returns a token bound to the user for 10 minutes", async () => {
    const r = await svc.reauthenticate({ password: "good" }, 1_000_000);
    if (!r.ok) throw new Error("expected ok");
    expect(verifyReauth(r.data.token, "u1", 1_000_000 + 599, KEY)).toBe(true);
    expect(verifyReauth(r.data.token, "u1", 1_000_000 + 601, KEY)).toBe(false);
    expect(verifyReauth(r.data.token, "u2", 1_000_000, KEY)).toBe(false);
    verifyPassword.mockResolvedValueOnce(wrong);
    expect(await svc.reauthenticate({ password: "bad" }, 1)).toBe(wrong);
  });
});
