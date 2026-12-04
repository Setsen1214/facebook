import "server-only";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/server/db/service-client";
import { ok } from "@/server/http";
import type { ApiResult } from "@/types/api";

// Daily anonymization of accounts whose 30-day grace period has passed (AC-M1-20, R14).
// System job: service role, audited inside anonymize_user(). One failure does not stop the rest.
// TODO(M2): scrub the user's media in Storage (avatars, post images) before deleting the auth user.

export type AnonymizeResult = { anonymized: number; failed: number };

export async function anonymizeDueAccounts(limit = 100): Promise<ApiResult<AnonymizeResult>> {
  const db = getServiceClient();
  const due = await db.rpc("due_account_deletions", { p_limit: limit });
  if (due.error) throw new Error("cron.anonymize: listing due accounts failed");

  let anonymized = 0;
  let failed = 0;
  for (const uid of (due.data ?? []) as string[]) {
    const anon = await db.rpc("anonymize_user", { p_uid: uid });
    if (anon.error) {
      failed += 1;
      logger.error("cron.anonymize: anonymize_user failed", { code: anon.error.code });
      continue;
    }
    const del = await db.auth.admin.deleteUser(uid);
    if (del.error && del.error.status !== 404) {
      failed += 1;
      logger.error("cron.anonymize: auth user delete failed", { status: del.error.status });
      continue;
    }
    anonymized += 1;
  }
  logger.info("cron.anonymize: done", { anonymized, failed });
  return ok({ anonymized, failed });
}
