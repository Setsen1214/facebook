"use server";

import { runAction } from "@/server/actions/run-action";
import * as deals from "@/server/services/deals.service";
import * as reviews from "@/server/services/reviews.service";
import { confirmDealSchema, startDealSchema, submitReviewSchema } from "@/server/validators/market.schema";
import type { ApiResult } from "@/types/api";
import type { Deal, Review } from "@/types/market";

// Contact, deal and review adapters (spec features M3 startDeal / confirmDeal /
// submitReview, AC-M3-04..06). Contact and start need a verified buyer; self is VALIDATION.

export async function contactSeller(input: unknown): Promise<ApiResult<{ conversationId: string; sellerId: string }>> {
  return runAction("contactSeller", startDealSchema, input, (data) => deals.contactSeller(data.listingId));
}

export async function startDeal(input: unknown): Promise<ApiResult<{ dealId: string; conversationId: string }>> {
  return runAction("startDeal", startDealSchema, input, (data) => deals.startDeal(data.listingId));
}

export async function confirmDeal(input: unknown): Promise<ApiResult<Deal>> {
  return runAction("confirmDeal", confirmDealSchema, input, (data) => deals.confirmDeal(data.dealId));
}

export async function submitReview(input: unknown): Promise<ApiResult<Review>> {
  return runAction("submitReview", submitReviewSchema, input, (data) => reviews.submitReview(data));
}
