import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/parent-dashboard.service");

const T = "22222222-2222-4222-8222-222222222222";
const B = "33333333-3333-4333-8333-333333333333";
const link = (status: string) => ({ id: `l-${status}`, teen_id: T, parent_id: "p", status, approved_at: null, expires_at: "x", created_at: "y" });
const overview = {
  teen_id: T, display_name: "Туяа", approved: true,
  friends: [{ user_id: B, display_name: "Бат" }],
  groups: [{ id: "g", name: "Шатар", kind: "hobby", status: "active" }],
  settings: { friend_requests_allowed: true, group_join_allowed: true, dm_allowed: false },
};

// T-M5-21 (AC-M5-14, AC-M5-15): friends, groups, settings only; no message access.
describe("parent-dashboard.service", () => {
  beforeEach(() => f.reset());

  it("builds one overview per approved link", async () => {
    f.on("parent_links", { data: [link("approved"), link("revoked")] }).on("rpc:parent_overview", { data: overview });
    const r = await svc.parentDashboard();
    expect(r).toMatchObject({ ok: true, data: { teens: [{ teenId: T, linkId: "l-approved", friends: [{ userId: B, displayName: "Бат" }], settings: { dmAllowed: false } }] } });
    expect(f.argsOf("rpc:parent_overview", "args")).toEqual([[{ p_teen: T }]]);
  });

  it("maps a refused overview; removes a friend for the teen", async () => {
    f.on("parent_links", { data: [link("approved")] }).on("rpc:parent_overview", { error: { message: "not_allowed", code: "42501" } });
    expect(code(await svc.parentDashboard())).toBe("FORBIDDEN");
    await svc.parentRemoveFriend(T, B);
    expect(f.argsOf("rpc:teen_remove_friend", "args")[0]).toEqual([{ p_other: B, p_teen: T }]);
  });

  it("never touches messages, conversations or teen posts", () => {
    const src = readFileSync("src/server/services/parent-dashboard.service.ts", "utf8").replace(/\/\/.*$/gm, "");
    expect(src).not.toMatch(/"messages"|"conversations"|teen_posts|teen_comments|service-client/);
  });
});
