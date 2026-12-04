"use server";

import { headers } from "next/headers";
import { clientIp } from "@/lib/hmac";
import { logger } from "@/lib/logger";
import { fail, failFromError, ok } from "@/server/http";
import { adminLogin as adminLoginSvc } from "@/server/services/admin-auth.service";
import { requireStaff } from "@/server/services/admin-guard.service";
import { endAdminSession } from "@/server/services/admin-session.service";
import { logout } from "@/server/services/auth-password.service";
import type { MfaStep } from "@/server/services/mfa.service";
import { adminLoginSchema } from "@/server/validators/admin.schema";
import { fieldsFrom } from "@/server/validators/auth.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// Thin adapters for the admin login and logout (spec 4.2, AC-M1-14).

const toObject = (input: unknown) => (input instanceof FormData ? Object.fromEntries(input) : input);

async function guard<T>(name: string, run: () => Promise<ApiResult<T>>): Promise<ApiResult<T>> {
  try {
    return await run();
  } catch (error) {
    logger.error(`action.${name} failed`, { errorName: error instanceof Error ? error.name : "unknown" });
    return failFromError(error);
  }
}

export async function adminLogin(input: unknown): Promise<ApiResult<{ mfa: MfaStep }>> {
  const parsed = adminLoginSchema.safeParse(toObject(input));
  if (!parsed.success) return fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  return guard("adminLogin", async () => {
    const ip = clientIp((await headers()).get("x-forwarded-for"));
    return adminLoginSvc(parsed.data, { ip });
  });
}

/** Ends the admin window and the session. */
export async function adminLogout(): Promise<ApiResult<Empty>> {
  return guard("adminLogout", async () => {
    const staff = await requireStaff();
    if (staff.ok) await endAdminSession(staff.data.userId);
    await logout();
    return ok({});
  });
}
