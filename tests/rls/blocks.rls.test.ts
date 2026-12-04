import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { block, dropAll, follow, ids, postAs, socialUsers } from "./harness/social";

// blocks RLS and block-aware visibility in both directions (AC-M2-15).
let a: FreshUser, b: FreshUser, other: FreshUser;
let postA: string, postB: string, commentB: string;

beforeAll(async () => {
  [a, b, other] = await socialUsers("ba", "bb", "bo");
  await follow(a, b.id);
  await follow(b, a.id);
  postA = await postAs(a, "post by A");
  postB = await postAs(b, "post by B");
  const c = await b.db.from("comments").insert({ post_id: postA, author_id: b.id, body: "B on A" }).select("id").single();
  commentB = c.data!.id;
  await block(a, b.id);
});
afterAll(() => dropAll([a, b, other]));

describe("blocks", () => {
  it("removes follows in both directions", async () => {
    const { count } = await admin().from("follows").select("*", { count: "exact", head: true })
      .or(`and(follower_id.eq.${a.id},followee_id.eq.${b.id}),and(follower_id.eq.${b.id},followee_id.eq.${a.id})`);
    expect(count).toBe(0);
  });

  it("only the blocker sees the block row", async () => {
    expect((await a.db.from("blocks").select("blocked_id")).data).toEqual([{ blocked_id: b.id }]);
    expect((await b.db.from("blocks").select("blocked_id")).data).toEqual([]);
  });

  it("cannot insert a block for someone else, or delete another's block", async () => {
    expect((await other.db.from("blocks").insert({ blocker_id: a.id, blocked_id: other.id })).error?.code).toBe("42501");
    expect((await b.db.from("blocks").delete().eq("blocker_id", a.id).select("blocker_id")).data).toEqual([]);
  });

  for (const dir of ["blocker", "blocked"] as const) {
    it(`hides posts, comments and the profile from the ${dir}`, async () => {
      const [me, them] = dir === "blocker" ? [a, b] : [b, a];
      const theirPost = dir === "blocker" ? postB : postA;
      expect(ids((await me.db.from("posts").select("id").eq("id", theirPost)).data)).toEqual([]);
      expect(ids((await me.db.from("profiles").select("id").eq("id", them.id)).data)).toEqual([]);
      const people = await me.db.rpc("search_people", { p_q: "M2 b" });
      expect(ids(people.data)).not.toContain(them.id);
      if (dir === "blocker") expect(ids((await a.db.from("comments").select("id").eq("id", commentB)).data)).toEqual([]);
    });

    it(`stops the ${dir} from following or commenting`, async () => {
      const [me, them, post] = dir === "blocker" ? [a, b, postB] : [b, a, postA];
      expect((await me.db.from("follows").insert({ follower_id: me.id, followee_id: them.id })).error?.code).toBe("42501");
      expect((await me.db.from("comments").insert({ post_id: post, author_id: me.id, body: "x" })).error?.code).toBe("42501");
    });
  }

  it("a third user still sees both", async () => {
    expect(ids((await other.db.from("posts").select("id").in("id", [postA, postB])).data).sort()).toEqual([postA, postB].sort());
  });

  it("staff still see both sides", async () => {
    const mod = await as("moderator");
    expect(ids((await mod.from("posts").select("id").in("id", [postA, postB])).data)).toHaveLength(2);
  });

  it("unblocking restores visibility", async () => {
    await a.db.from("blocks").delete().eq("blocked_id", b.id);
    expect(ids((await a.db.from("posts").select("id").eq("id", postB)).data)).toEqual([postB]);
    await block(a, b.id);
  });
});
