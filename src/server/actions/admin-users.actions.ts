"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/admin-sanctions.service";
import { sanctionSchema, setRoleSchema, unbanSchema } from "@/server/validators/admin-users.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// Admin user management adapters (spec features M2 setUserRole, suspendUser, banUser,
// unbanUser, AC-M2-29, AC-M1-18). The service checks admin + aal2 + not self and audits.
// Reasons are never logged.

const withKind = (input: unknown, kind: "suspend" | "ban") =>
  ({ ...(input instanceof FormData ? Object.fromEntries(input) : (input as object)), kind });

export async function setUserRole(input: unknown): Promise<ApiResult<Empty>> {
  return runAction("setUserRole", setRoleSchema, input, (data) => svc.setUserRole(data));
}

export async function suspendUser(input: unknown): Promise<ApiResult<Empty>> {
  return runAction("suspendUser", sanctionSchema, withKind(input, "suspend"), (data) => svc.sanctionUser(data));
}

export async function banUser(input: unknown): Promise<ApiResult<Empty>> {
  return runAction("banUser", sanctionSchema, withKind(input, "ban"), (data) => svc.sanctionUser(data));
}

/** Form entry point: the kind comes from the form's select. */
export async function sanctionUser(input: unknown): Promise<ApiResult<Empty>> {
  return runAction("sanctionUser", sanctionSchema, input, (data) => svc.sanctionUser(data));
}

export async function unbanUser(input: unknown): Promise<ApiResult<Empty>> {
  return runAction("unbanUser", unbanSchema, input, (data) => svc.unbanUser(data));
}
