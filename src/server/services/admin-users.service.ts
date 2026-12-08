import "server-only";
import { ageOn, todayInUb } from "@/lib/age";
import { CLOCK_SKEW_SEC } from "@/lib/clock";
import { toPage, type Cursor } from "@/lib/cursor";
import { searchUsers as searchRows, selectUser } from "@/server/db/queries/admin-users";
import { getServerClient } from "@/server/db/server-client";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import type { PaginationInput } from "@/server/validators/pagination.schema";
import type { ApiResult } from "@/types/api";
import type { AdminUserDetail, AdminUserRow, SanctionView } from "@/types/admin";
import type { AccountStatus, Space } from "@/types/auth";
import type { Page } from "@/types/post";

// Admin user search and detail (AC-M2-29). Admin only, own aal2 session (RLS). Search
// matches handle, name or the exact email in the DB (admin_search_users); the email and
// the birthdate never leave the DB layer: the detail shows the age only.
// Role and sanction changes live in admin-sanctions.service.ts.

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function searchUsers(q: string, page: PaginationInput): Promise<ApiResult<Page<AdminUserRow>>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  const rows = await searchRows(await getServerClient(), q, page.limit + 1, page.cursor);
  return ok(toPage(rows, page.limit, (r): Cursor => ({ ts: r.createdAt, id: r.id })));
}

/** A sanction is in force when not lifted, started and not ended. The start is stamped by the
 * database clock, so a just-created sanction counts as started despite a small clock skew. */
export function activeSanction(list: SanctionView[], now = Date.now()): SanctionView | null {
  return list.find((s) => !s.liftedAt && Date.parse(s.startsAt) <= now + CLOCK_SKEW_SEC * 1000 && (!s.endsAt || Date.parse(s.endsAt) > now)) ?? null;
}

export async function getUser(id: string): Promise<ApiResult<AdminUserDetail>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  if (!UUID.test(id)) return fail("NOT_FOUND");
  const row = await selectUser(await getServerClient(), id);
  if (!row) return fail("NOT_FOUND");
  const p = row.profile;
  return ok({
    id: p.id, handle: String(p.handle), displayName: p.display_name, space: p.space as Space,
    status: p.status as AccountStatus, role: row.role, verified: Boolean(row.verification?.verified && !row.verification.locked),
    createdAt: p.created_at,
    age: row.birthdate ? ageOn(row.birthdate, todayInUb()) : null,
    locked: row.verification?.locked ?? false,
    rejectionCount: row.verification?.rejection_count ?? 0,
    sanctions: row.sanctions,
    activeSanction: activeSanction(row.sanctions),
    isSelf: id === staff.data.userId,
  });
}
