import { beforeEach, describe, expect, it, vi } from "vitest";
import { createInviteSchema } from "@/server/validators/invites.schema";
import { fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({ getEnv: () => ({ SITE_URL: "https://bodit.example/" }) }));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/invites.service");

// T-M6-04 (AC-M6-01, AC-M6-02): invite links come from the DB; limits and checks map to
// Mongolian form errors; the list shows each link with its joined count.
describe("invites.service", () => {
  beforeEach(() => f.reset());

  it("takes no input; FormData action ids are stripped", () => {
    expect(createInviteSchema.parse({ $ACTION_ID_x: "1" })).toEqual({});
  });

  it("creates a link and returns its full URL", async () => {
    f.on("rpc:create_invite", { data: "invite-abc123def4" });
    expect(await svc.createInvite()).toEqual({
      ok: true, data: { code: "invite-abc123def4", url: "https://bodit.example/?ref=invite-abc123def4" },
    });
  });

  it("maps the DB refusals", async () => {
    for (const [msg, code] of [["invite_limit", "CONFLICT"], ["not_verified", "NOT_VERIFIED"], ["not_allowed", "FORBIDDEN"], ["boom", "INTERNAL"]] as const) {
      f.reset();
      f.on("rpc:create_invite", { error: { message: msg } });
      const r = await svc.createInvite();
      expect(r.ok ? null : r.error.code, msg).toBe(code);
    }
  });

  it("lists links with joined counts and the total", async () => {
    f.on("invite_stats", { data: [
      { id: "1", code: "invite-aaaaaaaaaa", created_at: "2026-12-01T00:00:00Z", joined: 3 },
      { id: "2", code: "invite-bbbbbbbbbb", created_at: "2026-12-02T00:00:00Z", joined: null },
    ] });
    const r = await svc.myInvites();
    expect(r.ok && r.data.joinedTotal).toBe(3);
    expect(r.ok && r.data.max).toBe(5);
    expect(r.ok && r.data.links[1]).toMatchObject({ joined: 0, url: "https://bodit.example/?ref=invite-bbbbbbbbbb" });
  });

  it("signed-out callers are refused", async () => {
    f.signOut();
    const r = await svc.myInvites();
    expect(r.ok ? null : r.error.code).toBe("UNAUTHENTICATED");
  });
});
