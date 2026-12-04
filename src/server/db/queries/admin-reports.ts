import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import type { Database } from "@/types/database.types";
import { afterCursor } from "./keyset";

// Staff report queue (AC-M2-19, AC-M2-20) with the staff member's own aal2 client (RLS
// is_staff). Two tiers: urgent first, then the rest; each oldest first. Snapshot and
// decision fields are not granted to clients: staff read them through report_details().
type Db = SupabaseClient<Database>;

export type QueueRow = {
  id: string; reporter_id: string; target_type: string; target_id: string; reason: string; note: string | null;
  priority: string; status: string; created_at: string; decided_at: string | null;
};
const COLUMNS = "id, reporter_id, target_type, target_id, reason, note, priority, status, created_at, decided_at";

export async function selectQueueTier(db: Db, urgent: boolean, after: Cursor | null, take: number): Promise<QueueRow[]> {
  let query = db.from("reports").select(COLUMNS).eq("status", "open");
  query = urgent ? query.eq("priority", "urgent") : query.neq("priority", "urgent");
  if (after) query = query.or(afterCursor(after, "asc"));
  const { data, error } = await query.order("created_at", { ascending: true }).order("id", { ascending: true }).limit(take);
  if (error) throw new Error("admin-reports: queue failed");
  return data ?? [];
}

/** report_details(id): staff only in the DB (aal2). Null when missing. */
export async function reportDetails(db: Db, id: string): Promise<(QueueRow & { snapshot: unknown; decision_reason: string | null }) | null> {
  const { data, error } = await db.rpc("report_details", { p_id: id });
  if (error) throw new Error(error.code === "42501" ? "admin-reports: forbidden" : "admin-reports: details failed");
  return (data as never) ?? null;
}

export async function decide(db: Db, input: { id: string; decision: string; reason: string; contentAction?: string }) {
  const { error } = await db.rpc("decide_report", {
    p_id: input.id, p_decision: input.decision, p_reason: input.reason, p_content_action: input.contentAction ?? undefined,
  });
  return error ? (error.code ?? "unknown") : null;
}
