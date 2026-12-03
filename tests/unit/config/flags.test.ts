import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db/server-client", () => ({ getServerClient: vi.fn() }));
vi.mock("@/config/env", () => ({ getEnv: () => ({ TEEN_SPACE_ENABLED: true }) }));

const { flagDefault, isFlagName, resolveFlag } = await import("@/config/flags");
const { isFeatureOn, readFlag } = await import("@/server/services/flags.service");

type Res = { data: unknown; error: unknown };

function client(row: Res, rpc: Res = { data: null, error: { code: "x" } }) {
  const query = { select: () => query, eq: () => query, maybeSingle: async () => row };
  return { from: vi.fn(() => query), rpc: vi.fn(async () => rpc) } as never;
}

const denied = { data: null, error: { code: "42501" } };

describe("config/flags (AC-M0-13)", () => {
  it("knows flag names", () => {
    expect(isFlagName("teen_space")).toBe(true);
    expect(isFlagName("other")).toBe(false);
  });

  it("uses the env value as the default", () => {
    expect(flagDefault("teen_space", { TEEN_SPACE_ENABLED: false })).toBe(false);
    expect(flagDefault("teen_space", { TEEN_SPACE_ENABLED: true })).toBe(true);
  });

  it("prefers the DB value and falls back to env when it is null", () => {
    expect(resolveFlag(false, true)).toBe(false);
    expect(resolveFlag(true, false)).toBe(true);
    expect(resolveFlag(null, true)).toBe(true);
    expect(resolveFlag(null, false)).toBe(false);
  });
});

describe("flags.service", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns the stored row for authenticated callers", async () => {
    expect(await readFlag(client({ data: { enabled: false }, error: null }), "teen_space")).toBe(false);
  });

  it("returns null when the row is missing", async () => {
    expect(await readFlag(client({ data: null, error: null }), "teen_space")).toBeNull();
  });

  it("uses is_feature_on when the table is not readable (anon)", async () => {
    expect(await readFlag(client(denied, { data: true, error: null }), "teen_space")).toBe(true);
  });

  it("returns null when nothing can be read", async () => {
    expect(await readFlag(client(denied), "teen_space")).toBeNull();
  });

  it("isFeatureOn: DB value wins over env, env is the fallback", async () => {
    expect(await isFeatureOn("teen_space", client({ data: { enabled: false }, error: null }))).toBe(false);
    expect(await isFeatureOn("teen_space", client({ data: null, error: null }))).toBe(true);
    expect(await isFeatureOn("teen_space", client(denied))).toBe(true);
  });
});
