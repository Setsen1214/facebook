import "server-only";
import { getEnv } from "@/config/env";
import { DAY } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { signReauth } from "@/lib/reauth";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { verifyPassword } from "@/server/services/auth-password.service";
import type { AccountPasswordInput } from "@/server/validators/auth-password.schema";
import type { ApiResult } from "@/types/api";
import type { DeleteAccountResult, DeletionStatus, Empty } from "@/types/auth";

// Account deletion and re-authentication (AC-M1-19, AC-M1-20, R14).
// Delete deactivates now; the cron anonymizes after 30 days unless the user cancels.
// A deactivated user keeps a restricted session: the proxy allows only /settings/deletion.

export const GRACE_DAYS = 30;
const plusGrace = (iso: string) => new Date(new Date(iso).getTime() + GRACE_DAYS * DAY * 1000).toISOString();

async function signedInUser() {
  const db = await getServerClient();
  const { data } = await db.auth.getUser();
  return { db, user: data.user?.email ? { id: data.user.id, email: data.user.email } : null };
}

export async function deleteAccount(input: AccountPasswordInput): Promise<ApiResult<DeleteAccountResult>> {
  const { db, user } = await signedInUser();
  if (!user) return fail("UNAUTHENTICATED");
  const denied = await verifyPassword(user.email, input.password, "password");
  if (denied) return denied;
  const { data, error } = await db.rpc("request_account_deletion");
  if (error || typeof data !== "string") {
    logger.error("account.delete: request failed", { code: error?.code ?? "no_data" });
    return fail(error?.code === "42501" ? "FORBIDDEN" : "INTERNAL");
  }
  return ok({ anonymizeBy: new Date(data).toISOString() });
}

/** Cancels an open request within the grace period; NOT_FOUND when there is none. */
export async function cancelDeletion(): Promise<ApiResult<Empty>> {
  const { db, user } = await signedInUser();
  if (!user) return fail("UNAUTHENTICATED");
  const { error } = await db.rpc("cancel_account_deletion");
  if (error?.code === "P0002") return fail("NOT_FOUND");
  if (error) {
    logger.error("account.cancelDeletion failed", { code: error.code });
    return fail("INTERNAL");
  }
  return ok({});
}

/** The signed-in user's open deletion request (for /settings/deletion). */
export async function deletionStatus(): Promise<DeletionStatus> {
  const { db, user } = await signedInUser();
  if (!user) return null;
  const { data } = await db
    .from("account_deletion_requests")
    .select("requested_at, cancelled_at, anonymized_at")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data || data.cancelled_at || data.anonymized_at) return null;
  return { requestedAt: data.requested_at, anonymizeBy: plusGrace(data.requested_at) };
}

/** Checks the password again and returns a 10-minute re-auth token for the cookie. */
export async function reauthenticate(input: AccountPasswordInput, nowSec: number): Promise<ApiResult<{ token: string }>> {
  const { user } = await signedInUser();
  if (!user) return fail("UNAUTHENTICATED");
  const denied = await verifyPassword(user.email, input.password, "password");
  if (denied) return denied;
  return ok({ token: signReauth(user.id, nowSec, getEnv().REAUTH_SECRET) });
}
