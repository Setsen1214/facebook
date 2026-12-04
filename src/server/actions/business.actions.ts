"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/businesses.service";
import { createBusinessSchema, deleteProductSchema, updateBusinessSchema, upsertProductSchema } from "@/server/validators/business.schema";
import type { ApiResult } from "@/types/api";
import type { Business, Product } from "@/types/business";

// Business and product adapters (spec features M2, AC-M2-02, AC-M2-03). Create needs a
// verified user (NOT_VERIFIED); a fourth business is CONFLICT.

export async function createBusiness(input: unknown): Promise<ApiResult<Business>> {
  return runAction("createBusiness", createBusinessSchema, input, (data) => svc.createBusiness(data));
}

export async function updateBusiness(input: unknown): Promise<ApiResult<Business>> {
  return runAction("updateBusiness", updateBusinessSchema, input, (data) => svc.updateBusiness(data));
}

export async function upsertProduct(input: unknown): Promise<ApiResult<Product>> {
  return runAction("upsertProduct", upsertProductSchema, input, (data) => svc.upsertProduct(data));
}

export async function deleteProduct(input: unknown): Promise<ApiResult<{ id: string }>> {
  return runAction("deleteProduct", deleteProductSchema, input, (data) => svc.deleteProduct(data.id));
}
