import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { adminReportsCopy as m } from "@/lib/i18n/copy/admin-content";
import { ageHours, isOverdue } from "@/lib/sla";
import { decide, reportDetails, selectQueueTier, type QueueRow } from "@/server/db/queries/admin-reports";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import { UUID } from "@/server/services/admin-users.service";
import type { PaginationInput } from "@/server/validators/pagination.schema";
import type { DecideReportInput } from "@/server/validators/reports.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";
import type { Page } from "@/types/post";
import type { QueueReport, ReportDetail, ReportPriority, ReportReason, ReportStatus, ReportTarget } from "@/types/report";

// Staff report handling (AC-M2-19..21). Moderators and admins at aal2, always with their
// own session: the queue through RLS, details through report_details(), decisions through
// decide_report() (reason required, hide/remove via moderate_content, audit row,
// moderation_actions row, reporter and author notified). Never the service role.

export const URGENT_SLA_HOURS = 12;
const MODERATABLE = new Set(["post", "comment", "business", "listing", "article", "note"]);

export function toQueueReport(r: QueueRow, now = new Date()): QueueReport {
  const priority = r.priority as ReportPriority;
  return {
    id: r.id, reporterId: r.reporter_id, targetType: r.target_type as ReportTarget, targetId: r.target_id,
    reason: r.reason as ReportReason, status: r.status as ReportStatus, note: r.note, priority,
    createdAt: r.created_at, decidedAt: r.decided_at, ageHours: ageHours(r.created_at, now),
    slaBreached: priority === "urgent" && r.status === "open" && isOverdue(r.created_at, now, URGENT_SLA_HOURS),
  };
}

/** Open reports: urgent first, then the rest, each oldest first (cursor tier 0 / 1). */
export async function listReportQueue(page: PaginationInput): Promise<ApiResult<Page<QueueReport>>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const take = page.limit + 1;
  const c = page.cursor;
  let rows: (QueueRow & { tier: number })[] = [];
  if (!c || (c.tier ?? 0) === 0) rows = (await selectQueueTier(db, true, c, take)).map((r) => ({ ...r, tier: 0 }));
  if (rows.length < take) {
    const rest = await selectQueueTier(db, false, c?.tier === 1 ? c : null, take - rows.length);
    rows = rows.concat(rest.map((r) => ({ ...r, tier: 1 })));
  }
  const built = toPage(rows, page.limit, (r): Cursor => ({ tier: r.tier, ts: r.created_at, id: r.id }));
  return ok({ items: built.items.map((r) => toQueueReport(r)), nextCursor: built.nextCursor });
}

export async function getReport(id: string): Promise<ApiResult<ReportDetail>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  if (!UUID.test(id)) return fail("NOT_FOUND");
  const row = await reportDetails(await getServerClient(), id);
  if (!row) return fail("NOT_FOUND");
  return ok({
    ...toQueueReport(row), snapshot: row.snapshot ?? null, decisionReason: row.decision_reason ?? null,
    isOwn: row.reporter_id === staff.data.userId, canModerate: MODERATABLE.has(row.target_type),
  });
}

export async function decideReport(input: DecideReportInput): Promise<ApiResult<Empty>> {
  const staff = await requireStaff();
  if (!staff.ok) return staff;
  const code = await decide(await getServerClient(), input);
  if (!code) return ok({});
  if (code === "42501") return fail("FORBIDDEN", { fields: { _form: m.ownReport } });
  if (code === "P0002") return fail("CONFLICT", { fields: { _form: m.decided } });
  if (code === "22023") return fail("VALIDATION");
  return fail("INTERNAL");
}
