import "server-only";
import { authErrors } from "@/lib/i18n/copy/auth";
import { logger } from "@/lib/logger";
import { DELETION_PAGE, isBlockedStatus, redirectFor } from "@/lib/login-redirect";
import { sanctionMessage } from "@/lib/sanction-message";
import { fetchOwnSanction, fetchSessionProfile, fetchSessionState } from "@/server/db/queries/profiles";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { checkLimit, clearLimit, peekLimit, rateLimited, subjects, type RateDecision } from "@/server/services/rate-limit.service";
import type { LoginInput } from "@/server/validators/auth.schema";
import type { ApiResult } from "@/types/api";
import type { LoginResult } from "@/types/auth";

// Login (spec features M1, data 10.1, AC-M1-06, AC-M1-07, AC-M1-08).
// Only failures are counted, per email-hash and per IP-hash. Once a key holds 5 failures
// in its 15-minute window it is blocked, even with the correct password.
// Unknown email and wrong password give the same answer. Suspended and banned accounts get
// SUSPENDED (with the sanction reason) and no session; deactivated accounts get a session restricted to /settings/deletion.

export type LoginContext = { ip: string };
type ServerClient = Awaited<ReturnType<typeof getServerClient>>;

const invalid = () => fail("UNAUTHENTICATED", { fields: { _form: authErrors.loginFailed } });

function worst(a: RateDecision, b: RateDecision): RateDecision {
  if (a.allowed && b.allowed) return a;
  return { allowed: false, remaining: 0, retryAfterSec: Math.max(a.retryAfterSec, b.retryAfterSec) };
}

async function recordFailure(emailKey: string, ipKey: string): Promise<ApiResult<never>> {
  const [byEmail, byIp] = await Promise.all([
    checkLimit("login_fail_email", emailKey),
    checkLimit("login_fail_ip", ipKey),
  ]);
  const decision = worst(byEmail, byIp);
  // The 5th failure itself answers generically; the next attempt is blocked by the peek.
  return decision.allowed ? invalid() : rateLimited(decision);
}

/** `client` lets the admin login reuse the signed-in client for its role and MFA checks. */
export async function login(input: LoginInput, ctx: LoginContext, client?: ServerClient): Promise<ApiResult<LoginResult>> {
  const emailKey = subjects.email(input.email);
  const ipKey = subjects.ip(ctx.ip);
  const gate = worst(await peekLimit("login_fail_email", emailKey), await peekLimit("login_fail_ip", ipKey));
  if (!gate.allowed) return rateLimited(gate);

  const db = client ?? (await getServerClient({ remember: input.remember }));
  const { data, error } = await db.auth.signInWithPassword({ email: input.email, password: input.password });

  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") {
      return fail("UNAUTHENTICATED", { fields: { email: authErrors.emailNotConfirmed } });
    }
    if (error?.status === 429) return fail("RATE_LIMITED", { retryAfterSec: 60 });
    if (error && error.code !== "invalid_credentials") {
      logger.warn("auth.login: unexpected auth error", { code: error.code ?? "unknown", status: error.status });
    }
    return recordFailure(emailKey, ipKey);
  }

  await clearLimit("login_fail_email", emailKey);
  const userId = data.user.id;
  const [profile, state] = await Promise.all([fetchSessionProfile(db, userId), fetchSessionState(db)]);
  // An active suspend or ban wins over everything, also over a pending deletion (decision 3).
  const sanctioned = state?.sanctioned ?? true;
  // Deletion pending: sign in, but the proxy keeps the session on the deletion page,
  // where the user can cancel within 30 days (orchestrator decision on AC-M1-20).
  if (profile?.status === "deactivated" && !sanctioned) return ok({ redirectTo: DELETION_PAGE });
  if (!profile || sanctioned || isBlockedStatus(profile.status)) {
    // Read the reason with the still-open session, then end it (AC-M2-29).
    const sanction = profile ? await fetchOwnSanction(db, userId).catch(() => null) : null;
    await db.auth.signOut({ scope: "local" });
    return profile ? fail("SUSPENDED", { fields: { _form: sanctionMessage(sanction) } }) : fail("INTERNAL");
  }

  const touched = await db.rpc("touch_login");
  if (touched.error) logger.warn("auth.login: touch_login failed", { code: touched.error.code });
  return ok({ redirectTo: redirectFor(profile) });
}
