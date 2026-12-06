// M5 isolation fixture: a small teen world with a row in every teen table, a teen DM and a
// teen-media object, plus the parent of teen `a`. Build it with the flag on.
import { randomUUID } from "node:crypto";
import { admin } from "./admin";
import type { FreshUser } from "./fresh";
import { approvedTeen, befriend, teenGroup, teenPost } from "./teen";

// Smallest valid WebP header (RIFF....WEBP), enough for the bucket's MIME check.
export const TINY_WEBP = new Uint8Array([82, 73, 70, 70, 26, 0, 0, 0, 87, 69, 66, 80, 86, 80, 56, 76, 13, 0, 0, 0, 47, 0, 0, 0, 16, 7, 16, 17, 17, 136, 136, 254, 7, 0]);

export type TeenWorld = {
  a: FreshUser; b: FreshUser; c: FreshUser; parentA: FreshUser; others: FreshUser[];
  group: string; post: string; imagePost: string; comment: string; conv: string; message: string; mediaPath: string;
};

/** Every teen table/column list used by the isolation tests (column grants limit `*`). */
export const TEEN_TABLES: Record<string, string> = {
  teen_profiles: "user_id", teen_settings: "teen_id", parent_links: "id", teen_friendships: "id",
  teen_blocks: "blocker_id", teen_groups: "id", teen_group_members: "user_id", teen_posts: "id",
  teen_post_images: "id", teen_comments: "id",
};

export async function buildTeenWorld(tag: string): Promise<TeenWorld> {
  const { teen: a, parent: parentA } = await approvedTeen(`${tag}a`);
  const { teen: b, parent: pb } = await approvedTeen(`${tag}b`);
  const { teen: c, parent: pc } = await approvedTeen(`${tag}c`);
  await befriend(a.id, b.id);
  await a.db.from("teen_blocks").insert({ blocker_id: a.id, blocked_id: c.id });
  const group = await teenGroup(a.id, [b.id]);
  const post = (await teenPost(a, { group_id: group })).id;
  const imagePost = (await teenPost(a, { has_images: true })).id;
  const mediaPath = `${a.id}/${randomUUID()}.webp`;
  const up = await a.db.storage.from("teen-media").upload(mediaPath, TINY_WEBP, { contentType: "image/webp" });
  if (up.error) throw new Error(`teen media upload failed: ${up.error.message}`);
  await a.db.from("teen_post_images").insert({ post_id: imagePost, path: mediaPath, position: 0 });
  await admin().from("teen_posts").update({ status: "visible" }).eq("id", imagePost);
  const comment = (await b.db.from("teen_comments").insert({ post_id: post, author_id: b.id, body: "Гоё" }).select("id").single()).data!.id;
  const conv = (await a.db.rpc("open_teen_conversation", { p_other: b.id })).data as string;
  const msg = await a.db.from("messages").insert({ conversation_id: conv, sender_id: a.id, body: "Сайн уу" }).select("id").single();
  if (msg.error) throw new Error(`teen message failed: ${msg.error.message}`);
  return { a, b, c, parentA, others: [pb, pc], group, post, imagePost, comment, conv, message: msg.data.id, mediaPath };
}

export const worldUsers = (w: TeenWorld) => [w.a, w.b, w.c, w.parentA, ...w.others];
