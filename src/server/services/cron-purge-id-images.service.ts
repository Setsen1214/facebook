import "server-only";
import { getEnv } from "@/config/env";
import { DAY } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/server/db/service-client";
import { ID_DOCS_BUCKET, removeFolder } from "@/server/db/storage";
import { ok } from "@/server/http";
import type { ApiResult } from "@/types/api";

// Daily ID image purge (spec 6.2, AC-M1-39). System job with the service client:
// 1. pending requests (drafts included) older than ID_IMAGE_MAX_AGE_DAYS become `expired`;
// 2. every non-pending request whose images are not yet purged (decided, expired, or a
//    failed delete at decision) has its folder <uid>/<request_id>/ deleted and is marked.
// TODO(M2): notify the user of an expired request once notifications exist.

export type PurgeResult = { expired: number; purged: number; failed: number };

export async function purgeIdImages(now = new Date(), limit = 200): Promise<ApiResult<PurgeResult>> {
  const db = getServiceClient();
  const cutoff = new Date(now.getTime() - getEnv().ID_IMAGE_MAX_AGE_DAYS * DAY * 1000).toISOString();
  const expiredRes = await db
    .from("verification_requests")
    .update({ status: "expired", decided_at: now.toISOString(), front_path: null, selfie_path: null })
    .eq("status", "pending")
    .lt("created_at", cutoff)
    .select("id");
  if (expiredRes.error) throw new Error("cron.purge-id-images: expire failed");

  const due = await db
    .from("verification_requests")
    .select("id, user_id")
    .neq("status", "pending")
    .is("images_purged_at", null)
    .order("created_at", { ascending: true })
    .limit(limit);
  if (due.error) throw new Error("cron.purge-id-images: listing failed");

  let purged = 0;
  let failed = 0;
  for (const r of due.data ?? []) {
    const gone = await removeFolder(db, ID_DOCS_BUCKET, `${r.user_id}/${r.id}`);
    const mark = gone
      ? await db.from("verification_requests").update({ images_purged_at: now.toISOString() }).eq("id", r.id)
      : { error: true };
    if (mark.error) failed += 1;
    else purged += 1;
  }
  const expired = expiredRes.data?.length ?? 0;
  logger.info("cron.purge-id-images: done", { expired, purged, failed });
  return ok({ expired, purged, failed });
}
