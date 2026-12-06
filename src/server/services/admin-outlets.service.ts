import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { logger } from "@/lib/logger";
import { afterCursor } from "@/server/db/queries/keyset";
import { OUTLET_COLUMNS, toOutlet, type OutletRow } from "@/server/db/queries/news";
import { getServerClient } from "@/server/db/server-client";
import { OUTLET_DOCS_BUCKET, removeFolder, signedUrls } from "@/server/db/storage";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import type { DecideOutletInput } from "@/server/validators/news.schema";
import type { PaginationInput } from "@/server/validators/pagination.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";
import type { Outlet, OutletQueueItem } from "@/types/news";
import type { Page } from "@/types/post";

// Staff outlet queue (spec features M4 decideOutlet, AC-M4-01, AC-M4-02, AC-M4-11).
// Moderators and admins at aal2 with their own session (RLS, never the service role).
// Applications oldest first. The certificate opens only through open_outlet_cert()
// (audited) and a 10-minute signed URL; it is deleted right after the decision. Both
// lists are cursor lists, oldest first on (created_at, id) (AC-M6-13).
const SIGNED_URL_SEC = 600;
const DECIDE_ERRORS: Record<string, "VALIDATION" | "NOT_FOUND" | "FORBIDDEN"> = { "22023": "VALIDATION", P0002: "NOT_FOUND", "42501": "FORBIDDEN" };

type QueueRow = OutletRow & { applicant_id: string };
const cursorOf = (r: OutletRow): Cursor => ({ ts: r.created_at, id: r.id });

/** Outlets in one status, `page.limit + 1` rows after the cursor, oldest first. */
async function selectPage<T extends OutletRow>(status: "pending" | "approved", columns: string, page: PaginationInput) {
  const db = await getServerClient();
  let query = db.from("outlets").select(columns).eq("status", status);
  if (page.cursor) query = query.or(afterCursor(page.cursor, "asc"));
  const { data, error } = await query.order("created_at", { ascending: true }).order("id", { ascending: true }).limit(page.limit + 1);
  if (error) throw new Error(`admin-outlets: ${status} failed`);
  return toPage((data ?? []) as unknown as T[], page.limit, cursorOf);
}

/** Pending applications (GET /api/admin/outlets). */
export async function listOutletQueue(page: PaginationInput): Promise<ApiResult<Page<OutletQueueItem>>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const { items, nextCursor } = await selectPage<QueueRow>("pending", `${OUTLET_COLUMNS}, applicant_id`, page);
  return ok({
    items: items.map((r) => ({
      id: r.id, name: r.name, slug: r.slug, description: r.description, createdAt: r.created_at,
      hasCert: true, isOwn: r.applicant_id === staff.data.userId,
    })),
    nextCursor,
  });
}

/** Approved outlets, for suspension (GET /api/admin/outlets/approved). */
export async function listApprovedOutlets(page: PaginationInput): Promise<ApiResult<Page<Outlet>>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const { items, nextCursor } = await selectPage<OutletRow>("approved", OUTLET_COLUMNS, page);
  return ok({ items: items.map((r) => toOutlet(r, false)), nextCursor });
}

export async function decideOutlet(input: DecideOutletInput): Promise<ApiResult<Empty>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const { error } = await db.rpc("decide_outlet", { p_id: input.id, p_decision: input.decision, p_reason: input.reason });
  if (error) {
    const mapped = DECIDE_ERRORS[error.code ?? ""];
    if (!mapped) throw new Error("admin-outlets: decide failed");
    return fail(mapped);
  }
  if (input.decision !== "suspend" && !(await removeFolder(db, OUTLET_DOCS_BUCKET, input.id))) {
    logger.warn("admin-outlets: certificate delete failed");
  }
  return ok({});
}

/** Audited 10-minute signed URL of a pending application's certificate. */
export async function issueCertUrl(id: string): Promise<ApiResult<{ url: string }>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  if (!/^[0-9a-f-]{36}$/.test(id)) return fail("NOT_FOUND");
  const db = await getServerClient();
  const { data: path, error } = await db.rpc("open_outlet_cert", { p_id: id });
  if (error) throw new Error("admin-outlets: open cert failed");
  if (!path) return fail("NOT_FOUND");
  const urls = await signedUrls(db, OUTLET_DOCS_BUCKET, [path], SIGNED_URL_SEC);
  return urls?.[0] ? ok({ url: urls[0] }) : fail("NOT_FOUND");
}
