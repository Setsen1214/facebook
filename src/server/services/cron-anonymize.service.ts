import "server-only";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/server/db/service-client";
import { ok } from "@/server/http";
import { scrubUserStorage } from "@/server/services/cron-storage-scrub.service";
import type { ApiResult } from "@/types/api";

// Daily anonymization of accounts whose 30-day grace period has passed (AC-M1-20, R14).
// System job: service role, audited inside anonymize_user(). One failure does not stop the rest.
// Storage first (every bucket, cron-storage-scrub.service): a failure skips the account, so
// the next run retries before anything is anonymized.

export type AnonymizeResult = { anonymized: number; failed: number };

export async function anonymizeDueAccounts(limit = 100): Promise<ApiResult<AnonymizeResult>> {
  const db = getServiceClient();
  const due = await db.rpc("due_account_deletions", { p_limit: limit });
  if (due.error) throw new Error("cron.anonymize: listing due accounts failed");

  let anonymized = 0;
  let failed = 0;
  for (const uid of (due.data ?? []) as string[]) {
    try {
      await scrubUserStorage(uid);
    } catch {
      failed += 1;
      logger.error("cron.anonymize: storage scrub failed");
      continue;
    }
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
