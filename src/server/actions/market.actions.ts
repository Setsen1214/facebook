"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/listings.service";
import { createListingSchema, markSoldSchema, updateListingSchema } from "@/server/validators/market.schema";
import type { ApiResult } from "@/types/api";
import type { Listing } from "@/types/market";

// Listing adapters (spec features M3 createListing / updateListing / markSold, AC-M3-01,
// AC-M3-02). Create needs a verified user (NOT_VERIFIED) and is rate limited.

export async function createListing(input: unknown): Promise<ApiResult<Listing>> {
  return runAction("createListing", createListingSchema, input, (data) => svc.createListing(data));
}

export async function updateListing(input: unknown): Promise<ApiResult<Listing>> {
  return runAction("updateListing", updateListingSchema, input, (data) => svc.updateListing(data));
}

export async function markSold(input: unknown): Promise<ApiResult<Listing>> {
  return runAction("markSold", markSoldSchema, input, (data) => svc.markSold(data.id, data.sold));
}
