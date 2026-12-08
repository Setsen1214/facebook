import "server-only";
import { categoriesCopy as m } from "@/lib/i18n/copy/admin-content";
import { selectAll, upsert } from "@/server/db/queries/admin-categories";
import { getServerClient } from "@/server/db/server-client";
import { getServiceClient } from "@/server/db/service-client";
import { fail, ok } from "@/server/http";
import { requireStaff } from "@/server/services/admin-guard.service";
import { recordAudit } from "@/server/services/audit.service";
import type { UpsertCategoryInput } from "@/server/validators/admin-categories.schema";
import type { ApiResult } from "@/types/api";
import type { AdminCategory, CategoryKind } from "@/types/admin";

// Category management (spec features M2 upsertCategory, AC-M2-30, AC-M3-15). Admin only
// at aal2. Create, rename, reorder, (de)activate; never delete, so existing items keep
// their category. A deactivated category cannot be picked for new items (DB trigger).
// Audit first (ids and codes only), then the service-client write.

export async function listCategoriesAdmin(kind: CategoryKind): Promise<ApiResult<AdminCategory[]>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  return ok(await selectAll(await getServerClient(), kind));
}

export async function upsertCategory(input: UpsertCategoryInput): Promise<ApiResult<AdminCategory>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  const audit = await recordAudit({
    action: input.id ? "update_category" : "create_category", targetType: "category", targetId: input.id ?? null,
    details: { kind: input.kind, slug: input.slug, sort: input.sort, active: input.active },
  });
  if (!audit.ok) return audit;
  const { row, code } = await upsert(getServiceClient(), input);
  if (row) return ok(row);
  if (code === "23505") return fail("CONFLICT", { fields: { slug: m.slugTaken } });
  return fail(code === "P0002" ? "NOT_FOUND" : "INTERNAL");
}
