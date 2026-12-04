import "server-only";
import { staffAllows } from "@/lib/admin-session";
import { fetchSessionState } from "@/server/db/queries/profiles";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { login, type LoginContext } from "@/server/services/auth-login.service";
import { mfaStep, type MfaStep } from "@/server/services/mfa.service";
import type { AdminLoginInput } from "@/server/validators/admin.schema";
import type { ApiResult } from "@/types/api";

// Admin login (spec features M1 adminLogin, AC-M1-14, AC-M1-15). Same password checks,
// lockout and sanction rules as the normal login; then the role must be staff, else the
// session is ended at once and FORBIDDEN returned. Admin sessions never use "remember me".

export async function adminLogin(input: AdminLoginInput, ctx: LoginContext): Promise<ApiResult<{ mfa: MfaStep }>> {
  const db = await getServerClient({ remember: false });
  const result = await login({ ...input, remember: false }, ctx, db);
  if (!result.ok) return result;
  const state = await fetchSessionState(db);
  if (!state || state.status !== "active" || !staffAllows(state.role, "moderator")) {
    await db.auth.signOut({ scope: "local" });
    return fail("FORBIDDEN");
  }
  return ok({ mfa: await mfaStep(db) });
}

export type AdminLoginStep = "password" | MfaStep;

/** Where /admin/login starts: password, or the MFA step of a signed-in staff session. */
export async function adminLoginStep(): Promise<AdminLoginStep> {
  const db = await getServerClient();
  const { data } = await db.auth.getClaims();
  if (!data?.claims?.sub) return "password";
  const state = await fetchSessionState(db);
  if (!state || state.status !== "active" || !staffAllows(state.role, "moderator")) return "password";
  return mfaStep(db);
}
