import "server-only";
import { logger } from "@/lib/logger";
import { decodeCursor, LIMIT_MAX, toPage, type Cursor } from "@/lib/cursor";
import { selectAuditPage, type AuditRow } from "@/server/db/queries/audit";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import type { ApiResult } from "@/types/api";

// Audit log (AC-M1-18): write one row per admin action through write_audit() (actor is
// forced to auth.uid() for staff), and the admin-only viewer. The viewer pages with the
// shared lib/cursor helper like every other list (AC-M2-32): 20 rows, newest first.

export const AUDIT_PAGE_SIZE = LIMIT_MAX;
export type AuditPage = { rows: AuditRow[]; nextCursor: string | null };

export async function listAuditLog(cursor?: string | null): Promise<ApiResult<AuditPage>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const rows = await selectAuditPage(db, AUDIT_PAGE_SIZE + 1, decodeCursor(cursor));
  const page = toPage(rows, AUDIT_PAGE_SIZE, (r): Cursor => ({ ts: r.created_at, id: r.id }));
  return ok({ rows: page.items, nextCursor: page.nextCursor });
}

export type AuditEntry = { action: string; targetType: string; targetId?: string | null; details?: Record<string, unknown> };

/** Writes one audit row as the signed-in staff member. Details hold ids and codes only. */
export async function recordAudit(entry: AuditEntry): Promise<ApiResult<{ id: string }>> {
  const db = await getServerClient();
  const { data, error } = await db.rpc("write_audit", {
    p_action: entry.action,
    p_target_type: entry.targetType,
    p_target_id: entry.targetId ?? undefined,
    p_details: (entry.details ?? {}) as never,
  });
  if (error || typeof data !== "string") {
    logger.error("audit.write failed", { code: error?.code ?? "no_data", action: entry.action });
    return fail(error?.code === "42501" ? "FORBIDDEN" : "INTERNAL");
  }
  return ok({ id: data });
}
