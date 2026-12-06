import { authErrors } from "@/lib/i18n/mn/auth";

// Review fix N1: GoTrue's `weak_password` error carries `reasons` ("length", "characters", "pwned").
// GoTrue checks only the minimum length (8, no character classes); the app checks letter + digit.
// This maps the error to the field message the forms show. Pure, no server imports.

export type AuthErrorLike = { code?: string; status?: number; reasons?: unknown };

/** Field message for a GoTrue `weak_password` error, or null for any other error. */
export function weakPasswordMessage(error: AuthErrorLike): string | null {
  if (error.code !== "weak_password") return null;
  const reasons = Array.isArray(error.reasons) ? error.reasons : [];
  if (!reasons.includes("length") && reasons.includes("characters")) return authErrors.passwordLetterDigit;
  return authErrors.passwordShort;
}
