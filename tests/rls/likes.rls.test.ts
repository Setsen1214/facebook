import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { dropAll, postAs, socialUser, socialUsers } from "./harness/social";

// likes RLS (AC-M1-29, AC-M2-07): idempotent toggle, counter equals rows.
let author: FreshUser, liker: FreshUser, unverified: FreshUser;
let post: string, comment: string;
const like = (u: FreshUser, target_type: "post" | "comment", target_id: string) =>
  u.db.from("likes").insert({ user_id: u.id, target_type, target_id });
const postLikes = async () => (await admin().from("posts").select("like_count").eq("id", post).single()).data?.like_count;

beforeAll(async () => {
  [author, liker] = await socialUsers("la", "ll");
  unverified = await socialUser("lu", { verified: false });
  post = await postAs(author, "like me");
  comment = (await liker.db.from("comments").insert({ post_id: post, author_id: liker.id, body: "c" }).select("id").single()).data!.id;
});
afterAll(() => dropAll([author, liker, unverified]));

describe("likes", () => {
  it("like, double like rejected, counter equals rows", async () => {
    expect((await like(liker, "post", post)).error).toBeNull();
    expect((await like(liker, "post", post)).error?.code).toBe("23505");
    expect(await postLikes()).toBe(1);
  });

  it("unlike decrements", async () => {
    await liker.db.from("likes").delete().eq("target_id", post);
    expect(await postLikes()).toBe(0);
  });

  it("comment likes update the comment counter", async () => {
    expect((await like(author, "comment", comment)).error).toBeNull();
    expect((await admin().from("comments").select("like_count").eq("id", comment).single()).data?.like_count).toBe(1);
  });

  it("unverified users cannot like; hidden targets cannot be liked", async () => {
    expect((await like(unverified, "post", post)).error?.code).toBe("42501");
    const hidden = await postAs(author, "hidden");
    await admin().from("posts").update({ status: "hidden" }).eq("id", hidden);
    expect((await like(liker, "post", hidden)).error?.code).toBe("42501");
  });

  it("likes are private to the owner", async () => {
    await like(liker, "post", post);
    expect((await author.db.from("likes").select("user_id").eq("target_id", post)).data).toEqual([]);
    expect((await liker.db.from("likes").select("user_id").eq("target_id", post)).data).toHaveLength(1);
  });
});
