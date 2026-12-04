import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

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
export type AuditKey = { createdAt: string; id: string };

export async function selectAuditPage(db: Db, limit: number, after: AuditKey | null): Promise<AuditRow[]> {
  let query = db
    .from("admin_audit_log")
    .select("id, created_at, actor_id, action, target_type, target_id, details")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  if (after) {
    // Values are validated by the service (ISO time and uuid), so the filter is safe.
    query = query.or(`created_at.lt.${after.createdAt},and(created_at.eq.${after.createdAt},id.lt.${after.id})`);
  }
  const { data, error } = await query;
  if (error) throw new Error("audit: select failed");
  return data ?? [];
}
