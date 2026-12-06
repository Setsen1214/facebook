// Demo seed step: teen friendships, two active groups, 40 teen posts and a few comments,
// all between demo teens only (AC-M6-15). Runs after seedTeenUsers.
import { insertMany } from "../lib/client.ts";
import type { SeedCtx } from "../lib/context.ts";
import { GROUPS, TEEN_COMMENTS, teenPostBody } from "../data/teen-mn.ts";
import { daysAgo, pick } from "../lib/text-mn.ts";

export const DEMO_TEEN_POSTS = 40;
const KINDS = ["lifestyle", "hobby", "homework"] as const;

export async function seedTeenContent(ctx: SeedCtx): Promise<void> {
  const { db, r, teens } = ctx;
  const pairs = teens.flatMap((a, i) => [teens[(i + 1) % teens.length]!, teens[(i + 2) % teens.length]!].map((b) => {
    const [lo, hi] = a.id < b.id ? [a.id, b.id] : [b.id, a.id];
    return { user_lo: lo, user_hi: hi, requested_by: a.id, status: "accepted", is_demo: true };
  }));
  await insertMany(db, "teen_friendships", pairs);
  const groups = await insertMany(db, "teen_groups", GROUPS.map((g, i) => ({
    name: g.name, kind: g.kind, description: g.description, created_by: teens[i]!.id, status: "active", is_demo: true,
  })));
  const members = groups.flatMap((g, gi) => teens.filter((_, ti) => ti !== gi && ti % 2 === gi).map((t) => ({ group_id: g.id, user_id: t.id })));
  await insertMany(db, "teen_group_members", members, "group_id");
  const posts = Array.from({ length: DEMO_TEEN_POSTS }, (_, i) => {
    const group = i % 5 === 0 ? (i / 5) % 2 : null;
    const author = group === null ? teens[i % teens.length]! : teens[group]!;
    return {
      author_id: author.id, group_id: group === null ? null : groups[group]!.id, kind: KINDS[i % 3], body: teenPostBody(i),
      has_images: false, status: "visible", is_demo: true, created_at: daysAgo(20 - i * 0.5),
    };
  });
  const made = await insertMany<{ id: string; author_id: string }>(db, "teen_posts", posts, "id, author_id");
  const comments = made.filter((_, i) => i % 3 === 0).map((p) => {
    const i = teens.findIndex((t) => t.id === p.author_id);
    return { post_id: p.id, author_id: teens[(i + 1) % teens.length]!.id, body: pick(r, TEEN_COMMENTS), status: "visible", is_demo: true };
  });
  await insertMany(db, "teen_comments", comments);
  ctx.log(`seed-demo: teen friendships ${pairs.length}, groups ${groups.length}, teen posts ${made.length}, teen comments ${comments.length}`);
}
