import "server-only";
import { marketCopy } from "@/lib/i18n/copy/market";
import { DEAL_COLUMNS, dealError, REVIEW_COLUMNS, toDeal, toReview, type DealRow, type ReviewRow } from "@/server/db/queries/deals";
import { fail, ok } from "@/server/http";
import { openConversation } from "@/server/services/conversations.service";
import { verifiedViewer, viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";
import type { Deal, DealSummary, Review } from "@/types/market";

// Contact seller and deals (spec features M3, AC-M3-04, AC-M3-05). Contact opens a DM
// through open_conversation() (verified buyer, rules of AC-M2-22); the seller contacting
// their own listing is VALIDATION. start_deal() needs that conversation; confirm_deal()
// sets only the caller's confirmation and completes the deal when both have confirmed.

const m = marketCopy.errors;
const DEAL_ERRORS = { not_allowed: "FORBIDDEN", not_verified: "NOT_VERIFIED", no_conversation: "CONFLICT" } as const;

export async function contactSeller(listingId: string): Promise<ApiResult<{ conversationId: string; sellerId: string }>> {
  const who = await verifiedViewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db.from("listings").select("seller_id").eq("id", listingId).eq("status", "active").maybeSingle();
  if (error) throw new Error("deals: listing select failed");
  if (!data) return fail("NOT_FOUND");
  if (data.seller_id === uid) return fail("VALIDATION", { fields: { listingId: m.selfContact } });
  const conv = await openConversation(data.seller_id);
  return conv.ok ? ok({ conversationId: conv.data.conversationId, sellerId: data.seller_id }) : conv;
}

export async function startDeal(listingId: string): Promise<ApiResult<{ dealId: string; conversationId: string }>> {
  const contact = await contactSeller(listingId);
  if (!contact.ok) return contact;
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.rpc("start_deal", { p_listing: listingId });
  if (error) {
    if (error.code !== "42501") throw new Error("deals: start failed");
    return fail(DEAL_ERRORS[dealError(error.message)]);
  }
  return data ? ok({ dealId: data, conversationId: contact.data.conversationId }) : fail("FORBIDDEN");
}

export async function confirmDeal(dealId: string): Promise<ApiResult<Deal>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.rpc("confirm_deal", { p_deal: dealId });
  if (error) {
    if (error.code !== "42501") throw new Error("deals: confirm failed");
    return fail("FORBIDDEN");
  }
  return ok(toDeal(data as unknown as DealRow));
}

export type DealView = { deal: Deal; listingTitle: string | null; role: "seller" | "buyer"; reviews: Review[] };

/** One deal for a participant (RLS), with the listing title and the deal's reviews. */
export async function getDeal(dealId: string): Promise<ApiResult<DealView>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db.from("deals").select(`${DEAL_COLUMNS}, listings(title)`).eq("id", dealId).maybeSingle();
  if (error) throw new Error("deals: select failed");
  if (!data || ![data.seller_id, data.buyer_id].includes(uid)) return fail("NOT_FOUND");
  const reviews = await db.from("reviews").select(REVIEW_COLUMNS).eq("deal_id", dealId);
  if (reviews.error) throw new Error("deals: reviews select failed");
  const title = (data as { listings?: { title: string } | null }).listings?.title ?? null;
  return ok({
    deal: toDeal(data as DealRow),
    listingTitle: title,
    role: data.seller_id === uid ? "seller" : "buyer",
    reviews: ((reviews.data ?? []) as ReviewRow[]).map(toReview),
  });
}

/** The caller's deals as buyer or seller, newest first. RLS also lets staff read deals, so
 * the query and a second check keep only rows where the caller is a party. */
export async function listMyDeals(limit = 50): Promise<ApiResult<DealSummary[]>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db.from("deals").select(`${DEAL_COLUMNS}, listings(title)`)
    .or(`seller_id.eq.${uid},buyer_id.eq.${uid}`).order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error("deals: list failed");
  const rows = (data ?? []) as (DealRow & { listings?: { title: string } | null })[];
  return ok(rows.filter((r) => r.seller_id === uid || r.buyer_id === uid).map((r) => ({
    id: r.id,
    listingTitle: r.listings?.title ?? null,
    role: r.seller_id === uid ? "seller" : "buyer",
    completed: r.completed_at !== null,
    createdAt: r.created_at,
  })));
}
