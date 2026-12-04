import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import type { Database } from "@/types/database.types";
import { afterCursor } from "./keyset";

// admin_audit_log reads (RLS: admin only). Keyset paging, newest first.
type Db = SupabaseClient<Database>;

export type AuditRow = {
  id: string;
  created_at: string;
  actor_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  details: unknown;
};

export async function selectAuditPage(db: Db, limit: number, after: Cursor | null): Promise<AuditRow[]> {
  let query = db
    .from("admin_audit_log")
    .select("id, created_at, actor_id, action, target_type, target_id, details")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  // The cursor was validated by lib/cursor (ISO time and uuid), so the filter is safe.
  if (after) query = query.or(afterCursor(after, "desc"));
  const { data, error } = await query;
  if (error) throw new Error("audit: select failed");
  return data ?? [];
}
