import "server-only";
import { logger } from "@/lib/logger";
import { selectAuditPage, type AuditKey, type AuditRow } from "@/server/db/queries/audit";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import type { ApiResult } from "@/types/api";

// Audit log (AC-M1-18): write one row per admin action through write_audit() (actor is
// forced to auth.uid() for staff), and the admin-only viewer with keyset paging.

export const AUDIT_PAGE_SIZE = 50;
export type AuditPage = { rows: AuditRow[]; nextCursor: string | null };

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function encodeAuditCursor(key: AuditKey): string {
  return Buffer.from(`${key.createdAt}|${key.id}`, "utf8").toString("base64url");
}

/** Null for a missing or malformed cursor (first page). */
export function decodeAuditCursor(cursor: string | null | undefined): AuditKey | null {
  if (!cursor || cursor.length > 200) return null;
  const [createdAt, id, extra] = Buffer.from(cursor, "base64url").toString("utf8").split("|");
  if (extra !== undefined || !createdAt || !id || !ISO.test(createdAt) || !UUID.test(id)) return null;
  return { createdAt, id };
}

export async function listAuditLog(cursor?: string | null): Promise<ApiResult<AuditPage>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  const db = await getServerClient();
  const rows = await selectAuditPage(db, AUDIT_PAGE_SIZE + 1, decodeAuditCursor(cursor));
  const page = rows.slice(0, AUDIT_PAGE_SIZE);
  const last = page[page.length - 1];
  const nextCursor = rows.length > AUDIT_PAGE_SIZE && last ? encodeAuditCursor({ createdAt: last.created_at, id: last.id }) : null;
  return ok({ rows: page, nextCursor });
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
