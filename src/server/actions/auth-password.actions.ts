"use server";

import { headers } from "next/headers";
import type { z } from "zod";
import { clientIp } from "@/lib/hmac";
import { logger } from "@/lib/logger";
import { fail, failFromError } from "@/server/http";
import * as svc from "@/server/services/auth-password.service";
import { changeEmailSchema, changePasswordSchema, resetPasswordSchema } from "@/server/validators/auth-password.schema";
import { emailOnlySchema, fieldsFrom } from "@/server/validators/auth.schema";
import type { ApiResult } from "@/types/api";
import type { ChangeEmailResult, Empty } from "@/types/auth";

// Thin adapters for password, email and verification flows (spec features M1).

const toObject = (input: unknown) => (input instanceof FormData ? Object.fromEntries(input) : input);

async function requestIp(): Promise<string> {
  return clientIp((await headers()).get("x-forwarded-for"));
}

async function run<S extends z.ZodType, T>(
  name: string,
  schema: S,
  input: unknown,
  call: (data: z.infer<S>) => Promise<ApiResult<T>>,
): Promise<ApiResult<T>> {
  const parsed = schema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  try {
    return await call(parsed.data);
  } catch (error) {
    logger.error(`action.${name} failed`, { errorName: error instanceof Error ? error.name : "unknown" });
    return failFromError(error);
  }
}

export async function requestPasswordReset(input: unknown): Promise<ApiResult<Empty>> {
  return run("requestPasswordReset", emailOnlySchema, input, async (d) => svc.requestPasswordReset(d, { ip: await requestIp() }));
}

export async function resendVerification(input: unknown): Promise<ApiResult<Empty>> {
  return run("resendVerification", emailOnlySchema, input, async (d) => svc.resendVerification(d, { ip: await requestIp() }));
}

export async function resetPassword(input: unknown): Promise<ApiResult<Empty>> {
  return run("resetPassword", resetPasswordSchema, input, svc.resetPassword);
}

export async function changePassword(input: unknown): Promise<ApiResult<Empty>> {
  return run("changePassword", changePasswordSchema, input, svc.changePassword);
}

export async function changeEmail(input: unknown): Promise<ApiResult<ChangeEmailResult>> {
  return run("changeEmail", changeEmailSchema, input, svc.changeEmail);
}
