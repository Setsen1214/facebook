import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, ids, postAs, socialUser, socialUsers } from "./harness/social";

// comments RLS (AC-M1-29, AC-M2-06): one reply level, counters, delete rights.
let author: FreshUser, c1: FreshUser, c2: FreshUser, unverified: FreshUser;
let post: string, top: string, reply: string;
const add = (u: FreshUser, body: string, parent_id?: string, post_id = post) =>
  u.db.from("comments").insert({ post_id, author_id: u.id, body, parent_id }).select("id").single();
const count = async () => (await admin().from("posts").select("comment_count").eq("id", post).single()).data?.comment_count;

beforeAll(async () => {
  [author, c1, c2] = await socialUsers("ca", "c1", "c2");
  unverified = await socialUser("cu", { verified: false });
  post = await postAs(author, "post for comments");
});
afterAll(() => dropAll([author, c1, c2, unverified]));

describe("comments", () => {
  it("verified users comment and reply once; counter follows rows", async () => {
    top = (await add(c1, "top")).data!.id;
    reply = (await add(c2, "reply", top)).data!.id;
    expect(await count()).toBe(2);
  });

  it("replying to a reply is rejected by the trigger", async () => {
    const { error } = await add(c1, "deep", reply);
    expect(error?.message).toMatch(/one reply level/);
  });

  it("a reply must be on the same post", async () => {
    const other = await postAs(author, "other post");
    expect((await add(c1, "cross", top, other)).error?.message).toMatch(/one reply level/);
  });

  it("unverified users cannot comment; 1001 chars rejected", async () => {
    expect((await add(unverified, "x")).error?.code).toBe("42501");
    expect((await add(c1, "x".repeat(1001))).error).not.toBeNull();
  });

  it("cannot comment on a hidden post", async () => {
    const hidden = await postAs(author, "hidden");
    await admin().from("posts").update({ status: "hidden" }).eq("id", hidden);
    expect((await add(c1, "x", undefined, hidden)).error?.code).toBe("42501");
  });

  it("comments of a removed post are hidden from others", async () => {
    const p = await postAs(author, "soon removed");
    const cid = (await add(c1, "on removed", undefined, p)).data!.id;
    await author.db.from("posts").update({ status: "removed" }).eq("id", p);
    expect(ids((await c2.db.from("comments").select("id").eq("id", cid)).data)).toEqual([]);
  });

  it("a stranger cannot delete; the post author can; the comment author can", async () => {
    const mine = (await add(c1, "to delete")).data!.id;
    expect((await c2.db.from("comments").delete().eq("id", mine).select("id")).data).toEqual([]);
    expect((await author.db.from("comments").delete().eq("id", mine).select("id")).data).toHaveLength(1);
    expect((await c2.db.from("comments").delete().eq("id", reply).select("id")).data).toHaveLength(1);
    expect(await count()).toBe(1);
  });

  it("clients cannot update comments", async () => {
    expect((await c1.db.from("comments").update({ body: "x" }).eq("id", top)).error?.code).toBe("42501");
  });
});
