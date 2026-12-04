import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
  SITE_URL: "http://localhost:3000",
  ID_HMAC_PEPPER: "p1",
  PHONE_HMAC_PEPPER: "p2",
  IP_HASH_SALT: "salt",
  CRON_SECRET: "cron",
  REAUTH_SECRET: "reauth",
};

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllEnvs());

describe("instrumentation register() (AC-M0-05 boot check)", () => {
  it("throws at boot when a required variable is missing", async () => {
    for (const [k, v] of Object.entries(valid)) vi.stubEnv(k, v);
    vi.stubEnv("CRON_SECRET", "");
    const { register } = await import("@/instrumentation");
    expect(() => register()).toThrow(/CRON_SECRET/);
  });

  it("passes when the env is valid", async () => {
    for (const [k, v] of Object.entries(valid)) vi.stubEnv(k, v);
    const { register } = await import("@/instrumentation");
    expect(() => register()).not.toThrow();
  });
});
