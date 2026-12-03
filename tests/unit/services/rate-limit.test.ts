import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const rpc = vi.fn();
const eq = vi.fn(async () => ({ error: null }));
const from = vi.fn(() => ({ delete: () => ({ eq }) }));
vi.mock("@/server/db/service-client", () => ({ getServiceClient: () => ({ rpc, from }) }));
vi.mock("@/config/env", () => ({ getEnv: () => ({ IP_HASH_SALT: "s".repeat(32) }) }));

const svc = await import("@/server/services/rate-limit.service");

describe("rate-limit.service (AC-M0-07)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls check_rate_limit with the scope's window and max", async () => {
    rpc.mockResolvedValue({ data: { allowed: true, remaining: 4, retry_after_sec: 0 }, error: null });
    const d = await svc.checkLimit("register", "abc");
    expect(rpc).toHaveBeenCalledWith("check_rate_limit", { scope: "register", subject: "abc", window_sec: 3600, max: 5 });
    expect(d).toEqual({ allowed: true, remaining: 4, retryAfterSec: 0 });
  });

  it("peeks without counting", async () => {
    rpc.mockResolvedValue({ data: { allowed: false, remaining: 0, retry_after_sec: 120 }, error: null });
    const d = await svc.peekLimit("login_fail_email", "h");
    expect(rpc.mock.calls[0]?.[0]).toBe("peek_rate_limit");
    expect(d).toEqual({ allowed: false, remaining: 0, retryAfterSec: 120 });
  });

  it("uses a passed request-scoped client instead of the service client", async () => {
    const own = { rpc: vi.fn(async () => ({ data: { allowed: true, remaining: 9, retry_after_sec: 0 }, error: null })) };
    await svc.checkLimit("report", "ignored-by-db", own as never);
    expect(own.rpc).toHaveBeenCalledOnce();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("throws on a DB error without leaking it", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "secret detail" } });
    await expect(svc.checkLimit("post", "u")).rejects.toThrow("rate limit check_rate_limit failed");
  });

  it("fails closed on an unexpected payload", () => {
    expect(svc.toDecision(null)).toEqual({ allowed: false, remaining: 0, retryAfterSec: 60 });
    expect(svc.toDecision({ allowed: "yes" }).allowed).toBe(false);
  });

  it("clears one subject's counters", async () => {
    await svc.clearLimit("login_fail_email", "h1");
    expect(from).toHaveBeenCalledWith("rate_limits");
    expect(eq).toHaveBeenCalledWith("key", "login_fail_email:h1");
  });

  it("hashes anonymous subjects; raw values never appear", () => {
    const ip = svc.subjects.ip("203.0.113.9");
    const email = svc.subjects.email("A@b.mn");
    expect(ip).toMatch(/^[0-9a-f]{64}$/);
    expect(ip).not.toContain("203");
    expect(email).toBe(svc.subjects.email("a@b.mn"));
  });

  it("maps a denial to RATE_LIMITED with retryAfterSec", () => {
    const r = svc.rateLimited({ allowed: false, remaining: 0, retryAfterSec: 42 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatchObject({ code: "RATE_LIMITED", retryAfterSec: 42 });
  });

  it("defines the spec limits", () => {
    expect(svc.LIMITS.login_fail_email).toEqual({ windowSec: 900, max: 5 });
    expect(svc.LIMITS.export).toEqual({ windowSec: 86400, max: 3 });
  });
});
