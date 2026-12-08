import { authErrors } from "@/lib/i18n/copy/auth";

// Review fix N1: GoTrue's `weak_password` error carries `reasons` ("length", "characters", "pwned").
// GoTrue checks only the minimum length (8, no character classes); the app checks letter + digit.
// Launch fix N7: "pwned" gets its own message, and GoTrue's 72-byte bcrypt limit
// (`validation_failed`, message mentions 72) maps to passwordLong.
// This maps the error to the field message the forms show. Pure, no server imports.

export type AuthErrorLike = { code?: string; status?: number; reasons?: unknown; message?: string };

/** Field message for a GoTrue password error, or null for any other error. */
export function weakPasswordMessage(error: AuthErrorLike): string | null {
  if (error.code === "validation_failed" && /72/.test(error.message ?? "")) return authErrors.passwordLong;
  if (error.code !== "weak_password") return null;
  const reasons = Array.isArray(error.reasons) ? error.reasons : [];
  if (reasons.includes("length")) return authErrors.passwordShort;
  if (reasons.includes("pwned")) return authErrors.passwordPwned;
  if (reasons.includes("characters")) return authErrors.passwordLetterDigit;
  return authErrors.passwordShort;
}
