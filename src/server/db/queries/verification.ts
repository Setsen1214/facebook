import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

// Verification queries with the request-scoped client (owner rows; RLS applies).
type Db = SupabaseClient<Database>;

export type MyVerification = { verified: boolean; locked: boolean; rejection_count: number };
export type MyRequest = {
  id: string; status: string; submitted_at: string | null; reason_code: string | null; reason_note: string | null;
};

export async function selectMyVerification(db: Db, uid: string): Promise<MyVerification | null> {
  const { data, error } = await db.from("verifications").select("verified, locked, rejection_count").eq("user_id", uid).maybeSingle();
  if (error) throw new Error("verification: select failed");
  return data;
}

export async function selectMyLatestRequest(db: Db, uid: string): Promise<MyRequest | null> {
  const { data, error } = await db
    .from("verification_requests")
    .select("id, status, submitted_at, reason_code, reason_note")
    .eq("user_id", uid)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("verification: request select failed");
  return data;
}

export async function insertConsent(db: Db, uid: string, version: string): Promise<void> {
  const { error } = await db.from("consents").insert({ user_id: uid, kind: "id_verification", version });
  if (error) throw new Error("verification: consent insert failed");
}

/** Inserts the owner's draft request; returns its id, or null when RLS refuses it. */
export async function insertDraft(db: Db, uid: string): Promise<string | null> {
  const { data, error } = await db.from("verification_requests").insert({ user_id: uid }).select("id").single();
  return error ? null : data.id;
}

export async function submitDraft(db: Db, requestId: string, front: string, selfie: string) {
  const { error } = await db.rpc("submit_verification", { p_request: requestId, p_front: front, p_selfie: selfie });
  return error?.code ?? null;
}
