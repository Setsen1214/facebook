"use server";

import { logger } from "@/lib/logger";
import { fail, failFromError } from "@/server/http";
import * as review from "@/server/services/admin-verification-decide.service";
import * as svc from "@/server/services/verification.service";
import { fieldsFrom } from "@/server/validators/auth.schema";
import { consentSchema, decideSchema, idImageSchema, submitSchema, unlockSchema } from "@/server/validators/verification.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// Thin adapters (spec 4.2) for ID verification: user steps and staff decisions.
// File bytes, register numbers and image paths are never logged.

const toObject = (input: unknown) => (input instanceof FormData ? Object.fromEntries(input) : input);

async function guard<T>(name: string, run: () => Promise<ApiResult<T>>): Promise<ApiResult<T>> {
  try {
    return await run();
  } catch (error) {
    logger.error(`action.${name} failed`, { errorName: error instanceof Error ? error.name : "unknown" });
    return failFromError(error);
  }
}

/** Consent step: logs the id_verification consent and opens the draft request. */
export async function startVerification(input: unknown): Promise<ApiResult<{ requestId: string }>> {
  const parsed = consentSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("startVerification", () => svc.startVerification());
}

/** FormData { kind: 'front' | 'selfie', file }. Size, type and magic bytes checked here. */
export async function uploadIdImage(input: unknown): Promise<ApiResult<{ path: string }>> {
  const parsed = await idImageSchema.safeParseAsync(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("uploadIdImage", () => svc.uploadIdImage(parsed.data));
}

export async function submitVerification(input: unknown): Promise<ApiResult<{ requestId: string }>> {
  const parsed = submitSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("submitVerification", () => svc.submitVerification(parsed.data.frontPath, parsed.data.selfiePath));
}

/** Staff. registerNumber is only hashed (HMAC) in the service. */
export async function decideVerification(input: unknown): Promise<ApiResult<{ result: string }>> {
  const parsed = decideSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("decideVerification", () => review.decideVerification(parsed.data));
}

/** Admin. */
export async function unlockVerification(input: unknown): Promise<ApiResult<Empty>> {
  const parsed = unlockSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("unlockVerification", () => review.unlockVerification(parsed.data));
}
