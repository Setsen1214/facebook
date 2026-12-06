import type { SupabaseClient } from "@supabase/supabase-js";
import { AVATARS_BUCKET, publicUrl } from "@/server/db/storage";
import type { Database } from "@/types/database.types";
import type { AuthorSummary } from "@/types/post";

// Author summaries for lists (posts, comments, messages, notifications, search). Profiles
// RLS applies: a profile the viewer may not see is absent and gets a blank summary.
// The badge comes from verified_public (AC-M1-40); demo accounts carry isDemo (AC-M6-16).
type Db = SupabaseClient<Database>;

export type ProfileRow = { id: string; handle: string; display_name: string; avatar_path: string | null; is_demo?: boolean };

export const blankAuthor = (id: string): AuthorSummary => ({ id, handle: "", displayName: "", avatarUrl: null, verified: false });

export function toAuthor(db: Db, row: ProfileRow, verified: boolean): AuthorSummary {
  return {
    id: row.id,
    handle: row.handle,
    displayName: row.display_name,
    avatarUrl: publicUrl(db, AVATARS_BUCKET, row.avatar_path),
    verified,
    ...(row.is_demo ? { isDemo: true } : {}),
  };
}

/** Verified ids among `ids`. */
export async function selectVerified(db: Db, ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const { data, error } = await db.from("verified_public").select("user_id").in("user_id", ids);
  if (error) throw new Error("authors: verified select failed");
  return new Set((data ?? []).map((r) => r.user_id as string));
}

export async function fetchAuthors(db: Db, ids: (string | null)[]): Promise<Map<string, AuthorSummary>> {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (unique.length === 0) return new Map();
  const [profiles, verified] = await Promise.all([
    db.from("profiles").select("id, handle, display_name, avatar_path, is_demo").in("id", unique),
    selectVerified(db, unique),
  ]);
  if (profiles.error) throw new Error("authors: profiles select failed");
  const map = new Map<string, AuthorSummary>();
  for (const row of profiles.data ?? []) map.set(row.id, toAuthor(db, row, verified.has(row.id)));
  return map;
}

export const authorOf = (map: Map<string, AuthorSummary>, id: string) => map.get(id) ?? blankAuthor(id);
