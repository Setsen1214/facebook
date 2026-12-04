"use server";

import { runAction } from "@/server/actions/run-action";
import * as svc from "@/server/services/reports.service";
import { createReportSchema } from "@/server/validators/reports.schema";
import type { ApiResult } from "@/types/api";

// createReport adapter (spec features M2, AC-M2-19, AC-M2-25, AC-M2-27): reason required,
// 10 per hour. Notes are never logged.

export async function createReport(input: unknown): Promise<ApiResult<{ id: string }>> {
  return runAction("createReport", createReportSchema, input, (data) => svc.createReport(data));
}
