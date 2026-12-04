import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { block, dropAll, follow, postAs, socialUsers } from "./harness/social";

// anonymize_user with M2 content (AC-M1-20 extended, AC-X-01).
let x: FreshUser, peer: FreshUser, third: FreshUser;
let post: string, peerPost: string, comment: string, msg: string, biz: string, ownReport: string, peerReport: string;
const db = () => admin();
const count = async (table: "likes" | "follows" | "blocks" | "mutes" | "notifications" | "business_products", filter: string) =>
  (await db().from(table).select("*", { count: "exact", head: true }).or(filter)).count;

beforeAll(async () => {
  [x, peer, third] = await socialUsers("xa", "xp", "xt");
  post = await postAs(x, "мой #tag");
  await x.db.from("post_images").insert({ post_id: post, position: 0, path: `posts/${x.id}/${crypto.randomUUID()}.webp` });
  peerPost = await postAs(peer, "peer post");
  comment = (await x.db.from("comments").insert({ post_id: peerPost, author_id: x.id, body: "PII comment" }).select("id").single()).data!.id;
  await x.db.from("likes").insert({ user_id: x.id, target_type: "post", target_id: peerPost });
  await follow(x, peer.id);
  await follow(peer, x.id);
  await block(x, third.id);
  await x.db.from("mutes").insert({ muter_id: x.id, muted_id: peer.id });
  const conv = (await x.db.rpc("open_conversation", { p_other: peer.id })).data as string;
  msg = (await x.db.from("messages").insert({ conversation_id: conv, sender_id: x.id, body: "my secret" }).select("id").single()).data!.id;
  const cat = (await db().from("categories").select("id").eq("kind", "business").eq("slug", "food").single()).data!.id;
  biz = (await x.db.from("businesses").insert({ owner_id: x.id, name: "X shop", category_id: cat, contact_kind: "email", contact_value: "x@example.test" }).select("id").single()).data!.id;
  await x.db.from("business_products").insert({ business_id: biz, name: "p", price_mnt: 5 });
  ownReport = (await x.db.from("reports").insert({ reporter_id: x.id, target_type: "post", target_id: peerPost, reason: "spam", note: "my note" }).select("id").single()).data!.id;
  peerReport = (await peer.db.from("reports").insert({ reporter_id: peer.id, target_type: "message", target_id: msg, reason: "harassment" }).select("id").single()).data!.id;
  await x.db.rpc("request_account_deletion");
  await db().from("account_deletion_requests").update({ requested_at: new Date(Date.now() - 31 * 86_400_000).toISOString() }).eq("user_id", x.id);
  const res = await db().rpc("anonymize_user", { p_uid: x.id });
  if (res.error) throw new Error(res.error.message);
});
afterAll(() => dropAll([x, peer, third]));

describe("anonymize_user (M2 content)", () => {
  it("tombstones posts and comments and drops post images", async () => {
    expect((await db().from("posts").select("body, status").eq("id", post).single()).data).toEqual({ body: "", status: "removed" });
    expect((await db().from("comments").select("body, status").eq("id", comment).single()).data).toEqual({ body: "Устгагдсан", status: "removed" });
    expect((await db().from("post_images").select("id").eq("post_id", post)).data).toEqual([]);
    expect((await db().from("post_hashtags").select("tag_id").eq("post_id", post)).data).toEqual([]);
    expect((await db().from("posts").select("comment_count, like_count").eq("id", peerPost).single()).data).toEqual({ comment_count: 0, like_count: 0 });
  });

  it("clears message bodies and hides them as deleted", async () => {
    const m = (await db().from("messages").select("body, image_path, deleted_at").eq("id", msg).single()).data!;
    expect(m.body).toBeNull();
    expect(m.deleted_at).not.toBeNull();
  });

  it("deletes likes, follows, blocks, mutes and notifications both ways", async () => {
    expect(await count("likes", `user_id.eq.${x.id}`)).toBe(0);
    expect(await count("follows", `follower_id.eq.${x.id},followee_id.eq.${x.id}`)).toBe(0);
    expect(await count("blocks", `blocker_id.eq.${x.id},blocked_id.eq.${x.id}`)).toBe(0);
    expect(await count("mutes", `muter_id.eq.${x.id},muted_id.eq.${x.id}`)).toBe(0);
    expect(await count("notifications", `user_id.eq.${x.id},actor_id.eq.${x.id}`)).toBe(0);
  });

  it("tombstones businesses and deletes products", async () => {
    const b = (await db().from("businesses").select("name, contact_value, status").eq("id", biz).single()).data;
    expect(b).toEqual({ name: "Устгагдсан", contact_value: null, status: "removed" });
    expect(await count("business_products", `business_id.eq.${biz}`)).toBe(0);
  });

  it("keeps reports but clears the user's note and snapshots with their content", async () => {
    expect((await db().from("reports").select("note").eq("id", ownReport).single()).data?.note).toBeNull();
    expect((await db().from("reports").select("snapshot, status").eq("id", peerReport).single()).data).toEqual({ snapshot: null, status: "open" });
  });

  it("no M2 row still holds the plain message or comment text", async () => {
    const hits = await db().from("messages").select("id").eq("body", "my secret");
    expect(hits.data).toEqual([]);
    expect((await db().from("comments").select("id").eq("body", "PII comment")).data).toEqual([]);
  });
});
