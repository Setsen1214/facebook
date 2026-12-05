import "server-only";
import { explainTrust, type TrustPart } from "@/lib/trust-explain";
import { ok } from "@/server/http";
import { viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";
import type { TrustView } from "@/types/market";

// Trust score of one user (spec data 10.3, AC-M3-07). The row is written by
// compute_trust_score() in the DB; this reads it (Main users, RLS) and adds the Mongolian
// explanation built from the same breakdown. No row yet means the base formula applies
// to nothing: null, and the panel says "no score yet".

export type { TrustView };

export async function getTrust(userId: string): Promise<ApiResult<TrustView | null>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db
    .from("trust_scores").select("user_id, score, breakdown, computed_at").eq("user_id", userId).maybeSingle();
  if (error) throw new Error("trust: select failed");
  if (!data) return ok(null);
  const parts = (Array.isArray(data.breakdown) ? data.breakdown : []) as TrustPart[];
  return ok({ userId: data.user_id, score: data.score, parts, computedAt: data.computed_at, lines: explainTrust(parts) });
}
