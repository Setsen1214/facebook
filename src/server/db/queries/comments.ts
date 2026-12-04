import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import type { Database } from "@/types/database.types";
import { afterCursor } from "./keyset";

// Comment queries with the request-scoped client (comments RLS: as the parent post, not
// blocked, visible; authors see their own). Oldest first, keyset (created_at, id).
type Db = SupabaseClient<Database>;

export const COMMENT_COLUMNS = "id, post_id, parent_id, author_id, body, status, moderation_reason, like_count, created_at";

export type CommentRow = {
  id: string; post_id: string; parent_id: string | null; author_id: string; body: string;
  status: string; moderation_reason: string | null; like_count: number; created_at: string;
};

export async function selectComment(db: Db, id: string): Promise<CommentRow | null> {
  const { data, error } = await db.from("comments").select(COMMENT_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error("comments: select failed");
  return data;
}

/** Top-level comments of a post (parentId null) or replies of one comment. */
export async function selectPage(
  db: Db,
  where: { postId: string; parentId: string | null },
  cursor: Cursor | null,
  take: number,
): Promise<CommentRow[]> {
  let query = db.from("comments").select(COMMENT_COLUMNS).eq("post_id", where.postId);
  query = where.parentId ? query.eq("parent_id", where.parentId) : query.is("parent_id", null);
  if (cursor) query = query.or(afterCursor(cursor, "asc"));
  const { data, error } = await query.order("created_at", { ascending: true }).order("id", { ascending: true }).limit(take);
  if (error) throw new Error("comments: page select failed");
  return data ?? [];
}

export async function insertComment(
  db: Db,
  fields: { post_id: string; parent_id: string | null; body: string },
): Promise<{ row: CommentRow | null; code: string | null }> {
  const { data, error } = await db.from("comments").insert(fields).select(COMMENT_COLUMNS).single();
  return { row: data ?? null, code: error ? (error.code ?? "unknown") : null };
}

/** Deletes when the caller is the author, the post author or staff (RLS); true when deleted. */
export async function deleteComment(db: Db, id: string): Promise<boolean> {
  const { data, error } = await db.from("comments").delete().eq("id", id).select("id");
  if (error) throw new Error("comments: delete failed");
  return (data ?? []).length > 0;
}
