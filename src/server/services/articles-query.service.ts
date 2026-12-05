import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { afterCursor } from "@/server/db/queries/keyset";
import { ARTICLE_COLUMNS, toArticleCard, type ArticleRow } from "@/server/db/queries/news";
import { fail, ok } from "@/server/http";
import { isVerified, viewer } from "@/server/services/viewer.service";
import type { NewsQuery } from "@/server/validators/news.schema";
import type { ApiResult } from "@/types/api";
import type { ArticleCard, ArticleDetail } from "@/types/news";
import type { Page } from "@/types/post";

// Article reads (spec features M4, AC-M4-03..05). The feed is strictly chronological:
// published_at then id, newest first. Default scope is the outlets the caller follows; an
// unfollowed outlet's article never appears there. No engagement signal (likes, notes,
// views) is read or used for order (AC-M4-05, AC-X-06). Demo rows keep isDemo for the label.

type Query = NewsQuery & { cursor: Cursor | null; limit: number };

export async function listNews(input: Query): Promise<ApiResult<Page<ArticleCard>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db } = who.data;
  let followed: string[] | null = null;
  if (!input.outlet && input.scope === "followed") {
    const follows = await db.from("outlet_follows").select("outlet_id");
    if (follows.error) throw new Error("news: follows failed");
    followed = (follows.data ?? []).map((f) => f.outlet_id);
    if (followed.length === 0) return ok({ items: [], nextCursor: null });
  }
  let query = db.from("articles").select(ARTICLE_COLUMNS).eq("status", "published");
  if (input.outlet) query = query.eq("outlet_id", input.outlet);
  else if (followed) query = query.in("outlet_id", followed);
  if (input.cursor) query = query.or(afterCursor(input.cursor, "desc", "published_at"));
  const { data, error } = await query.order("published_at", { ascending: false }).order("id", { ascending: false }).limit(input.limit + 1);
  if (error) throw new Error("news: list failed");
  const page = toPage((data ?? []) as unknown as ArticleRow[], input.limit, (r) => ({ ts: r.published_at, id: r.id }));
  return ok({ items: page.items.map(toArticleCard), nextCursor: page.nextCursor });
}

/** One article with sources and corrections (newest first); NOT_FOUND when RLS hides it. */
export async function getArticle(id: string): Promise<ApiResult<ArticleDetail>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db.from("articles").select(ARTICLE_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error("news: article failed");
  if (!data) return fail("NOT_FOUND");
  const row = data as unknown as ArticleRow;
  const [sources, corrections, writer, verified] = await Promise.all([
    db.from("article_sources").select("label, url").eq("article_id", id).order("position"),
    db.from("article_corrections").select("id, summary, corrected_at").eq("article_id", id).order("corrected_at", { ascending: false }),
    db.rpc("is_outlet_writer", { p_outlet: row.outlet_id, p_uid: uid }),
    isVerified(db, uid),
  ]);
  if (sources.error || corrections.error || writer.error) throw new Error("news: article parts failed");
  return ok({
    ...toArticleCard(row),
    body: row.body,
    sources: sources.data ?? [],
    corrections: (corrections.data ?? []).map((c) => ({ id: c.id, summary: c.summary, correctedAt: c.corrected_at })),
    canEdit: writer.data === true && row.status === "published",
    viewerVerified: verified,
  });
}
