import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

// Post queries with the request-scoped client (posts RLS: visible, not blocked, author not
// banned; the author always sees own posts). Writes return the Postgres error code.
type Db = SupabaseClient<Database>;

export const POST_COLUMNS =
  "id, author_id, business_id, kind, body, repost_of, status, moderation_reason, like_count, comment_count, edited_at, created_at";

export type PostRow = {
  id: string; author_id: string; business_id: string | null; kind: string; body: string; repost_of: string | null;
  like_count: number; comment_count: number; edited_at: string | null; created_at: string;
  status?: string; moderation_reason?: string | null;
};
export type ImageRow = { post_id: string; path: string; position: number };
type Write = { row: PostRow | null; code: string | null };

export async function selectPostsByIds(db: Db, ids: string[]): Promise<PostRow[]> {
  if (ids.length === 0) return [];
  const { data, error } = await db.from("posts").select(POST_COLUMNS).in("id", ids);
  if (error) throw new Error("posts: select failed");
  return data ?? [];
}

export async function selectImages(db: Db, postIds: string[]): Promise<ImageRow[]> {
  if (postIds.length === 0) return [];
  const { data, error } = await db.from("post_images").select("post_id, path, position").in("post_id", postIds).order("position");
  if (error) throw new Error("posts: images select failed");
  return data ?? [];
}

/** Ids among `ids` that the caller liked (own likes only, RLS). */
export async function selectLikedIds(db: Db, uid: string, type: "post" | "comment", ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const { data, error } = await db.from("likes").select("target_id").eq("user_id", uid).eq("target_type", type).in("target_id", ids);
  if (error) throw new Error("posts: likes select failed");
  return new Set((data ?? []).map((r) => r.target_id));
}

export async function insertPost(
  db: Db,
  fields: { body: string; kind: string; business_id: string | null; repost_of: string | null },
): Promise<Write> {
  const { data, error } = await db.from("posts").insert(fields).select(POST_COLUMNS).single();
  return { row: data ?? null, code: error ? (error.code ?? "unknown") : null };
}

export async function insertImages(db: Db, postId: string, paths: string[]): Promise<boolean> {
  if (paths.length === 0) return true;
  const rows = paths.map((path, position) => ({ post_id: postId, path, position }));
  const { error } = await db.from("post_images").insert(rows);
  return !error;
}

/** Owner update (body within the edit window, or status 'removed'); row null when absent. */
export async function updateOwnPost(db: Db, uid: string, id: string, patch: { body?: string; status?: "removed" }): Promise<Write> {
  const { data, error } = await db.from("posts").update(patch).eq("id", id).eq("author_id", uid).select(POST_COLUMNS).maybeSingle();
  return { row: data ?? null, code: error ? (error.code ?? "unknown") : null };
}

export async function canRepost(db: Db, postId: string): Promise<boolean> {
  const { data, error } = await db.rpc("can_repost", { p_post: postId });
  if (error) throw new Error("posts: can_repost failed");
  return data === true;
}

export async function ownsBusiness(db: Db, businessId: string): Promise<boolean> {
  const { data, error } = await db.rpc("owns_business", { p_business: businessId });
  if (error) throw new Error("posts: owns_business failed");
  return data === true;
}
