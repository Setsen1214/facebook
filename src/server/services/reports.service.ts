import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import * as q from "@/server/db/queries/reports";
import { fail, ok } from "@/server/http";
import { limited, viewer } from "@/server/services/viewer.service";
import type { CreateReportInput } from "@/server/validators/reports.schema";
import type { ApiResult } from "@/types/api";
import type { Page } from "@/types/post";
import type { OwnReport, ReportReason, ReportStatus, ReportTarget } from "@/types/report";

// Reports, reporter side (spec features M2 createReport, AC-M2-19, AC-M2-25). A reason is
// required (validator), 10 per hour. The DB sets priority (urgent for minor_safety and teen
// targets) and, for a message, a snapshot of the last 20 messages; a non-participant
// reporting a message is FORBIDDEN. Reporters see only their own reports' status.
// No service role: staff access is in admin-reports via report_details() (aal2 session).

export async function createReport(input: CreateReportInput): Promise<ApiResult<{ id: string }>> {
  const who = await viewer();
  if (!who.ok) return who;
  const limit = await limited(who.data, "report");
  if (!limit.ok) return limit;
  const { id, code } = await q.insertReport(who.data.db, {
    reporter_id: who.data.uid,
    target_type: input.targetType,
    target_id: input.targetId,
    reason: input.reason,
    note: input.note ?? null,
  });
  if (code || !id) return fail(code === "42501" ? "FORBIDDEN" : "INTERNAL");
  return ok({ id });
}

type ListInput = { cursor: Cursor | null; limit: number };

export async function listMyReports(input: ListInput): Promise<ApiResult<Page<OwnReport>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const rows = await q.selectOwnPage(who.data.db, who.data.uid, input.cursor, input.limit + 1);
  const page = toPage(rows, input.limit, (r) => ({ ts: r.created_at, id: r.id }));
  const items = page.items.map((r) => ({
    id: r.id,
    targetType: r.target_type as ReportTarget,
    targetId: r.target_id,
    reason: r.reason as ReportReason,
    status: r.status as ReportStatus,
    createdAt: r.created_at,
    decidedAt: r.decided_at,
  }));
  return ok({ items, nextCursor: page.nextCursor });
}
