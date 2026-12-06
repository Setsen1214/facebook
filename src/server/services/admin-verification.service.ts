import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { logger } from "@/lib/logger";
import { markImagesPurged, selectLocked, selectPersonOf, selectQueue, selectReviewRow, type LockedUser } from "@/server/db/queries/admin-verification";
import { getServerClient } from "@/server/db/server-client";
import { getServiceClient } from "@/server/db/service-client";
import { ID_DOCS_BUCKET, removeFolder, signedUrls } from "@/server/db/storage";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import { recordAudit } from "@/server/services/audit.service";
import type { PaginationInput } from "@/server/validators/pagination.schema";
import type { ApiResult } from "@/types/api";
import type { Page } from "@/types/post";
import type { ImageUrls, QueueItem, ReviewDetail } from "@/types/verification";

// Staff review of ID requests (AC-M1-33, AC-M1-43). Images are shown only through
// 5-minute signed URLs made with the service client; every issue writes a
// `view_id_images` audit row first. Image bytes and URLs are never logged.

export const SIGNED_URL_TTL_SEC = 300;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Pending requests oldest first, one cursor page (GET /api/admin/verification). */
export async function listQueue(page: PaginationInput): Promise<ApiResult<Page<QueueItem>>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const rows = await selectQueue(await getServerClient(), page.cursor, page.limit + 1);
  return ok(toPage(rows, page.limit, (r): Cursor => ({ ts: r.submittedAt, id: r.id })));
}

/** Admin only: users locked after three rejections, for the unlock form. */
export async function listLocked(): Promise<ApiResult<LockedUser[]>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  return ok(await selectLocked(await getServerClient()));
}

export async function getReview(id: string): Promise<ApiResult<ReviewDetail>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  if (!UUID.test(id)) return fail("NOT_FOUND");
  const row = await selectReviewRow(getServiceClient(), id);
  if (!row || !row.submitted_at) return fail("NOT_FOUND");
  const person = await selectPersonOf(await getServerClient(), row.user_id);
  return ok({
    id: row.id, userId: row.user_id, ...person, submittedAt: row.submitted_at, status: row.status,
    flaggedDuplicate: row.flagged_duplicate, hasImages: Boolean(row.front_path && row.selfie_path),
    isOwn: row.user_id === staff.data.userId,
  });
}

export async function issueImageUrls(id: string): Promise<ApiResult<ImageUrls>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  if (!UUID.test(id)) return fail("NOT_FOUND");
  const service = getServiceClient();
  const row = await selectReviewRow(service, id);
  if (!row) return fail("NOT_FOUND");
  if (row.user_id === staff.data.userId) return fail("FORBIDDEN");
  if (row.status !== "pending" || !row.front_path || !row.selfie_path) return fail("CONFLICT");
  const audit = await recordAudit({ action: "view_id_images", targetType: "verification_request", targetId: id });
  if (!audit.ok) return audit;
  const urls = await signedUrls(service, ID_DOCS_BUCKET, [row.front_path, row.selfie_path], SIGNED_URL_TTL_SEC);
  if (!urls) return fail("INTERNAL");
  return ok({ frontUrl: urls[0]!, selfieUrl: urls[1]!, expiresInSec: SIGNED_URL_TTL_SEC });
}

/** Deletes the request folder; on success marks it purged, else the purge cron retries. */
export async function purgeRequestImages(userId: string, requestId: string): Promise<boolean> {
  const service = getServiceClient();
  const gone = await removeFolder(service, ID_DOCS_BUCKET, `${userId}/${requestId}`);
  if (!gone) {
    logger.warn("admin-verification: image delete failed, cron will retry", { requestId });
    return false;
  }
  await markImagesPurged(service, requestId);
  return true;
}
