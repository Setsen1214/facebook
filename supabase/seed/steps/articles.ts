// Demo seed step: 30 published articles (6 per outlet) with 1-2 sources each, and one
// article with a correction history (article_corrections row, as edit_article() writes).
import { createHash } from "node:crypto";
import { insertMany, must } from "../lib/client.ts";
import type { SeedCtx } from "../lib/context.ts";
import { ARTICLE_TITLES, AUTHOR_NAMES, articleBody, CORRECTION, OUTLETS, SOURCE_LABELS } from "../data/news-mn.ts";
import { daysAgo } from "../lib/text-mn.ts";
import type { DemoOutlet } from "./outlets.ts";

export const DEMO_ARTICLES = 30;

export async function seedArticles(ctx: SeedCtx, outlets: DemoOutlet[]): Promise<string[]> {
  const { db } = ctx;
  const rows = ARTICLE_TITLES.slice(0, DEMO_ARTICLES).map((title, i) => {
    const o = outlets[Math.floor(i / 6)]!;
    return {
      outlet_id: o.id, author_id: o.ownerId, author_name: AUTHOR_NAMES[i % 3], title, body: articleBody(i),
      status: "published", published_at: daysAgo(28 - i * 0.9), created_at: daysAgo(28 - i * 0.9), is_demo: true,
    };
  });
  const made = await insertMany<{ id: string; outlet_id: string; author_id: string; title: string; body: string }>(
    db, "articles", rows, "id, outlet_id, author_id, title, body");
  const sources = made.flatMap((a, i) => {
    const slug = OUTLETS[Math.floor(i / 6)]!.slug;
    return Array.from({ length: 1 + (i % 2) }, (_, p) => ({
      article_id: a.id, label: SOURCE_LABELS[(i + p) % 3], url: `https://example.org/demo/${slug}/${i + 1}-${p + 1}`, position: p,
    }));
  });
  await insertMany(db, "article_sources", sources);
  const fixed = made[0]!;
  const before = `${fixed.title}\n${CORRECTION.before}`;
  must(await db.from("article_corrections").insert({
    article_id: fixed.id, editor_id: fixed.author_id, summary: CORRECTION.summary,
    before_hash: createHash("sha256").update(before, "utf8").digest("hex"), corrected_at: daysAgo(20),
  }).select("id"), "article correction");
  must(await db.from("articles").update({ updated_at: daysAgo(20) }).eq("id", fixed.id).select("id"), "article updated_at");
  ctx.log(`seed-demo: articles ${made.length}, sources ${sources.length}, corrections 1`);
  return made.map((a) => a.id);
}
