import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, follow, ids, postAs, socialUsers } from "./harness/social";

// mutes RLS (AC-M2-16): owner only; muted posts leave the muter's feed and notifications;
// the muted user is not told and still sees the muter.
let muter: FreshUser, muted: FreshUser;
let mutedPost: string, muterPost: string;

beforeAll(async () => {
  [muter, muted] = await socialUsers("mr", "md");
  mutedPost = await postAs(muted, "muted post");
  muterPost = await postAs(muter, "muter post");
  expect((await muter.db.from("mutes").insert({ muter_id: muter.id, muted_id: muted.id })).error).toBeNull();
});
afterAll(() => dropAll([muter, muted]));

describe("mutes", () => {
  it("only the muter sees the row", async () => {
    expect((await muter.db.from("mutes").select("muted_id")).data).toEqual([{ muted_id: muted.id }]);
    expect((await muted.db.from("mutes").select("muted_id")).data).toEqual([]);
  });

  it("the muted user cannot delete or forge mutes", async () => {
    expect((await muted.db.from("mutes").delete().eq("muter_id", muter.id).select("muter_id")).data).toEqual([]);
    expect((await muted.db.from("mutes").insert({ muter_id: muter.id, muted_id: muted.id })).error?.code).toBe("42501");
  });

  it("hides the muted author's posts from the muter's feed only", async () => {
    const feed = await muter.db.rpc("feed_page", { p_limit: 51 });
    expect(ids(feed.data)).not.toContain(mutedPost);
    const theirs = await muted.db.rpc("feed_page", { p_limit: 51 });
    expect(ids(theirs.data)).toContain(muterPost);
  });

  it("the muted user still sees the muter's profile", async () => {
    expect(ids((await muted.db.from("profiles").select("id").eq("id", muter.id)).data)).toEqual([muter.id]);
  });

  it("skips notifications from the muted user and sends none to them", async () => {
    await follow(muted, muter.id);
    const { count } = await admin().from("notifications").select("*", { count: "exact", head: true })
      .eq("user_id", muter.id).eq("actor_id", muted.id);
    expect(count).toBe(0);
    const told = await admin().from("notifications").select("*", { count: "exact", head: true }).eq("user_id", muted.id);
    expect(told.count).toBe(0);
  });
});
