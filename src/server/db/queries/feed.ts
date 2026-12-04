import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import type { Database } from "@/types/database.types";
import type { BusinessRow } from "./businesses";
import type { PostRow } from "./posts";

// Feed and search reads (spec data 1, AC-M2-10, AC-M2-11, AC-M2-13). All run as security
// invoker functions, so the table policies apply (blocks, bans, teen isolation). Each asks
// for `take` rows (limit + 1) after the keyset cursor. 22023 = query not 2-80 characters.
type Db = SupabaseClient<Database>;

export type FeedRow = PostRow & { tier: number };
export type PersonRow = { id: string; handle: string; display_name: string; avatar_path: string | null; city: string | null; created_at: string };
type Read<T> = { rows: T[]; code: string | null };

const after = (cursor: Cursor | null) => ({ p_ts: cursor?.ts, p_id: cursor?.id });
const read = <T>(data: T[] | null, error: { code?: string } | null): Read<T> => ({
  rows: data ?? [],
  code: error ? (error.code ?? "unknown") : null,
});

export async function feedPage(db: Db, cursor: Cursor | null, take: number): Promise<FeedRow[]> {
  const { data, error } = await db.rpc("feed_page", { p_limit: take, p_tier: cursor?.tier, ...after(cursor) });
  if (error) throw new Error("feed: feed_page failed");
  return data ?? [];
}

export async function searchPeople(db: Db, q: string, cursor: Cursor | null, take: number): Promise<Read<PersonRow>> {
  const { data, error } = await db.rpc("search_people", { p_q: q, p_limit: take, ...after(cursor) });
  return read(data, error);
}

export async function searchPosts(db: Db, q: string, kind: string | undefined, cursor: Cursor | null, take: number): Promise<Read<PostRow>> {
  const { data, error } = await db.rpc("search_posts", { p_q: q, p_kind: kind, p_limit: take, ...after(cursor) });
  return read(data, error);
}

export async function searchBusinesses(db: Db, q: string, cursor: Cursor | null, take: number): Promise<Read<BusinessRow>> {
  const { data, error } = await db.rpc("search_businesses", { p_q: q, p_limit: take, ...after(cursor) });
  return read(data, error);
}
