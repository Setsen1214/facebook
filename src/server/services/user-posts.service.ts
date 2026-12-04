import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { afterCursor } from "@/server/db/queries/keyset";
import { POST_COLUMNS } from "@/server/db/queries/posts";
import { ok } from "@/server/http";
import { toPosts } from "@/server/services/post-view.service";
import { viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";
import type { Page, Post } from "@/types/post";

// Posts tab of a profile (spec features M2 /u/[handle], GET /api/posts?authorId): one
// author's posts, newest first, keyset (created_at, id). Posts RLS decides visibility
// (blocks, bans, hidden); removed posts are never listed.

type Input = { authorId: string; cursor: Cursor | null; limit: number };

export async function listUserPosts(input: Input): Promise<ApiResult<Page<Post>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  let query = db.from("posts").select(POST_COLUMNS).eq("author_id", input.authorId).neq("status", "removed");
  if (input.cursor) query = query.or(afterCursor(input.cursor, "desc"));
  const { data, error } = await query
    .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(input.limit + 1);
  if (error) throw new Error("user-posts: select failed");
  const page = toPage(data ?? [], input.limit, (r) => ({ ts: r.created_at, id: r.id }));
  return ok({ items: await toPosts(db, uid, page.items), nextCursor: page.nextCursor });
}
