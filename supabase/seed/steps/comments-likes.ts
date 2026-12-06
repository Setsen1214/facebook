// Demo seed step: comments and likes between demo users on demo posts (AC-M6-15). Counter
// and notification triggers run as usual; every row involves demo users only.
import { insertMany } from "../lib/client.ts";
import type { SeedCtx } from "../lib/context.ts";
import { COMMENTS } from "../data/posts-mn.ts";
import { int, pick, sample } from "../lib/text-mn.ts";

export async function seedCommentsLikes(ctx: SeedCtx): Promise<void> {
  const { db, r, users } = ctx;
  const comments: Record<string, unknown>[] = [];
  const likes: Record<string, unknown>[] = [];
  for (const post of ctx.posts) {
    for (let c = int(r, 0, 3); c > 0; c--) {
      comments.push({ post_id: post.id, author_id: pick(r, users).id, body: pick(r, COMMENTS), status: "visible", is_demo: true });
    }
    for (const u of sample(r, users, int(r, 0, 8))) likes.push({ user_id: u.id, target_type: "post", target_id: post.id });
  }
  const made = await insertMany(db, "comments", comments);
  const commentLikes = made.filter((_, i) => i % 4 === 0)
    .map((c) => ({ user_id: pick(r, users).id, target_type: "comment", target_id: c.id }));
  await insertMany(db, "likes", [...likes, ...commentLikes], "user_id");
  ctx.log(`seed-demo: comments ${made.length}, likes ${likes.length + commentLikes.length}`);
}
