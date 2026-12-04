import { beforeEach, describe, expect, it, vi } from "vitest";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const follows = await import("@/server/services/follows.service");
const blocks = await import("@/server/services/blocks.service");

const UID = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

// AC-M2-14 (follow), AC-M2-15 (block), AC-M2-16 (mute).
describe("follows and blocks services", () => {
  beforeEach(() => f.reset());

  it("follows another user; following twice is a no-op", async () => {
    expect(await follows.follow(OTHER)).toEqual({ ok: true, data: {} });
    expect(f.argsOf("follows", "insert")[0]).toEqual([{ follower_id: UID, followee_id: OTHER }]);
    f.on("follows", { error: { code: "23505" } });
    expect(code(await follows.follow(OTHER))).toBe("ok");
  });

  it("self-follow is VALIDATION and never reaches the DB", async () => {
    expect(code(await follows.follow(UID))).toBe("VALIDATION");
    expect(code(await blocks.block(UID))).toBe("VALIDATION");
    expect(code(await blocks.mute(UID))).toBe("VALIDATION");
    expect(f.calls).toHaveLength(0);
  });

  it("a teen, blocked or hidden target is FORBIDDEN (RLS); unknown is NOT_FOUND", async () => {
    f.on("follows", { error: { code: "42501" } });
    expect(code(await follows.follow(OTHER))).toBe("FORBIDDEN");
    f.on("follows", { error: { code: "23503" } });
    expect(code(await follows.follow(OTHER))).toBe("NOT_FOUND");
  });

  it("unfollow deletes only the caller's follow", async () => {
    expect(code(await follows.unfollow(OTHER))).toBe("ok");
    expect(f.argsOf("follows", "eq")).toEqual([["follower_id", UID], ["followee_id", OTHER]]);
  });

  it("block and mute insert the caller's own row; repeats are no-ops", async () => {
    expect(code(await blocks.block(OTHER))).toBe("ok");
    expect(f.argsOf("blocks", "insert")[0]).toEqual([{ blocker_id: UID, blocked_id: OTHER }]);
    expect(code(await blocks.mute(OTHER))).toBe("ok");
    expect(f.argsOf("mutes", "insert")[0]).toEqual([{ muter_id: UID, muted_id: OTHER }]);
    f.on("blocks", { error: { code: "23505" } });
    expect(code(await blocks.block(OTHER))).toBe("ok");
  });

  it("unblock and unmute delete the caller's own row", async () => {
    expect(code(await blocks.unblock(OTHER))).toBe("ok");
    expect(f.argsOf("blocks", "eq")).toEqual([["blocker_id", UID], ["blocked_id", OTHER]]);
    expect(code(await blocks.unmute(OTHER))).toBe("ok");
    expect(f.argsOf("mutes", "eq")).toEqual([["muter_id", UID], ["muted_id", OTHER]]);
  });

  it("needs a session", async () => {
    f.signOut();
    expect(code(await follows.follow(OTHER))).toBe("UNAUTHENTICATED");
    expect(code(await blocks.block(OTHER))).toBe("UNAUTHENTICATED");
  });
});
