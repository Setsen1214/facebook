"use server";

import { runAction } from "@/server/actions/run-action";
import * as admin from "@/server/services/admin-outlets.service";
import * as svc from "@/server/services/outlets.service";
import { applyOutletSchema, decideOutletSchema, outletIdSchema } from "@/server/validators/news.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// Outlet adapters (spec features M4 applyOutlet, decideOutlet, followOutlet,
// unfollowOutlet; AC-M4-01, AC-M4-02, AC-M4-05, AC-M4-11). decideOutlet is staff only
// (the service checks the role); the DB writes the audit row.

export async function applyOutlet(input: unknown): Promise<ApiResult<{ id: string }>> {
  return runAction("applyOutlet", applyOutletSchema, input, (data) => svc.applyOutlet(data));
}

export async function decideOutlet(input: unknown): Promise<ApiResult<Empty>> {
  return runAction("decideOutlet", decideOutletSchema, input, (data) => admin.decideOutlet(data));
}

export async function followOutlet(input: unknown): Promise<ApiResult<Empty>> {
  return runAction("followOutlet", outletIdSchema, input, (data) => svc.followOutlet(data.outletId));
}

export async function unfollowOutlet(input: unknown): Promise<ApiResult<Empty>> {
  return runAction("unfollowOutlet", outletIdSchema, input, (data) => svc.unfollowOutlet(data.outletId));
}
