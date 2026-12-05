import "server-only";
import { logger } from "@/lib/logger";
import { OUTLET_COLUMNS, toOutlet, type OutletRow } from "@/server/db/queries/news";
import { getServerClient } from "@/server/db/server-client";
import { OUTLET_DOCS_BUCKET, removeFolder, signedUrls } from "@/server/db/storage";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import type { DecideOutletInput } from "@/server/validators/news.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";
import type { Outlet, OutletQueueItem } from "@/types/news";

// Staff outlet queue (spec features M4 decideOutlet, AC-M4-01, AC-M4-02, AC-M4-11).
// Moderators and admins at aal2 with their own session (RLS, never the service role).
// Applications oldest first. The certificate opens only through open_outlet_cert()
// (audited) and a 10-minute signed URL; it is deleted right after the decision.
const QUEUE_SIZE = 50;
const SIGNED_URL_SEC = 600;
const DECIDE_ERRORS: Record<string, "VALIDATION" | "NOT_FOUND" | "FORBIDDEN"> = { "22023": "VALIDATION", P0002: "NOT_FOUND", "42501": "FORBIDDEN" };

type QueueRow = OutletRow & { applicant_id: string };

export async function listOutletQueue(): Promise<ApiResult<OutletQueueItem[]>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const { data, error } = await db.from("outlets").select(`${OUTLET_COLUMNS}, applicant_id`)
    .eq("status", "pending").order("created_at").limit(QUEUE_SIZE);
  if (error) throw new Error("admin-outlets: queue failed");
  return ok(((data ?? []) as QueueRow[]).map((r) => ({
    id: r.id, name: r.name, slug: r.slug, description: r.description, createdAt: r.created_at,
    hasCert: true, isOwn: r.applicant_id === staff.data.userId,
  })));
}

/** Approved outlets by name (for suspension). */
export async function listApprovedOutlets(): Promise<ApiResult<Outlet[]>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const { data, error } = await db.from("outlets").select(OUTLET_COLUMNS).eq("status", "approved").order("name").limit(100);
  if (error) throw new Error("admin-outlets: approved failed");
  return ok(((data ?? []) as OutletRow[]).map((r) => toOutlet(r, false)));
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
