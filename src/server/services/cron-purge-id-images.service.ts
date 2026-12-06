import "server-only";
import { getEnv } from "@/config/env";
import { DAY } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/server/db/service-client";
import { ID_DOCS_BUCKET, removeFolder } from "@/server/db/storage";
import { ok } from "@/server/http";
import { purgeOutletDocs } from "@/server/services/cron-purge-outlet-docs.service";
import type { ApiResult } from "@/types/api";

// Daily ID image purge (spec 6.2, AC-M1-39). System job with the service client:
// 1. pending requests (drafts included) older than ID_IMAGE_MAX_AGE_DAYS become `expired`;
// 2. every non-pending request whose images are not yet purged (decided, expired, or a
//    failed delete at decision) has its folder <uid>/<request_id>/ deleted and is marked.
// 3. (launch fix M6) each user of a newly expired request gets a `system` notification
//    (target_type `verification_expired`, links to /verify);
// 4. (launch fix M6) leftover outlet-docs certificates are deleted (cron-purge-outlet-docs).

export type PurgeResult = { expired: number; purged: number; failed: number; outletDocs: number };

async function notifyExpired(db: ReturnType<typeof getServiceClient>, rows: Array<{ id: string; user_id: string }>) {
  if (rows.length === 0) return;
  const notes = rows.map((r) => ({ user_id: r.user_id, type: "system", target_type: "verification_expired", target_id: r.id }));
  const { error } = await db.from("notifications").insert(notes);
  if (error) logger.warn("cron.purge-id-images: expiry notifications failed", { code: error.code });
}

export async function purgeIdImages(now = new Date(), limit = 200): Promise<ApiResult<PurgeResult>> {
  const db = getServiceClient();
  const cutoff = new Date(now.getTime() - getEnv().ID_IMAGE_MAX_AGE_DAYS * DAY * 1000).toISOString();
  const expiredRes = await db
    .from("verification_requests")
    .update({ status: "expired", decided_at: now.toISOString(), front_path: null, selfie_path: null })
    .eq("status", "pending")
    .lt("created_at", cutoff)
    .select("id, user_id");
  if (expiredRes.error) throw new Error("cron.purge-id-images: expire failed");
  await notifyExpired(db, expiredRes.data ?? []);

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
  const outlet = await purgeOutletDocs(cutoff);
  failed += outlet.failed;
  logger.info("cron.purge-id-images: done", { expired, purged, failed, outletDocs: outlet.purged });
  return ok({ expired, purged, failed, outletDocs: outlet.purged });
}
