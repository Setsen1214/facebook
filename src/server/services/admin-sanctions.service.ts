import "server-only";
import { adminUsersCopy as m } from "@/lib/i18n/copy/admin-users";
import { insertSanction, liftSanctions, upsertRole } from "@/server/db/queries/admin-users";
import { getServerClient } from "@/server/db/server-client";
import { getServiceClient } from "@/server/db/service-client";
import { fail, ok } from "@/server/http";
import { requireStaff, type StaffContext } from "@/server/services/admin-guard.service";
import { recordAudit } from "@/server/services/audit.service";
import type { SanctionInput, SetRoleInput, UnbanInput } from "@/server/validators/admin-users.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// Role change, suspend, ban and unban (spec features M2, AC-M2-29, AC-M1-18). Admin only
// at aal2, never on oneself. The audit row is written first with the admin's own session
// (codes only, no reason text); only then does the service client write user_roles or
// user_sanctions (spec 4.3 whitelist). A sanction ends the user's sessions at the next
// request (my_session_state) and hides their content (RLS, T-M2-62).

async function gate(userId: string): Promise<ApiResult<StaffContext>> {
  const staff = await requireStaff("admin");
  if (!staff.ok) return staff;
  if (userId === staff.data.userId) return fail("FORBIDDEN", { fields: { _form: m.selfNote } });
  const { data } = await (await getServerClient()).from("profiles").select("id").eq("id", userId).maybeSingle();
  return data ? staff : fail("NOT_FOUND");
}

export async function setUserRole(input: SetRoleInput): Promise<ApiResult<Empty>> {
  const staff = await gate(input.userId);
  if (!staff.ok) return staff;
  const audit = await recordAudit({ action: "set_role", targetType: "user", targetId: input.userId, details: { role: input.role } });
  if (!audit.ok) return audit;
  await upsertRole(getServiceClient(), input.userId, input.role, staff.data.userId);
  return ok({});
}

export async function sanctionUser(input: SanctionInput): Promise<ApiResult<Empty>> {
  const staff = await gate(input.userId);
  if (!staff.ok) return staff;
  const audit = await recordAudit({
    action: input.kind === "ban" ? "ban_user" : "suspend_user", targetType: "user", targetId: input.userId,
    details: { reason_code: input.reasonCode, ends_at: input.endsAt },
  });
  if (!audit.ok) return audit;
  await insertSanction(getServiceClient(), input, staff.data.userId);
  return ok({});
}

export async function unbanUser(input: UnbanInput): Promise<ApiResult<Empty>> {
  const staff = await gate(input.userId);
  if (!staff.ok) return staff;
  const audit = await recordAudit({ action: "unban_user", targetType: "user", targetId: input.userId });
  if (!audit.ok) return audit;
  await liftSanctions(getServiceClient(), input.userId, staff.data.userId);
  return ok({});
}
