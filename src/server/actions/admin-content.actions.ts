"use server";

import { runAction } from "@/server/actions/run-action";
import * as categories from "@/server/services/admin-categories.service";
import * as reports from "@/server/services/admin-reports.service";
import { upsertCategorySchema } from "@/server/validators/admin-categories.schema";
import { decideReportSchema } from "@/server/validators/reports.schema";
import type { ApiResult } from "@/types/api";
import type { AdminCategory } from "@/types/admin";
import type { Empty } from "@/types/auth";

// Staff content adapters (spec features M2 decideReport, upsertCategory, AC-M2-21,
// AC-M2-30). decideReport: moderators and admins (decide_report audits); upsertCategory:
// admins (audited in the service). Reasons are never logged.

const noEmpty = (input: unknown) => {
  if (!(input instanceof FormData)) return input;
  const o = Object.fromEntries(input) as Record<string, unknown>;
  if (o.contentAction === "") delete o.contentAction;
  return o;
};

export async function decideReport(input: unknown): Promise<ApiResult<Empty>> {
  return runAction("decideReport", decideReportSchema, noEmpty(input), (data) => reports.decideReport(data));
}

export async function upsertCategory(input: unknown): Promise<ApiResult<AdminCategory>> {
  return runAction("upsertCategory", upsertCategorySchema, input, (data) => categories.upsertCategory(data));
}
