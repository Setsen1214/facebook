import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { fetchAuthors } from "@/server/db/queries/authors";
import { afterCursor } from "@/server/db/queries/keyset";
import { getServerClient } from "@/server/db/server-client";
import { SCAM_EVIDENCE_BUCKET, signedUrls } from "@/server/db/storage";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import type { PaginationInput } from "@/server/validators/pagination.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";
import type { Page } from "@/types/post";
import type { ScamQueueItem, ScamResponseItem, ScamType } from "@/types/scam";

// Staff scam handling (spec features M3, AC-M3-13, AC-M3-14, AC-M3-16). Moderators and
// admins at aal2 with their own session (RLS, never the service role). Evidence opens
// through 10-minute signed URLs that storage RLS allows only to staff and the reporter.
// Decisions need a reason; the DB functions write the audit row and the notifications.
// Both queues are cursor lists, oldest first on (created_at, id) (AC-M6-13).

const SIGNED_URL_SEC = 600;
const DECIDE_ERRORS: Record<string, "VALIDATION" | "NOT_FOUND" | "FORBIDDEN"> = { "22023": "VALIDATION", P0002: "NOT_FOUND", "42501": "FORBIDDEN" };

type Row = { id: string; reporter_id: string; subject_kind: string; subject_username: string | null; subject_profile_id: string | null; scam_type: string; description: string; status: string; created_at: string; scam_evidence: { path: string }[] | null };

const cursorOf = (r: { created_at: string; id: string }): Cursor => ({ ts: r.created_at, id: r.id });

/** Open reports, oldest first, with evidence links (GET /api/admin/scam). */
export async function listScamQueue(page: PaginationInput): Promise<ApiResult<Page<ScamQueueItem>>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  let query = db.from("scam_reports")
    .select("id, reporter_id, subject_kind, subject_username, subject_profile_id, scam_type, description, status, created_at, scam_evidence(path)")
    .eq("status", "open");
  if (page.cursor) query = query.or(afterCursor(page.cursor, "asc"));
  const { data, error } = await query.order("created_at", { ascending: true }).order("id", { ascending: true }).limit(page.limit + 1);
  if (error) throw new Error("admin-scam: queue failed");
  const { items: rows, nextCursor } = toPage((data ?? []) as unknown as Row[], page.limit, cursorOf);
  const authors = await fetchAuthors(db, rows.map((r) => r.subject_profile_id));
  const items = await Promise.all(rows.map(async (r): Promise<ScamQueueItem> => {
    const paths = (r.scam_evidence ?? []).map((e) => e.path);
    return {
      id: r.id, subjectKind: r.subject_kind as ScamQueueItem["subjectKind"],
      subjectHandle: (r.subject_profile_id && authors.get(r.subject_profile_id)?.handle) || r.subject_username,
      scamType: r.scam_type as ScamType, description: r.description, status: "open", createdAt: r.created_at,
      evidenceUrls: paths.length ? ((await signedUrls(db, SCAM_EVIDENCE_BUCKET, paths, SIGNED_URL_SEC)) ?? []) : [],
      isOwn: r.reporter_id === staff.data.userId || r.subject_profile_id === staff.data.userId,
    };
  }));
  return ok({ items, nextCursor });
}

/** Open responses and appeals, oldest first (GET /api/admin/scam/responses). */
export async function listScamResponses(page: PaginationInput): Promise<ApiResult<Page<ScamResponseItem>>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  let query = db.from("scam_responses").select("id, report_id, kind, body, created_at").eq("status", "open");
  if (page.cursor) query = query.or(afterCursor(page.cursor, "asc"));
  const { data, error } = await query.order("created_at", { ascending: true }).order("id", { ascending: true }).limit(page.limit + 1);
  if (error) throw new Error("admin-scam: responses failed");
  const { items, nextCursor } = toPage(data ?? [], page.limit, cursorOf);
  return ok({ items: items.map((r) => ({ id: r.id, reportId: r.report_id, kind: r.kind as ScamResponseItem["kind"], body: r.body, createdAt: r.created_at })), nextCursor });
}

type Decision = { id: string; decision: string; reason: string };

async function decide(fn: "decide_scam_report" | "decide_scam_response", input: Decision): Promise<ApiResult<Empty>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const { error } = await db.rpc(fn, { p_id: input.id, p_decision: input.decision, p_reason: input.reason });
  if (!error) return ok({});
  const mapped = DECIDE_ERRORS[error.code ?? ""];
  if (!mapped) throw new Error(`admin-scam: ${fn} failed`);
  return fail(mapped);
}

export const decideScamReport = (input: Decision) => decide("decide_scam_report", input);
export const decideScamResponse = (input: Decision) => decide("decide_scam_response", input);
