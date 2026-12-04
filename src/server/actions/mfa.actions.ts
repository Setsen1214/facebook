"use server";

import { logger } from "@/lib/logger";
import { fail, failFromError } from "@/server/http";
import * as svc from "@/server/services/mfa.service";
import { mfaCodeSchema, mfaEnrollVerifySchema } from "@/server/validators/admin.schema";
import { fieldsFrom } from "@/server/validators/auth.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// Thin adapters for TOTP enrol, challenge and opt-out (AC-M1-15).

const toObject = (input: unknown) => (input instanceof FormData ? Object.fromEntries(input) : input);

async function guard<T>(name: string, run: () => Promise<ApiResult<T>>): Promise<ApiResult<T>> {
  try {
    return await run();
  } catch (error) {
    logger.error(`action.${name} failed`, { errorName: error instanceof Error ? error.name : "unknown" });
    return failFromError(error);
  }
}

export async function startMfaEnroll(): Promise<ApiResult<svc.EnrollData>> {
  return guard("startMfaEnroll", svc.startEnroll);
}

export async function verifyMfaEnroll(input: unknown): Promise<ApiResult<Empty>> {
  const parsed = mfaEnrollVerifySchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("verifyMfaEnroll", () => svc.verifyEnroll(parsed.data));
}

export async function verifyMfaChallenge(input: unknown): Promise<ApiResult<Empty>> {
  const parsed = mfaCodeSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("verifyMfaChallenge", () => svc.verifyChallenge(parsed.data));
}

export async function disableMfa(): Promise<ApiResult<Empty>> {
  return guard("disableMfa", svc.disableMfa);
}
