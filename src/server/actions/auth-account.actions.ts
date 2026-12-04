"use server";

import { cookies } from "next/headers";
import { logger } from "@/lib/logger";
import { REAUTH_COOKIE, REAUTH_TTL_SEC } from "@/lib/reauth";
import { fail, failFromError, ok } from "@/server/http";
import * as svc from "@/server/services/auth-account.service";
import { accountPasswordSchema } from "@/server/validators/auth-password.schema";
import { fieldsFrom } from "@/server/validators/auth.schema";
import type { ApiResult } from "@/types/api";
import type { DeleteAccountResult, Empty } from "@/types/auth";

// Thin adapters for delete, cancel and export re-authentication (AC-M1-19, AC-M1-20).

const toObject = (input: unknown) => (input instanceof FormData ? Object.fromEntries(input) : input);

async function guard<T>(name: string, run: () => Promise<ApiResult<T>>): Promise<ApiResult<T>> {
  try {
    return await run();
  } catch (error) {
    logger.error(`action.${name} failed`, { errorName: error instanceof Error ? error.name : "unknown" });
    return failFromError(error);
  }
}

export async function deleteAccount(input: unknown): Promise<ApiResult<DeleteAccountResult>> {
  const parsed = accountPasswordSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("deleteAccount", () => svc.deleteAccount(parsed.data));
}

export async function cancelDeletion(): Promise<ApiResult<Empty>> {
  return guard("cancelDeletion", svc.cancelDeletion);
}

/** Re-auth for export: on success sets a 10-minute HttpOnly cookie, never returns the token. */
export async function reauthenticate(input: unknown): Promise<ApiResult<Empty>> {
  const parsed = accountPasswordSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("reauthenticate", async () => {
    const result = await svc.reauthenticate(parsed.data, Date.now() / 1000);
    if (!result.ok) return result;
    (await cookies()).set(REAUTH_COOKIE, result.data.token, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/api/me",
      maxAge: REAUTH_TTL_SEC,
    });
    return ok({});
  });
}
