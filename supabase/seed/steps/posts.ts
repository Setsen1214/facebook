// Demo seed step: 150 Mongolian posts by demo users (AC-M6-15), spread over the last 30
// days, a few as business posts (supplier/partner/employee kinds). All `is_demo = true`.
import { insertMany } from "../lib/client.ts";
import type { SeedCtx } from "../lib/context.ts";
import { BUSINESS_POSTS, postBody } from "../data/posts-mn.ts";
import { daysAgo, pick } from "../lib/text-mn.ts";

export const DEMO_POSTS = 150;

export async function seedPosts(ctx: SeedCtx): Promise<void> {
  const { db, r } = ctx;
  const rows = [];
  for (let i = 0; i < DEMO_POSTS; i++) {
    const biz = i % 15 === 0 ? ctx.businesses[(i / 15) % ctx.businesses.length] : undefined;
    const bp = biz ? BUSINESS_POSTS[(i / 15) % BUSINESS_POSTS.length]! : undefined;
    rows.push({
      author_id: biz ? biz.ownerId : pick(r, ctx.users).id,
      business_id: biz?.id ?? null,
      kind: bp?.kind ?? "post",
      body: bp ? `${bp.body} ${postBody(i)}` : postBody(i),
      status: "visible",
      is_demo: true,
      created_at: daysAgo((i / DEMO_POSTS) * 30 + r() * 0.2),
    });
  }
  const out = await insertMany<{ id: string; author_id: string }>(db, "posts", rows, "id, author_id");
  ctx.posts.push(...out.map((p) => ({ id: p.id, authorId: p.author_id })));
  ctx.log(`seed-demo: posts ${out.length}`);
}
