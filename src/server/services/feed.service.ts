import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import * as q from "@/server/db/queries/feed";
import { fail, ok } from "@/server/http";
import { toPosts } from "@/server/services/post-view.service";
import { viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";
import type { Page, Post } from "@/types/post";

// GET /api/feed (spec features M2, AC-M2-10, AC-M2-11). feed_page() orders own and
// followed authors first (tier 0), then everyone else (tier 1), each newest first; counts
// never affect the order. Muted authors are skipped. The cursor carries the tier.

type FeedInput = { cursor: Cursor | null; limit: number };

export async function getFeedPage(input: FeedInput): Promise<ApiResult<Page<Post>>> {
  if (input.cursor && input.cursor.tier === undefined) return fail("VALIDATION");
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const rows = await q.feedPage(db, input.cursor, input.limit + 1);
  const page = toPage(rows, input.limit, (r) => ({ tier: r.tier, ts: r.created_at, id: r.id }));
  return ok({ items: await toPosts(db, uid, page.items), nextCursor: page.nextCursor });
}
