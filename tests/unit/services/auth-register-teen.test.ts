import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authErrors } from "@/lib/i18n/copy/auth";
import type { RegisterInput } from "@/server/validators/auth.schema";

vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({ getEnv: () => ({ SITE_URL: "http://localhost:3100", TEEN_SIGNUP_CAP: 50 }) }));
vi.mock("@/server/services/rate-limit.service", () => ({
  checkLimit: async () => ({ allowed: true, remaining: 4, retryAfterSec: 0 }),
  subjects: { ip: (ip: string) => ip },
  rateLimited: () => ({ ok: false }),
}));
vi.mock("@/server/services/flags.service", () => ({ isFeatureOn: async () => true }));
const signUp = vi.fn();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => ({ auth: { signUp } }) }));
const rpc = vi.fn();
vi.mock("@/server/db/service-client", () => ({ getServiceClient: () => ({ rpc }) }));

const { register } = await import("@/server/services/auth-register.service");

const NOW = new Date("2026-12-03T04:00:00Z");
const input = (birthdate: string): RegisterInput => ({
  email: "tuya@example.mn", password: "abc12345", confirmPassword: "abc12345", displayName: "Туяа", birthdate,
  consents: { terms: true, privacy: true, crossBorder: true },
});
const ctx = { ip: "1.2.3.4", now: NOW };
const open = (free: boolean[]) => {
  const queue = [...free];
  rpc.mockImplementation(async (fn: string) => (fn === "teen_signup_open" ? { data: queue.shift() ?? false, error: null } : { data: 50, error: null }));
};

// T-M5-23 (AC-M5-02, AC-M5-16, AC-M1-04): flag on registers a teen; cap waiting message.
describe("auth-register teen path", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signUp.mockResolvedValue({ data: {}, error: null });
  });

  it("registers a 13-15 year old with the flag on and syncs the cap from env", async () => {
    open([true]);
    expect(await register(input("2012-01-01"), ctx)).toEqual({ ok: true, data: { next: "verify-email" } });
    expect(rpc).toHaveBeenCalledWith("set_teen_signup_cap", { p_cap: 50 });
    expect(signUp.mock.calls[0]?.[0].options.data).not.toHaveProperty("space");
  });

  it("past the cap: waiting message and no signUp", async () => {
    open([false]);
    const r = await register(input("2012-01-01"), ctx);
    expect(r).toMatchObject({ ok: false, error: { code: "CONFLICT", fields: { birthdate: authErrors.teenCapReached } } });
    expect(signUp).not.toHaveBeenCalled();
  });

  it("a cap filled during signUp (trigger refusal) also shows the waiting message", async () => {
    open([true, false]);
    signUp.mockResolvedValue({ data: {}, error: { code: "unexpected_failure", status: 500 } });
    expect(await register(input("2012-01-01"), ctx)).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
  });

  it("adults never touch the cap", async () => {
    open([]);
    expect((await register(input("2000-01-01"), ctx)).ok).toBe(true);
    expect(rpc).not.toHaveBeenCalled();
    expect(readFileSync("src/server/services/auth-register.service.ts", "utf8")).not.toMatch(/service-client/);
  });
});
