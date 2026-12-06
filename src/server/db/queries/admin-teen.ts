import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import type { Database } from "@/types/database.types";
import { afterCursor, mergeAsc } from "./keyset";

// Staff teen queue reads (AC-M5-12, AC-M6-13) with the staff member's own client (RLS
// is_staff). Pending teen posts and groups form one queue in (created_at, id) order; the
// reported ones are a tier of their own. Only uuids go into the `in` filters.
type Db = SupabaseClient<Database>;

export type TeenQueueRow = { type: "post" | "group"; id: string; created_at: string; authorId: string; text: string };

export const REPORT_LIMIT = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Targets of the oldest REPORT_LIMIT open teen reports (keeps the id list, a URL, short; review N4). */
export async function openTeenReportIds(db: Db): Promise<string[]> {
  const { data, error } = await db.from("reports").select("target_id").eq("status", "open")
    .in("target_type", ["teen_post", "teen_group"]).order("created_at", { ascending: true }).limit(REPORT_LIMIT);
  if (error) throw new Error("admin-teen: queue failed");
  return [...new Set((data ?? []).flatMap((r) => (r.target_id && UUID.test(r.target_id) ? [r.target_id] : [])))];
}

/**
 * One tier of the queue: pending posts and groups that are (or are not) in `reported`,
 * oldest first after the cursor, at most `take` rows over both tables.
 */
export async function selectPendingTier(db: Db, reported: string[], inTier: boolean, after: Cursor | null, take: number): Promise<TeenQueueRow[]> {
  if (inTier && reported.length === 0) return [];
  const ids = `(${reported.join(",")})`;
  let posts = db.from("teen_posts").select("id, author_id, body, created_at").eq("status", "pending");
  let groups = db.from("teen_groups").select("id, created_by, name, created_at").eq("status", "pending");
  if (inTier) [posts, groups] = [posts.in("id", reported), groups.in("id", reported)];
  else if (reported.length) [posts, groups] = [posts.not("id", "in", ids), groups.not("id", "in", ids)];
  if (after) [posts, groups] = [posts.or(afterCursor(after, "asc")), groups.or(afterCursor(after, "asc"))];
  const [p, g] = await Promise.all([
    posts.order("created_at", { ascending: true }).order("id", { ascending: true }).limit(take),
    groups.order("created_at", { ascending: true }).order("id", { ascending: true }).limit(take),
  ]);
  if (p.error || g.error) throw new Error("admin-teen: queue failed");
  return mergeAsc<TeenQueueRow>(take,
    (p.data ?? []).map((r) => ({ type: "post", id: r.id, created_at: r.created_at, authorId: r.author_id, text: r.body })),
    (g.data ?? []).map((r) => ({ type: "group", id: r.id, created_at: r.created_at, authorId: r.created_by ?? "", text: r.name })));
}
