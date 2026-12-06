import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import type { Database } from "@/types/database.types";
import { afterCursor } from "./keyset";

// Teen posts, images, comments and display names with the request-scoped client. RLS
// decides what the caller sees (teen_post_visible: friends or group members, own pending
// posts, staff). Each page asks for `take` rows (limit + 1) after the keyset cursor.
type Db = SupabaseClient<Database>;

export type TeenPostRow = {
  id: string; author_id: string; group_id: string | null; kind: string; body: string; status: string; has_images: boolean; created_at: string; is_demo?: boolean;
};
export type TeenCommentRow = { id: string; post_id: string; author_id: string; body: string; created_at: string };

const POST_COLUMNS = "id, author_id, group_id, kind, body, status, has_images, is_demo, created_at";

export async function postsPage(db: Db, cursor: Cursor | null, take: number, groupId?: string): Promise<TeenPostRow[]> {
  let query = db.from("teen_posts").select(POST_COLUMNS).in("status", ["visible", "pending"]);
  if (groupId) query = query.eq("group_id", groupId);
  if (cursor) query = query.or(afterCursor(cursor, "desc"));
  const { data, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(take);
  if (error) throw new Error("teen-content: posts page failed");
  return (data ?? []) as TeenPostRow[];
}

export async function insertPost(db: Db, fields: { author_id: string; group_id: string | null; kind: string; body: string; has_images: boolean }) {
  return db.from("teen_posts").insert(fields).select(POST_COLUMNS).single();
}

export async function insertImages(db: Db, postId: string, paths: string[]) {
  if (paths.length === 0) return { error: null };
  return db.from("teen_post_images").insert(paths.map((path, position) => ({ post_id: postId, path, position })));
}

export async function imagesOf(db: Db, postIds: string[]): Promise<{ post_id: string; path: string; position: number }[]> {
  if (postIds.length === 0) return [];
  const { data, error } = await db.from("teen_post_images").select("post_id, path, position").in("post_id", postIds).order("position");
  if (error) throw new Error("teen-content: images failed");
  return data ?? [];
}

/** Display names of teens the caller may see (others are simply missing). */
export async function namesOf(db: Db, ids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Map();
  const { data, error } = await db.from("teen_profiles").select("user_id, display_name").in("user_id", unique);
  if (error) throw new Error("teen-content: names failed");
  return new Map((data ?? []).map((r) => [r.user_id, r.display_name]));
}

export async function commentsOf(db: Db, postId: string, take: number): Promise<TeenCommentRow[]> {
  const { data, error } = await db.from("teen_comments").select("id, post_id, author_id, body, created_at")
    .eq("post_id", postId).eq("status", "visible").order("created_at").limit(take);
  if (error) throw new Error("teen-content: comments failed");
  return data ?? [];
}

export async function insertComment(db: Db, fields: { post_id: string; author_id: string; body: string }) {
  return db.from("teen_comments").insert(fields).select("id, post_id, author_id, body, created_at").single();
}
