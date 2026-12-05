"use server";

import { runAction } from "@/server/actions/run-action";
import * as admin from "@/server/services/admin-scam.service";
import * as svc from "@/server/services/scam.service";
import { decideScamReportSchema, decideScamResponseSchema, respondScamSchema, submitScamReportSchema } from "@/server/validators/scam.schema";
import type { ApiResult } from "@/types/api";
import type { Empty } from "@/types/auth";

// Scam adapters (spec features M3 submitScamReport, respondToScamReport, decideScamReport,
// decideScamResponse; AC-M3-09, AC-M3-13, AC-M3-14). Inputs (phones, reasons) are never
// logged: runAction logs only the error name.

export async function submitScamReport(input: unknown): Promise<ApiResult<{ id: string }>> {
  return runAction("submitScamReport", submitScamReportSchema, input, (data) => svc.submitScamReport(data));
}

export async function respondToScamReport(input: unknown): Promise<ApiResult<{ id: string }>> {
  return runAction("respondToScamReport", respondScamSchema, input, (data) => svc.respondToScamReport(data));
}

export async function decideScamReport(input: unknown): Promise<ApiResult<Empty>> {
  return runAction("decideScamReport", decideScamReportSchema, input, (data) => admin.decideScamReport(data));
}

export async function decideScamResponse(input: unknown): Promise<ApiResult<Empty>> {
  return runAction("decideScamResponse", decideScamResponseSchema, input, (data) => admin.decideScamResponse(data));
}
