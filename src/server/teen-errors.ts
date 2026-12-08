import { teenErrors, type TeenErrorKey } from "@/lib/i18n/copy/teen-errors";
import { fail } from "@/server/http";
import type { ApiResult, ErrorCode } from "@/types/api";

// Maps exception texts of the m5 SQL functions to an API error with a Mongolian `form`
// message. Unknown texts become INTERNAL; the raw DB message never reaches the client.

const CODE_BY_KEY: Record<TeenErrorKey, ErrorCode> = {
  teen_space_off: "NOT_FOUND",
  teen_cap_reached: "CONFLICT",
  not_allowed: "FORBIDDEN",
  not_approved: "FORBIDDEN",
  not_found: "NOT_FOUND",
  exists: "CONFLICT",
  requests_off: "FORBIDDEN",
  only_tighten: "FORBIDDEN",
  teen_limit: "CONFLICT",
  parent_limit: "CONFLICT",
  already_linked: "CONFLICT",
  invalid_token: "NOT_FOUND",
  expired: "VALIDATION",
  not_verified: "NOT_VERIFIED",
  under_18: "AGE_RESTRICTED",
  email_mismatch: "FORBIDDEN",
  attestation_required: "VALIDATION",
  mail_failed: "INTERNAL",
};

/** Key found in a DB error message ("open_teen_conversation: not_allowed" → not_allowed). */
export function teenErrorKey(message: string | undefined | null): TeenErrorKey | null {
  if (!message) return null;
  const last = message.split(":").pop()?.trim() ?? "";
  return last in CODE_BY_KEY ? (last as TeenErrorKey) : null;
}

export function teenFail(key: TeenErrorKey): ApiResult<never> {
  return fail(CODE_BY_KEY[key], { fields: { form: teenErrors[key] } });
}

/** Failure for a DB error from an m5 function or a teen-table write. */
export function teenDbFail(error: { message?: string; code?: string } | null): ApiResult<never> {
  const key = teenErrorKey(error?.message);
  if (key) return teenFail(key);
  if (error?.code === "PT429") return fail("RATE_LIMITED", { retryAfterSec: 60 });
  if (error?.code === "42501") return fail("FORBIDDEN");
  if (error?.code === "23505") return fail("CONFLICT");
  if (error?.code === "23514" || error?.code === "22023") return fail("VALIDATION");
  return fail("INTERNAL");
}
