import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dropAll, socialUser } from "./harness/social";
import { approvedTeen, befriend, teenGroup, teenPost, teenUser } from "./harness/teen";
import { teenFlagForFile } from "./harness/teen-flag";

// AC-M5-04, AC-M5-12: only approved teens post; text posts are visible at once to friends
// (or group members); image posts stay pending until staff approve. No parent or adult
// access; status is never client-writable.
teenFlagForFile();
let a: FreshUser, pa: FreshUser, friend: FreshUser, mate: FreshUser, stranger: FreshUser, pending: FreshUser, adult: FreshUser;
let group: string;
const sees = async (u: FreshUser, id: string) => ((await u.db.from("teen_posts").select("id").eq("id", id)).data ?? []).length === 1;

beforeAll(async () => {
  ({ teen: a, parent: pa } = await approvedTeen("tpa"));
  ({ teen: friend } = await approvedTeen("tpf"));
  ({ teen: mate } = await approvedTeen("tpm"));
  ({ teen: stranger } = await approvedTeen("tps"));
  pending = await teenUser("tpp");
  adult = await socialUser("tpad");
  await befriend(a.id, friend.id);
  group = await teenGroup(a.id, [mate.id]);
});
afterAll(() => dropAll([a, pa, friend, mate, stranger, pending, adult]));

describe("teen posts", () => {
  it("an unapproved teen cannot post", async () => {
    expect((await pending.db.from("teen_posts").insert({ author_id: pending.id, kind: "hobby", body: "x" })).error).not.toBeNull();
  });

  it("a text post is visible at once to friends only", async () => {
    const p = await teenPost(a);
    expect(p.status).toBe("visible");
    expect(await sees(friend, p.id)).toBe(true);
    for (const u of [mate, stranger, pa, adult]) expect(await sees(u, p.id), u.email).toBe(false);
  });

  it("a group post is visible to group members, not to friends outside it", async () => {
    const p = await teenPost(a, { group_id: group });
    expect(await sees(mate, p.id)).toBe(true);
    expect(await sees(friend, p.id)).toBe(false);
    expect((await friend.db.from("teen_posts").insert({ author_id: friend.id, kind: "hobby", body: "x", group_id: group })).error).not.toBeNull();
  });

  it("an image post is pending until staff approve; images follow the post", async () => {
    const p = await teenPost(a, { has_images: true });
    expect(p.status).toBe("pending");
    const path = `${a.id}/${randomUUID()}.webp`;
    expect((await a.db.from("teen_post_images").insert({ post_id: p.id, path, position: 0 })).error).toBeNull();
    expect((await a.db.from("teen_post_images").insert({ post_id: p.id, path: `${friend.id}/${randomUUID()}.webp`, position: 1 })).error).not.toBeNull();
    expect(await sees(friend, p.id)).toBe(false);
    expect((await friend.db.from("teen_post_images").select("id").eq("post_id", p.id)).data).toEqual([]);
    const mod = await as("moderator");
    expect((await mod.from("teen_posts").select("id").eq("id", p.id)).data).toHaveLength(1);
    expect((await mod.rpc("decide_teen_content", { p_type: "post", p_id: p.id, p_decision: "approve", p_reason: "Зөв" })).error).toBeNull();
    expect(await sees(friend, p.id)).toBe(true);
    expect((await friend.db.from("teen_post_images").select("id").eq("post_id", p.id)).data).toHaveLength(1);
    expect((await pa.db.from("teen_post_images").select("id").eq("post_id", p.id)).data).toEqual([]);
  });

  it("images cannot be added to a visible text post", async () => {
    const p = await teenPost(a);
    expect((await a.db.from("teen_post_images").insert({ post_id: p.id, path: `${a.id}/${randomUUID()}.webp`, position: 0 })).error).not.toBeNull();
  });

  it("status is not client-writable; staff hide; the author deletes", async () => {
    const p = await teenPost(a);
    expect((await a.db.from("teen_posts").update({ status: "visible" }).eq("id", p.id)).error?.code).toBe("42501");
    const mod = await as("moderator");
    expect((await mod.rpc("decide_teen_content", { p_type: "post", p_id: p.id, p_decision: "hide", p_reason: "Дүрэм" })).error).toBeNull();
    expect(await sees(friend, p.id)).toBe(false);
    expect((await friend.db.from("teen_posts").delete().eq("id", p.id).select()).data ?? []).toEqual([]);
    expect((await a.db.from("teen_posts").delete().eq("id", p.id)).error).toBeNull();
    expect((await admin().from("teen_posts").select("id").eq("id", p.id)).data).toEqual([]);
  });
});
