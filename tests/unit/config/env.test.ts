import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { envSchema, parseEnv } from "@/config/env";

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

describe("parseEnv", () => {
  it("accepts a valid env and applies defaults", () => {
    const env = parseEnv(valid);
    expect(env.TEEN_SIGNUP_CAP).toBe(50);
    expect(env.ID_IMAGE_MAX_AGE_DAYS).toBe(7);
    expect(env.TEEN_SPACE_ENABLED).toBe(false);
  });

  it("parses flags and numbers", () => {
    const env = parseEnv({ ...valid, TEEN_SPACE_ENABLED: "true", TEEN_SIGNUP_CAP: "10" });
    expect(env.TEEN_SPACE_ENABLED).toBe(true);
    expect(env.TEEN_SIGNUP_CAP).toBe(10);
  });

  it("fails with a clear message naming every missing variable", () => {
    const rest: Record<string, string | undefined> = { ...valid };
    delete rest.CRON_SECRET;
    delete rest.ID_HMAC_PEPPER;
    expect(() => parseEnv(rest)).toThrow(/Invalid environment configuration/);
    expect(() => parseEnv(rest)).toThrow(/CRON_SECRET/);
    expect(() => parseEnv(rest)).toThrow(/ID_HMAC_PEPPER/);
  });

  it("requires REAUTH_SECRET (export re-auth cookie key, separate from IP_HASH_SALT)", () => {
    expect(() => parseEnv({ ...valid, REAUTH_SECRET: undefined })).toThrow(/REAUTH_SECRET/);
  });

  it("treats empty strings as missing", () => {
    expect(() => parseEnv({ ...valid, SITE_URL: "" })).toThrow(/SITE_URL/);
  });
});

describe(".env.example", () => {
  const text = readFileSync(".env.example", "utf8");
  const entries = text.split("\n").filter((l) => /^[A-Z_]+=/.test(l));

  it("lists every schema variable", () => {
    const names = entries.map((l) => l.split("=")[0]);
    expect(names.sort()).toEqual(Object.keys(envSchema.shape).sort());
  });

  it("has no values", () => {
    for (const line of entries) expect(line).toMatch(/^[A-Z_]+=$/);
  });
});
