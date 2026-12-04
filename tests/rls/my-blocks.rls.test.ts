import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anon } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { block, dropAll, socialUsers } from "./harness/social";

// my_blocks() / my_mutes() (orchestrator decision, /settings/privacy): each caller sees
// only their own block and mute lists, with handle, display name and avatar path. No
// caller can list another user's blocks or mutes; anon cannot call the functions.
let a: FreshUser, b: FreshUser, c: FreshUser;

beforeAll(async () => {
  [a, b, c] = await socialUsers("mba", "mbb", "mbc");
  await block(a, b.id);
  expect((await a.db.from("mutes").insert({ muter_id: a.id, muted_id: c.id })).error).toBeNull();
});
afterAll(() => dropAll([a, b, c]));

describe("my_blocks / my_mutes", () => {
  it("returns the caller's own blocked user, even though profiles RLS hides them", async () => {
    const { data, error } = await a.db.rpc("my_blocks");
    expect(error).toBeNull();
    expect(data?.map((r) => r.user_id)).toEqual([b.id]);
    expect(Object.keys(data?.[0] ?? {}).sort()).toEqual(["avatar_path", "created_at", "display_name", "handle", "user_id"]);
  });

  it("returns the caller's own muted user", async () => {
    expect((await a.db.rpc("my_mutes")).data?.map((r) => r.user_id)).toEqual([c.id]);
  });

  it("the blocked user and a third user cannot list anyone else's blocks or mutes", async () => {
    for (const u of [b, c]) {
      expect((await u.db.rpc("my_blocks")).data).toEqual([]);
      expect((await u.db.rpc("my_mutes")).data).toEqual([]);
    }
  });

  it("anon cannot call the functions", async () => {
    expect((await anon().rpc("my_blocks")).error?.code).toBe("42501");
    expect((await anon().rpc("my_mutes")).error?.code).toBe("42501");
  });
});
