// Demo seed step: 10 invented businesses owned by demo users (max 3 per owner by trigger),
// each with a generated avatar. All `is_demo = true` (AC-M6-15).
import { insertMany, must } from "../lib/client.ts";
import type { SeedCtx } from "../lib/context.ts";
import { uploadPng } from "../lib/images.ts";
import { BUSINESSES } from "../data/businesses-mn.ts";
import { daysAgo } from "../lib/text-mn.ts";

export async function seedBusinesses(ctx: SeedCtx): Promise<void> {
  const { db } = ctx;
  const cats = must(await db.from("categories").select("id, slug").eq("kind", "business"), "business categories") as { id: string; slug: string }[];
  const catId = (slug: string) => cats.find((c) => c.slug === slug)?.id ?? cats[0]!.id;
  const rows = [];
  for (const [i, b] of BUSINESSES.entries()) {
    const owner = ctx.users[i * 2]!;
    const avatar = await uploadPng(db.storage, "avatars", `${owner.id}/${crypto.randomUUID()}.png`, 100 + i);
    rows.push({
      owner_id: owner.id, name: b.name, category_id: catId(b.category), city: owner.city, bio: b.bio,
      avatar_path: avatar, contact_kind: "message", status: "visible", is_demo: true, created_at: daysAgo(60 - i),
    });
  }
  const out = await insertMany<{ id: string; owner_id: string; name: string }>(db, "businesses", rows, "id, owner_id, name");
  ctx.businesses.push(...out.map((b) => ({ id: b.id, ownerId: b.owner_id, name: b.name })));
  ctx.log(`seed-demo: businesses ${out.length}`);
}
