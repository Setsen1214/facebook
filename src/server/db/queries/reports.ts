import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import type { Database } from "@/types/database.types";
import { afterCursor } from "./keyset";

// Reporter-side report queries with the request-scoped client. Column grants hide the
// snapshot and the decision details from reporters; staff read those only through
// report_details(id) with their own aal2 session (admin-reports service).
type Db = SupabaseClient<Database>;

export type OwnReportRow = {
  id: string; target_type: string; target_id: string; reason: string; status: string; created_at: string; decided_at: string | null;
};

export async function insertReport(
  db: Db,
  fields: { reporter_id: string; target_type: string; target_id: string; reason: string; note: string | null },
): Promise<{ id: string | null; code: string | null }> {
  const { data, error } = await db.from("reports").insert(fields).select("id").single();
  return { id: data?.id ?? null, code: error ? (error.code ?? "unknown") : null };
}

export async function selectOwnPage(db: Db, uid: string, cursor: Cursor | null, take: number): Promise<OwnReportRow[]> {
  let query = db
    .from("reports").select("id, target_type, target_id, reason, status, created_at, decided_at").eq("reporter_id", uid);
  if (cursor) query = query.or(afterCursor(cursor, "desc"));
  const { data, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(take);
  if (error) throw new Error("reports: own select failed");
  return data ?? [];
}
