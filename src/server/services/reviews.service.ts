import "server-only";
import { REVIEW_COLUMNS, toReview, type ReviewRow } from "@/server/db/queries/deals";
import { fail, ok } from "@/server/http";
import { viewer } from "@/server/services/viewer.service";
import type { SubmitReviewInput } from "@/server/validators/market.schema";
import type { ApiResult } from "@/types/api";
import type { Review } from "@/types/market";

// Reviews (spec features M3, AC-M3-06). A party of a completed deal reviews the
// counterparty once: before completion is CONFLICT, a second review is CONFLICT, a
// non-party is NOT_FOUND (RLS hides the deal). No edit exists.

export async function submitReview(input: SubmitReviewInput): Promise<ApiResult<Review>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const deal = await db.from("deals").select("seller_id, buyer_id, completed_at").eq("id", input.dealId).maybeSingle();
  if (deal.error) throw new Error("reviews: deal select failed");
  const d = deal.data;
  if (!d || ![d.seller_id, d.buyer_id].includes(uid)) return fail("NOT_FOUND");
  if (!d.completed_at) return fail("CONFLICT");
  const subject = d.seller_id === uid ? d.buyer_id : d.seller_id;
  const { data, error } = await db
    .from("reviews").insert({ deal_id: input.dealId, author_id: uid, subject_id: subject, stars: input.stars, body: input.body })
    .select(REVIEW_COLUMNS).single();
  if (error) return fail(error.code === "23505" ? "CONFLICT" : error.code === "42501" ? "FORBIDDEN" : "INTERNAL");
  return ok(toReview(data as ReviewRow));
}

/** Newest reviews received by a user (trust panel), at most 20. */
export async function listReviewsFor(userId: string): Promise<ApiResult<Review[]>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db
    .from("reviews").select(REVIEW_COLUMNS).eq("subject_id", userId)
    .order("created_at", { ascending: false }).limit(20);
  if (error) throw new Error("reviews: select failed");
  return ok(((data ?? []) as ReviewRow[]).map(toReview));
}
