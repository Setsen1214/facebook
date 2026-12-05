import type { Deal, Review } from "@/types/market";

// Deal and review rows to API shapes (deals RLS: participants and staff).
export const DEAL_COLUMNS =
  "id, listing_id, seller_id, buyer_id, conversation_id, seller_confirmed_at, buyer_confirmed_at, completed_at, created_at";
export const REVIEW_COLUMNS = "id, deal_id, author_id, subject_id, stars, body, created_at";

export type DealRow = {
  id: string; listing_id: string; seller_id: string; buyer_id: string; conversation_id: string | null;
  seller_confirmed_at: string | null; buyer_confirmed_at: string | null; completed_at: string | null; created_at: string;
};
export type ReviewRow = { id: string; deal_id: string; author_id: string; subject_id: string; stars: number; body: string | null; created_at: string };

export const toDeal = (r: DealRow): Deal => ({
  id: r.id,
  listingId: r.listing_id,
  sellerId: r.seller_id,
  buyerId: r.buyer_id,
  conversationId: r.conversation_id,
  sellerConfirmedAt: r.seller_confirmed_at,
  buyerConfirmedAt: r.buyer_confirmed_at,
  completedAt: r.completed_at,
  createdAt: r.created_at,
});

export const toReview = (r: ReviewRow): Review => ({
  id: r.id, dealId: r.deal_id, authorId: r.author_id, subjectId: r.subject_id, stars: r.stars, body: r.body, createdAt: r.created_at,
});

/** Stable error key of a deal function ("start_deal: no_conversation" -> "no_conversation"). */
export function dealError(message: string | undefined): "not_allowed" | "not_verified" | "no_conversation" {
  if (message?.includes(": not_verified")) return "not_verified";
  if (message?.includes(": no_conversation")) return "no_conversation";
  return "not_allowed";
}
