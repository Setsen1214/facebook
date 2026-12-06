// Demo seed step: 40 listings with tugrik prices and a generated image each, plus completed
// deals with reviews so sellers get trust scores (triggers recompute them). AC-M6-15.
import { insertMany, must } from "../lib/client.ts";
import type { SeedCtx } from "../lib/context.ts";
import { uploadPng } from "../lib/images.ts";
import { BUYER_REVIEW, LISTINGS, REVIEWS } from "../data/market-mn.ts";
import { daysAgo, pick } from "../lib/text-mn.ts";

export const DEMO_LISTINGS = 40;
const SOLD = 16; // the first 16 listings get a completed deal and are marked sold

export async function seedListings(ctx: SeedCtx): Promise<void> {
  const { db, r } = ctx;
  const cats = must(await db.from("categories").select("id, slug").eq("kind", "listing"), "listing categories") as { id: string; slug: string }[];
  const catId = (slug: string) => cats.find((c) => c.slug === slug)?.id ?? cats[0]!.id;
  const sellers = ctx.users.slice(0, 12);
  const rows = LISTINGS.slice(0, DEMO_LISTINGS).map((l, i) => {
    const seller = sellers[i % sellers.length]!;
    return {
      seller_id: seller.id, title: l.title, price_mnt: l.price, category_id: catId(l.category), city: seller.city,
      condition: l.condition, description: l.description, status: i < SOLD ? "sold" : "active", is_demo: true,
      created_at: daysAgo(25 - i * 0.5),
    };
  });
  const made = await insertMany<{ id: string; seller_id: string }>(db, "listings", rows, "id, seller_id");
  const images = [];
  for (const [i, l] of made.entries()) {
    const path = await uploadPng(db.storage, "media-public", `listings/${l.seller_id}/${crypto.randomUUID()}.png`, 200 + i);
    images.push({ listing_id: l.id, path, position: 0 });
  }
  await insertMany(db, "listing_images", images);
  const buyers = ctx.users.slice(12);
  const deals = made.slice(0, SOLD).map((l, i) => ({
    listing_id: l.id, seller_id: l.seller_id, buyer_id: buyers[i % buyers.length]!.id,
    seller_confirmed_at: daysAgo(10 - i * 0.5), buyer_confirmed_at: daysAgo(10 - i * 0.5), completed_at: daysAgo(10 - i * 0.5),
  }));
  const dealRows = await insertMany<{ id: string; seller_id: string; buyer_id: string }>(db, "deals", deals, "id, seller_id, buyer_id");
  const reviews = dealRows.flatMap((d, i) => {
    const rv = pick(r, REVIEWS);
    const out: Record<string, unknown>[] = [{ deal_id: d.id, author_id: d.buyer_id, subject_id: d.seller_id, stars: rv.stars, body: rv.body, is_demo: true }];
    if (i % 2 === 0) out.push({ deal_id: d.id, author_id: d.seller_id, subject_id: d.buyer_id, stars: 5, body: BUYER_REVIEW, is_demo: true });
    return out;
  });
  await insertMany(db, "reviews", reviews);
  ctx.log(`seed-demo: listings ${made.length}, deals ${dealRows.length}, reviews ${reviews.length}`);
}
