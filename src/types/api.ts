// Response contract for every route and Server Action (spec overview 4.2).

export const ERROR_CODES = [
  "VALIDATION",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "NOT_VERIFIED",
  "AGE_RESTRICTED",
  "SUSPENDED",
  "MFA_REQUIRED",
  "INTERNAL",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/** Field name to Mongolian message, for form errors. */
export type FieldErrors = Record<string, string>;

export type ApiError = {
  code: ErrorCode;
  message: string;
  fields?: FieldErrors;
  retryAfterSec?: number;
};

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };
