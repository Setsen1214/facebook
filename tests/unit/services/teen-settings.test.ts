import { beforeEach, describe, expect, it, vi } from "vitest";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/teen-settings.service");

const UID = "11111111-1111-4111-8111-111111111111";
const T = "22222222-2222-4222-8222-222222222222";
const row = { friend_requests_allowed: true, group_join_allowed: false, dm_allowed: true };

// T-M5-21 (AC-M5-14): parents change all; the teen may only tighten.
describe("teen-settings.service", () => {
  beforeEach(() => f.reset());

  it("reads the caller's own settings by default", async () => {
    f.on("teen_settings", { data: row });
    expect(await svc.teenSettings()).toEqual({ ok: true, data: { friendRequestsAllowed: true, groupJoinAllowed: false, dmAllowed: true } });
    expect(f.argsOf("teen_settings", "eq")[0]).toEqual(["teen_id", UID]);
    f.on("teen_settings", { data: null });
    expect(code(await svc.teenSettings(T))).toBe("NOT_FOUND");
  });

  it("passes only the changed values; undefined keeps the current one", async () => {
    f.on("rpc:update_teen_settings", { data: { ...row, dm_allowed: false } });
    expect(await svc.updateTeenSettings({ teenId: T, dmAllowed: false })).toMatchObject({ ok: true, data: { dmAllowed: false } });
    expect(f.argsOf("rpc:update_teen_settings", "args")[0]).toEqual([{ p_teen: T, p_friend_requests: undefined, p_group_join: undefined, p_dm: false }]);
  });

  it("a teen loosening a setting is FORBIDDEN with the only_tighten message", async () => {
    f.on("rpc:update_teen_settings", { error: { message: "only_tighten", code: "42501" } });
    const r = await svc.updateTeenSettings({ teenId: UID, dmAllowed: true });
    expect(code(r)).toBe("FORBIDDEN");
    expect(!r.ok && r.error.fields?.form).toMatch(/эцэг эх/);
  });
});
