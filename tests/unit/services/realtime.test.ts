import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const UID = "11111111-1111-4111-8111-111111111111";
const ACCESS = "access.jwt.value";
const REFRESH = "refresh-token-value";
const session = { access_token: ACCESS, refresh_token: REFRESH, expires_at: 1_900_000_000, user: { id: UID, email: "a@example.test" } };
const getSession = vi.fn();
const db = { auth: { getSession, getClaims: async () => ({ data: { claims: { sub: UID } } }) } };
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => db }));
const log = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
vi.mock("@/lib/logger", () => ({ logger: log }));
const svc = await import("@/server/services/realtime.service");

// Realtime token (orchestrator check, AC-M2-17, AC-M2-23): the action hands the browser
// only the caller's own access token. The refresh token and the session never leave the
// server, and nothing about the token is logged.
describe("realtime.service", () => {
  beforeEach(() => {
    getSession.mockReset().mockResolvedValue({ data: { session } });
    Object.values(log).forEach((fn) => fn.mockReset());
  });

  it("returns exactly uid, access token and expiry", async () => {
    const res = await svc.realtimeAuth();
    expect(res).toEqual({ ok: true, data: { uid: UID, token: ACCESS, expiresAt: 1_900_000_000 } });
    const text = JSON.stringify(res);
    expect(text).not.toContain(REFRESH);
    expect(text).not.toContain("refresh");
    expect(text).not.toContain("a@example.test");
  });

  it("never logs the token", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    await svc.realtimeAuth();
    getSession.mockResolvedValue({ data: { session: null } });
    expect(await svc.realtimeAuth()).toMatchObject({ ok: false, error: { code: "UNAUTHENTICATED" } });
    for (const fn of [...Object.values(log), ...spies]) {
      for (const call of fn.mock.calls) expect(JSON.stringify(call)).not.toMatch(/access\.jwt|refresh-token/);
    }
    spies.forEach((s) => s.mockRestore());
  });
});
