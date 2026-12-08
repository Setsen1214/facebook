import "server-only";
import { getEnv } from "@/config/env";
import { authErrors } from "@/lib/i18n/copy/auth";
import { logger } from "@/lib/logger";
import { type AuthErrorLike, weakPasswordMessage } from "@/lib/weak-password";
import { getPasswordCheckClient, getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { checkLimit, peekLimit, rateLimited, subjects } from "@/server/services/rate-limit.service";
import type { EmailOnlyInput } from "@/server/validators/auth.schema";
import type { ChangeEmailInput, ChangePasswordInput, ResetPasswordInput } from "@/server/validators/auth-password.schema";
import type { ApiResult } from "@/types/api";
import type { ChangeEmailResult, Empty } from "@/types/auth";

// Password, email and session flows (AC-M1-10, AC-M1-11, AC-M1-12).
// Reset and resend answer identically for known and unknown emails.

type Ctx = { ip: string };
const done = (): ApiResult<Empty> => ok({});
const callback = (next: string) => `${getEnv().SITE_URL}/auth/callback?next=${next}`;
const wrongPassword = (field: string) => fail("UNAUTHENTICATED", { fields: { [field]: authErrors.loginFailed } });

/** Maps an updateUser password error to a field error, or INTERNAL. */
function passwordError(error: AuthErrorLike, field: string): ApiResult<never> {
  if (error.code === "same_password") return fail("VALIDATION", { fields: { [field]: authErrors.passwordSame } });
  const weak = weakPasswordMessage(error);
  if (weak) return fail("VALIDATION", { fields: { [field]: weak } });
  logger.error("auth: password update failed", { code: error.code ?? "unknown", status: error.status });
  return fail("INTERNAL");
}

function logIgnored(flow: string, error: { code?: string; status?: number } | null) {
  if (error) logger.warn(`auth.${flow}: ignored auth error`, { code: error.code ?? "unknown", status: error.status });
}

/** Re-checks the signed-in user's password without touching the session. Failures count as login failures. */
export async function verifyPassword(email: string, password: string, field: string): Promise<ApiResult<never> | null> {
  const key = subjects.email(email);
  const gate = await peekLimit("login_fail_email", key);
  if (!gate.allowed) return rateLimited(gate);
  const check = getPasswordCheckClient();
  const { error } = await check.auth.signInWithPassword({ email, password });
  if (!error) {
    await check.auth.signOut({ scope: "local" });
    return null;
  }
  const count = await checkLimit("login_fail_email", key);
  return count.allowed ? wrongPassword(field) : rateLimited(count);
}

export async function requestPasswordReset(input: EmailOnlyInput, ctx: Ctx): Promise<ApiResult<Empty>> {
  const limit = await checkLimit("password_reset", subjects.ip(ctx.ip));
  if (!limit.allowed) return rateLimited(limit);
  const db = await getServerClient();
  const { error } = await db.auth.resetPasswordForEmail(input.email, { redirectTo: callback("/reset-password") });
  logIgnored("requestPasswordReset", error);
  return done();
}

export async function resendVerification(input: EmailOnlyInput, ctx: Ctx): Promise<ApiResult<Empty>> {
  const limit = await checkLimit("resend_verification", subjects.ip(ctx.ip));
  if (!limit.allowed) return rateLimited(limit);
  const db = await getServerClient();
  const { error } = await db.auth.resend({ type: "signup", email: input.email, options: { emailRedirectTo: callback("/login") } });
  logIgnored("resendVerification", error);
  return done();
}

/** Sets a new password from the recovery session, then ends every session. */
export async function resetPassword(input: ResetPasswordInput): Promise<ApiResult<Empty>> {
  const db = await getServerClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return fail("UNAUTHENTICATED");
  const { error } = await db.auth.updateUser({ password: input.password });
  if (error) return passwordError(error, "password");
  await db.auth.signOut({ scope: "global" });
  return done();
}

export async function changePassword(input: ChangePasswordInput): Promise<ApiResult<Empty>> {
  const db = await getServerClient();
  const { data } = await db.auth.getUser();
  if (!data.user?.email) return fail("UNAUTHENTICATED");
  const denied = await verifyPassword(data.user.email, input.current, "current");
  if (denied) return denied;
  const { error } = await db.auth.updateUser({ password: input.next });
  if (error) return passwordError(error, "next");
  return done();
}

/** Sends a confirmation to the new address; the old email stays active until it is confirmed. */
export async function changeEmail(input: ChangeEmailInput): Promise<ApiResult<ChangeEmailResult>> {
  const db = await getServerClient();
  const { data } = await db.auth.getUser();
  if (!data.user?.email) return fail("UNAUTHENTICATED");
  const denied = await verifyPassword(data.user.email, input.password, "password");
  if (denied) return denied;
  const { error } = await db.auth.updateUser({ email: input.newEmail }, { emailRedirectTo: callback("/settings") });
  logIgnored("changeEmail", error);
  return ok({ pendingConfirmation: true });
}

export async function logout(): Promise<ApiResult<Empty>> {
  await (await getServerClient()).auth.signOut({ scope: "local" });
  return done();
}

/** Revokes every refresh token of the user, on every device (AC-M1-10). */
export async function logoutEverywhere(): Promise<ApiResult<Empty>> {
  await (await getServerClient()).auth.signOut({ scope: "global" });
  return done();
}
