import { NextResponse } from "next/server";
import { errorMessage } from "@/lib/i18n/copy/errors";
import type { ApiResult, ErrorCode, FieldErrors } from "@/types/api";

/** HTTP status for each error code (route handlers only; actions return the object). */
export const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  NOT_VERIFIED: 403,
  AGE_RESTRICTED: 403,
  SUSPENDED: 403,
  MFA_REQUIRED: 401,
  INTERNAL: 500,
};

export type FailOptions = {
  fields?: FieldErrors;
  retryAfterSec?: number;
};

export function ok<T>(data: T): ApiResult<T> {
  return { ok: true, data };
}

/** Builds an error result. The message comes from i18n, never from an Error or the DB. */
export function fail(code: ErrorCode, options: FailOptions = {}): ApiResult<never> {
  const error: { code: ErrorCode; message: string } & FailOptions = {
    code,
    message: errorMessage(code),
  };
  if (options.fields && Object.keys(options.fields).length > 0) error.fields = options.fields;
  if (code === "RATE_LIMITED" && options.retryAfterSec !== undefined) {
    error.retryAfterSec = Math.max(1, Math.ceil(options.retryAfterSec));
  }
  return { ok: false, error };
}

/** Any thrown value becomes INTERNAL. The original message and stack are dropped. */
export function failFromError(error: unknown): ApiResult<never> {
  void error; // logged by the caller through lib/logger, never returned
  return fail("INTERNAL");
}

export function statusFor<T>(result: ApiResult<T>, okStatus = 200): number {
  return result.ok ? okStatus : STATUS_BY_CODE[result.error.code];
}

/** Wraps a result as a JSON response with the matching status (route handlers). */
export function toResponse<T>(result: ApiResult<T>, okStatus = 200) {
  const headers: Record<string, string> = {};
  if (!result.ok && result.error.retryAfterSec !== undefined) {
    headers["Retry-After"] = String(result.error.retryAfterSec);
  }
  return NextResponse.json(result, { status: statusFor(result, okStatus), headers });
}

/** Failure for a DB insert error code: PT429 = DB rate-limit trigger (launch fix M3), 42501 = RLS. */
export function writeFail(code: string | null): ApiResult<never> {
  if (code === "PT429") return fail("RATE_LIMITED", { retryAfterSec: 60 });
  return fail(code === "42501" ? "FORBIDDEN" : "INTERNAL");
}
