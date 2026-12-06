import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { approvedTeen, befriend, teenPost, teenUser } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";

// AC-M5-04, AC-M5-09: approved teens comment on visible posts they can see; comments are
// read as the post; parents and adults have no access; a block hides comments.
teenFlagForFile();
let a: FreshUser, pa: FreshUser, friend: FreshUser, other: FreshUser, stranger: FreshUser, pending: FreshUser, adult: FreshUser;
let post: string;
const comment = (u: FreshUser, postId = post) => u.db.from("teen_comments").insert({ post_id: postId, author_id: u.id, body: "Гоё!" }).select("id").single();
const list = async (u: FreshUser) => (await u.db.from("teen_comments").select("id").eq("post_id", post)).data ?? [];

beforeAll(async () => {
  ({ teen: a, parent: pa } = await approvedTeen("tca"));
  ({ teen: friend } = await approvedTeen("tcf"));
  ({ teen: other } = await approvedTeen("tco"));
  ({ teen: stranger } = await approvedTeen("tcs"));
  pending = await teenUser("tcp");
  adult = await socialUser("tcad");
  await befriend(a.id, friend.id);
  await befriend(a.id, other.id);
  post = (await teenPost(a)).id;
});
afterAll(() => dropAll([a, pa, friend, other, stranger, pending, adult]));

describe("teen comments", () => {
  it("a friend comments; a stranger, an unapproved teen and an adult cannot", async () => {
    expect((await comment(friend)).error).toBeNull();
    for (const u of [stranger, pending, adult]) expect((await comment(u)).error, u.email).not.toBeNull();
  });

  it("comments are read as the post: never by the parent, an adult or a stranger", async () => {
    expect(await list(a)).toHaveLength(1);
    expect(await list(other)).toHaveLength(1);
    for (const u of [pa, adult, stranger]) expect(await list(u), u.email).toEqual([]);
  });

  it("a pending image post cannot be commented on", async () => {
    const p = await teenPost(a, { has_images: true });
    expect((await comment(friend, p.id)).error).not.toBeNull();
  });

  it("a block hides the blocked teen's comments", async () => {
    await other.db.from("teen_blocks").insert({ blocker_id: other.id, blocked_id: friend.id });
    expect(await list(other)).toEqual([]);
  });

  it("the author deletes own comment", async () => {
    const own = (await friend.db.from("teen_comments").select("id").eq("post_id", post)).data!;
    expect((await friend.db.from("teen_comments").delete().eq("id", own[0]!.id)).error).toBeNull();
    expect(await list(a)).toEqual([]);
  });
});
