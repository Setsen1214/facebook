import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, follow, socialUser, socialUsers } from "./harness/social";
import { ensureUser } from "./harness/users";

// follows RLS (spec data 4, AC-M2-14).
let a: FreshUser, b: FreshUser, c: FreshUser, unverified: FreshUser;
let teenId: string;

beforeAll(async () => {
  [a, b, c] = await socialUsers("fa", "fb", "fc");
  unverified = await socialUser("fu", { verified: false });
  teenId = (await ensureUser("teen")).id;
});
afterAll(() => dropAll([a, b, c, unverified]));

describe("follows", () => {
  it("a Main user follows and unfollows another Main user", async () => {
    await follow(a, b.id);
    const del = await a.db.from("follows").delete().eq("followee_id", b.id).select("followee_id");
    expect(del.data).toHaveLength(1);
  });

  it("an unverified Main user may follow (following needs no verification)", async () => {
    expect((await unverified.db.from("follows").insert({ follower_id: unverified.id, followee_id: a.id })).error).toBeNull();
  });

  it("self-follow is rejected", async () => {
    const { error } = await a.db.from("follows").insert({ follower_id: a.id, followee_id: a.id });
    expect(error).not.toBeNull();
  });

  it("following a teen-space user is rejected", async () => {
    const { error } = await a.db.from("follows").insert({ follower_id: a.id, followee_id: teenId });
    expect(error?.code).toBe("42501");
  });

  it("a teen cannot follow a Main user", async () => {
    const teen = await as("teen");
    const { error } = await teen.from("follows").insert({ follower_id: teenId, followee_id: a.id });
    expect(error?.code).toBe("42501");
  });

  it("cannot insert a follow for someone else", async () => {
    const { error } = await a.db.from("follows").insert({ follower_id: b.id, followee_id: c.id });
    expect(error?.code).toBe("42501");
  });

  it("only the two users and staff see a follow row", async () => {
    await follow(b, c.id);
    const seen = async (db: typeof a.db) =>
      ((await db.from("follows").select("follower_id").eq("follower_id", b.id).eq("followee_id", c.id)).data ?? []).length;
    expect(await seen(b.db)).toBe(1);
    expect(await seen(c.db)).toBe(1);
    expect(await seen(a.db)).toBe(0);
    expect(await seen(await as("moderator"))).toBe(1);
    expect((await (await as("anon")).from("follows").select("follower_id")).error?.code).toBe("42501");
  });

  it("cannot follow a banned or deactivated user", async () => {
    await admin().from("profiles").update({ status: "deactivated" }).eq("id", c.id);
    const { error } = await a.db.from("follows").insert({ follower_id: a.id, followee_id: c.id });
    expect(error?.code).toBe("42501");
    await admin().from("profiles").update({ status: "active" }).eq("id", c.id);
  });

  it("only the follower deletes the row", async () => {
    const del = await c.db.from("follows").delete().eq("follower_id", b.id).select("follower_id");
    expect(del.data).toEqual([]);
  });
});
