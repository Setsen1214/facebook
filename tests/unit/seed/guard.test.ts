import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { checkSeedAllowed, CONFIRM_VAR } from "../../../supabase/seed/lib/guard";
import { DEMO_DOMAIN, demoEmail, unusablePassword } from "../../../supabase/seed/lib/client";
import { patternPng } from "../../../supabase/seed/lib/images";
import { ADULT_NAMES, rng, sample } from "../../../supabase/seed/lib/text-mn";

// Demo seed library (AC-M6-18, AC-M6-19, AC-M6-21).
const base = { NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", SUPABASE_SERVICE_ROLE_KEY: "k" };

describe("seed guard", () => {
  it("runs locally without flags", () => {
    expect(checkSeedAllowed({ ...base, NODE_ENV: "development" }, [])).toEqual({ ok: true });
    expect(checkSeedAllowed(base, [])).toEqual({ ok: true });
  });

  it("needs the service-role env", () => {
    expect(checkSeedAllowed({}, [])).toMatchObject({ ok: false, reason: expect.stringContaining("SUPABASE_SERVICE_ROLE_KEY") });
  });

  it("runs on localhost and 127.0.0.1 only, whatever NODE_ENV says", () => {
    expect(checkSeedAllowed({ ...base, NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321", NODE_ENV: "production" }, [])).toEqual({ ok: true });
    for (const url of ["https://abcd1234.supabase.co", "http://10.0.0.5:54321", "http://localhost.evil.test", "not a url"]) {
      expect(checkSeedAllowed({ ...base, NEXT_PUBLIC_SUPABASE_URL: url }, []), url).toMatchObject({ ok: false });
    }
  });

  it("allows a remote host only with --force and SEED_CONFIRM equal to its project ref (review M5)", () => {
    const remote = { ...base, NEXT_PUBLIC_SUPABASE_URL: "https://abcd1234.supabase.co" };
    expect(checkSeedAllowed(remote, ["--force"])).toMatchObject({ ok: false });
    expect(checkSeedAllowed({ ...remote, [CONFIRM_VAR]: "yes-demo-data" }, ["--force"])).toMatchObject({ ok: false });
    expect(checkSeedAllowed({ ...remote, [CONFIRM_VAR]: "other-ref" }, ["--force"])).toMatchObject({ ok: false });
    expect(checkSeedAllowed({ ...remote, [CONFIRM_VAR]: "abcd1234" }, [])).toMatchObject({ ok: false });
    expect(checkSeedAllowed({ ...remote, [CONFIRM_VAR]: "abcd1234" }, ["--force"])).toEqual({ ok: true });
  });

  it("the teen step never touches the global teen flag", () => {
    const src = readFileSync("supabase/seed/steps/teen-users.ts", "utf8");
    expect(src).not.toMatch(/feature_flags/);
    expect(src).toMatch(/seed_allow_teen/);
  });
});

describe("demo accounts", () => {
  it("use @demo.invalid emails and random unusable passwords", () => {
    expect(demoEmail("u01")).toBe("demo-u01@demo.invalid");
    expect(demoEmail("x").endsWith(DEMO_DOMAIN)).toBe(true);
    const a = unusablePassword(), b = unusablePassword();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThan(40);
  });
});

describe("generated images", () => {
  it("are valid RGB PNGs, different per seed, no external data", () => {
    const png = patternPng(3, 32);
    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(png.readUInt32BE(16)).toBe(32);
    const idat = png.indexOf("IDAT");
    const len = png.readUInt32BE(idat - 4);
    expect(inflateSync(png.subarray(idat + 4, idat + 4 + len)).length).toBe((32 * 3 + 1) * 32);
    expect(patternPng(4, 32).equals(png)).toBe(false);
  });
});

describe("text bank", () => {
  it("is Mongolian Cyrillic and deterministic", () => {
    expect(ADULT_NAMES).toHaveLength(30);
    expect(ADULT_NAMES.every((n) => /^[А-ЯӨҮЁ][а-яөүё-]+(-[А-ЯӨҮЁ][а-яөүё]+)? [А-ЯӨҮЁ]\.$/.test(n))).toBe(true);
    expect(sample(rng(1), [1, 2, 3, 4], 4)).toEqual(sample(rng(1), [1, 2, 3, 4], 4));
  });
});
