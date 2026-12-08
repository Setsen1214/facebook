import "server-only";
import { staffAllows } from "@/lib/admin-session";
import { mfaCopy } from "@/lib/i18n/copy/mfa";
import { logger } from "@/lib/logger";
import { fetchSessionState } from "@/server/db/queries/profiles";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { endAdminSession } from "@/server/services/admin-session.service";
import type { MfaCodeInput, MfaEnrollVerifyInput } from "@/server/validators/admin.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// TOTP enrol and challenge through Supabase Auth MFA (AC-M1-15, Q22). Staff must reach AAL2
// before any admin page; users may opt in from /settings/security. A verified code starts
// a fresh admin session window (old admin_sessions row removed; the proxy starts a new one).

export type MfaStep = "enroll" | "challenge" | "done";
export type EnrollData = { factorId: string; qrCode: string; secret: string };
type Db = Awaited<ReturnType<typeof getServerClient>>;

const wrongCode = () => fail("VALIDATION", { fields: { code: mfaCopy.codeWrong } });

/** enroll: no verified factor; challenge: factor at AAL1; done: AAL2. */
export async function mfaStep(client?: Db): Promise<MfaStep> {
  const db = client ?? (await getServerClient());
  const { data } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.currentLevel === "aal2") return "done";
  return data?.nextLevel === "aal2" ? "challenge" : "enroll";
}

async function verifiedTotp(db: Db) {
  const { data } = await db.auth.mfa.listFactors();
  return { verified: data?.totp ?? [], stale: (data?.all ?? []).filter((f) => f.factor_type === "totp" && f.status !== "verified") };
}

export async function startEnroll(): Promise<ApiResult<EnrollData>> {
  const db = await getServerClient();
  const { data: auth } = await db.auth.getClaims();
  if (!auth?.claims?.sub) return fail("UNAUTHENTICATED");
  const { verified, stale } = await verifiedTotp(db);
  if (verified.length) return fail("CONFLICT");
  for (const f of stale) await db.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await db.auth.mfa.enroll({ factorType: "totp" });
  if (error || !data) {
    logger.warn("mfa.enroll failed", { code: error?.code ?? "no_data" });
    return fail("INTERNAL");
  }
  return ok({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
}

async function verify(db: Db, factorId: string, code: string): Promise<ApiResult<Empty>> {
  const { data: auth } = await db.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return fail("UNAUTHENTICATED");
  const { error } = await db.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return error.status === 429 ? fail("RATE_LIMITED", { retryAfterSec: 60 }) : wrongCode();
  await endAdminSession(userId);
  return ok({});
}

export async function verifyEnroll(input: MfaEnrollVerifyInput): Promise<ApiResult<Empty>> {
  return verify(await getServerClient(), input.factorId, input.code);
}

export async function verifyChallenge(input: MfaCodeInput): Promise<ApiResult<Empty>> {
  const db = await getServerClient();
  const factor = (await verifiedTotp(db)).verified[0];
  if (!factor) return fail("NOT_FOUND");
  return verify(db, factor.id, input.code);
}

/** Users only: staff keep TOTP (forced). Needs AAL2 (Supabase rejects otherwise). */
export async function disableMfa(): Promise<ApiResult<Empty>> {
  const db = await getServerClient();
  const state = await fetchSessionState(db);
  if (!state || staffAllows(state.role, "moderator")) return fail("FORBIDDEN");
  if ((await mfaStep(db)) !== "done") return fail("MFA_REQUIRED");
  for (const f of (await verifiedTotp(db)).verified) {
    const { error } = await db.auth.mfa.unenroll({ factorId: f.id });
    if (error) return fail("INTERNAL");
  }
  return ok({});
}

/** For /settings/security: the MFA step and whether the user is staff (TOTP forced). */
export async function mfaOverview(): Promise<{ step: MfaStep; staff: boolean } | null> {
  const db = await getServerClient();
  const state = await fetchSessionState(db);
  if (!state?.status) return null;
  return { step: await mfaStep(db), staff: staffAllows(state.role, "moderator") };
}
