import "server-only";
import { getEnv } from "@/config/env";
import { CONSENT_VERSIONS } from "@/config/consent-versions";
import { ageBracket, ageFromBirthdate } from "@/lib/age";
import { authErrors } from "@/lib/i18n/copy/auth";
import { logger } from "@/lib/logger";
import { weakPasswordMessage } from "@/lib/weak-password";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { teenSignupOpen } from "@/server/services/cron-teen-cap.service";
import { isFeatureOn } from "@/server/services/flags.service";
import { checkLimit, rateLimited, subjects } from "@/server/services/rate-limit.service";
import type { RegisterInput } from "@/server/validators/auth.schema";
import type { ApiResult } from "@/types/api";
import type { RegisterResult, SignupMetadata } from "@/types/auth";

// Register (spec features M1, AC-M1-01, AC-M1-03, AC-M1-04, AC-M1-21; M5 AC-M5-02, AC-M5-16).
// Ages 13-15 with the flag on become space='teen' in the DB trigger; past TEEN_SIGNUP_CAP
// they get the waiting message and nothing is created.
// The response is identical whether or not the email already has an account.

export type RegisterContext = { ip: string; refSource?: string | null; now?: Date };

const REF_PATTERN = /^[a-z0-9-]{2,40}$/;

/** Signup metadata read by the DB trigger. Never includes a role. */
export function signupMetadata(input: RegisterInput, refSource?: string | null): SignupMetadata {
  const meta: SignupMetadata = {
    display_name: input.displayName,
    birthdate: input.birthdate,
    consents: {
      terms: CONSENT_VERSIONS.terms,
      privacy: CONSENT_VERSIONS.privacy,
      cross_border: CONSENT_VERSIONS.cross_border,
    },
  };
  if (refSource && REF_PATTERN.test(refSource)) meta.ref_source = refSource;
  return meta;
}

/** AGE_RESTRICTED for under 13, and for 13-15 while `teen_space` is off. Null when allowed. */
export async function ageGate(birthdate: string, now?: Date): Promise<ApiResult<never> | null> {
  const bracket = ageBracket(ageFromBirthdate(birthdate, now));
  if (bracket === "under13") return fail("AGE_RESTRICTED", { fields: { birthdate: authErrors.underAge } });
  if (bracket === "teen" && !(await isFeatureOn("teen_space"))) {
    return fail("AGE_RESTRICTED", { fields: { birthdate: authErrors.teenComingSoon } });
  }
  return null;
}

const capReached = () => fail("CONFLICT", { fields: { birthdate: authErrors.teenCapReached } });

export async function register(input: RegisterInput, ctx: RegisterContext): Promise<ApiResult<RegisterResult>> {
  const limit = await checkLimit("register", subjects.ip(ctx.ip));
  if (!limit.allowed) return rateLimited(limit);

  const blocked = await ageGate(input.birthdate, ctx.now);
  if (blocked) return blocked;
  const teen = ageBracket(ageFromBirthdate(input.birthdate, ctx.now)) === "teen";
  if (teen && !(await teenSignupOpen())) return capReached();

  const db = await getServerClient();
  const { error } = await db.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: signupMetadata(input, ctx.refSource),
      emailRedirectTo: `${getEnv().SITE_URL}/auth/callback?next=/login`,
    },
  });

  if (error) {
    if (error.status === 429) return fail("RATE_LIMITED", { retryAfterSec: 60 });
    // An existing account must look exactly like a new one (enumeration safety).
    if (error.code === "user_already_exists" || error.code === "email_exists") return ok({ next: "verify-email" });
    const weak = weakPasswordMessage(error);
    if (weak) return fail("VALIDATION", { fields: { password: weak } });
    // The trigger refused a teen (cap filled meanwhile): GoTrue hides the reason, so ask again.
    if (teen && !(await teenSignupOpen())) return capReached();
    logger.error("auth.register: signUp failed", { code: error.code ?? "unknown", status: error.status });
    return fail("INTERNAL");
  }
  return ok({ next: "verify-email" });
}
