import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import type { Database } from "@/types/database.types";
import { afterCursor } from "./keyset";

// Notification queries with the request-scoped client (RLS: own rows only; the owner may
// set read_at). Newest first, keyset (created_at, id).
type Db = SupabaseClient<Database>;

export type NotificationRow = {
  id: string; type: string; actor_id: string | null; target_type: string | null; target_id: string | null;
  read_at: string | null; created_at: string;
};

export async function selectPage(db: Db, cursor: Cursor | null, take: number): Promise<NotificationRow[]> {
  let query = db.from("notifications").select("id, type, actor_id, target_type, target_id, read_at, created_at");
  if (cursor) query = query.or(afterCursor(cursor, "desc"));
  const { data, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(take);
  if (error) throw new Error("notifications: page select failed");
  return data ?? [];
}

export async function countUnread(db: Db): Promise<number> {
  const { count, error } = await db.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
  if (error) throw new Error("notifications: count failed");
  return count ?? 0;
}

/** Marks the given (or all) unread notifications read; returns how many changed. */
export async function markRead(db: Db, ids: string[] | undefined): Promise<number> {
  let query = db.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (ids) query = query.in("id", ids);
  const { data, error } = await query.select("id");
  if (error) throw new Error("notifications: mark read failed");
  return (data ?? []).length;
}

const MODERATED: Record<string, "posts" | "comments" | "businesses"> = { post: "posts", comment: "comments", business: "businesses" };

/**
 * Staff reasons on the caller's own hidden or removed content, for "system"
 * notifications (AC-M2-21: the author sees the reason). RLS: owners read their own rows.
 */
export async function selectModerationReasons(db: Db, targets: { type: string; id: string }[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const [type, table] of Object.entries(MODERATED)) {
    const ids = targets.filter((t) => t.type === type).map((t) => t.id);
    if (ids.length === 0) continue;
    const { data, error } = await db.from(table).select("id, moderation_reason").in("id", ids);
    if (error) throw new Error("notifications: reasons failed");
    for (const r of data ?? []) if (r.moderation_reason) out.set(r.id, r.moderation_reason);
  }
  return out;
}
