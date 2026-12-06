import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import type { Database } from "@/types/database.types";
import type { QueueItem } from "@/types/verification";
import { afterCursor } from "./keyset";

// Staff verification queries. Queue and names use the staff member's own client (RLS,
// aal2). Paths and the duplicate flag are not granted to clients, so the whitelisted
// admin service reads them with the service client (`ReviewRow`).
type Db = SupabaseClient<Database>;

export type ReviewRow = {
  id: string; user_id: string; status: string; submitted_at: string | null;
  front_path: string | null; selfie_path: string | null; flagged_duplicate: boolean;
};

/** Pending requests oldest first (submitted_at, id), `take` rows after the cursor (AC-M6-13). */
export async function selectQueue(db: Db, after: Cursor | null, take: number): Promise<QueueItem[]> {
  let query = db.from("verification_requests").select("id, user_id, submitted_at").eq("status", "pending").not("submitted_at", "is", null);
  if (after) query = query.or(afterCursor(after, "asc", "submitted_at"));
  const { data, error } = await query.order("submitted_at", { ascending: true }).order("id", { ascending: true }).limit(take);
  if (error) throw new Error("admin-verification: queue failed");
  const ids = [...new Set((data ?? []).map((r) => r.user_id))];
  const names = ids.length ? await db.from("profiles").select("id, display_name").in("id", ids) : { data: [] };
  const byId = new Map((names.data ?? []).map((p) => [p.id, p.display_name]));
  return (data ?? []).map((r) => ({
    id: r.id, userId: r.user_id, displayName: byId.get(r.user_id) ?? "", submittedAt: r.submitted_at ?? "",
  }));
}

/** Service client only. */
export async function selectReviewRow(service: Db, id: string): Promise<ReviewRow | null> {
  const { data, error } = await service
    .from("verification_requests")
    .select("id, user_id, status, submitted_at, front_path, selfie_path, flagged_duplicate")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("admin-verification: request read failed");
  return data;
}

export async function selectPersonOf(db: Db, userId: string) {
  const [p, pp] = await Promise.all([
    db.from("profiles").select("display_name").eq("id", userId).maybeSingle(),
    db.from("profile_private_staff").select("birthdate").eq("user_id", userId).maybeSingle(),
  ]);
  return { displayName: p.data?.display_name ?? "", birthdate: pp.data?.birthdate ?? null };
}

/** Service client only: marks a request whose images are gone from Storage. */
export async function markImagesPurged(service: Db, id: string): Promise<void> {
  const { error } = await service.from("verification_requests").update({ images_purged_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new Error("admin-verification: purge mark failed");
}

export type LockedUser = { userId: string; displayName: string; rejectionCount: number };

/** Users locked after three rejections (staff read, RLS). */
export async function selectLocked(db: Db, limit = 100): Promise<LockedUser[]> {
  const { data, error } = await db.from("verifications").select("user_id, rejection_count").eq("locked", true).limit(limit);
  if (error) throw new Error("admin-verification: locked read failed");
  const ids = (data ?? []).map((r) => r.user_id);
  const names = ids.length ? await db.from("profiles").select("id, display_name").in("id", ids) : { data: [] };
  const byId = new Map((names.data ?? []).map((p) => [p.id, p.display_name]));
  return (data ?? []).map((r) => ({ userId: r.user_id, displayName: byId.get(r.user_id) ?? "", rejectionCount: r.rejection_count }));
}
