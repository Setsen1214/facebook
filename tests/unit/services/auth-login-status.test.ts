import { beforeEach, describe, expect, it, vi } from "vitest";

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

describe("auth-login.service: account status (AC-M1-20a, decision 3)", () => {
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

  it("signs out and returns SUSPENDED for sanctioned, suspended or banned accounts", async () => {
    fetchSessionState.mockResolvedValue({ sanctioned: true });
    expect(await login(input, ctx)).toMatchObject({ error: { code: "SUSPENDED" } });
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    for (const status of ["suspended", "banned"]) {
      fetchSessionState.mockResolvedValue({ sanctioned: false });
      fetchSessionProfile.mockResolvedValue({ space: "main", role: "user", status });
      expect(await login(input, ctx)).toMatchObject({ error: { code: "SUSPENDED" } });
    }
  });

  it("keeps a restricted session for deactivated accounts and sends them to the deletion page", async () => {
    fetchSessionProfile.mockResolvedValue({ space: "main", role: "user", status: "deactivated" });
    expect(await login(input, ctx)).toEqual({ ok: true, data: { redirectTo: "/settings/deletion" } });
    expect(signOut).not.toHaveBeenCalled();
    expect(clearLimit).toHaveBeenCalledWith("login_fail_email", "em(bat@example.mn)");
  });

  it("refuses a banned deactivated account: no restricted session (decision 3)", async () => {
    fetchSessionProfile.mockResolvedValue({ space: "main", role: "user", status: "deactivated" });
    fetchSessionState.mockResolvedValue({ sanctioned: true });
    expect(await login(input, ctx)).toMatchObject({ error: { code: "SUSPENDED" } });
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    fetchSessionState.mockResolvedValue(null);
    expect(await login(input, ctx)).toMatchObject({ error: { code: "SUSPENDED" } });
  });
});
