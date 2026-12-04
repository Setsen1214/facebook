import type { NextRequest } from "next/server";
import { getEnv } from "@/config/env";
import { isCronAuthorized } from "@/lib/cron-auth";
import { logger } from "@/lib/logger";
import { fail, failFromError, toResponse } from "@/server/http";
import { anonymizeDueAccounts } from "@/server/services/cron-anonymize.service";

// Vercel Cron, daily (spec 6.2). Bearer CRON_SECRET or 401.
export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"), getEnv().CRON_SECRET)) {
    return toResponse(fail("UNAUTHENTICATED"));
  }
  try {
    return toResponse(await anonymizeDueAccounts());
  } catch (error) {
    logger.error("cron.anonymize-accounts failed", { errorName: error instanceof Error ? error.name : "unknown" });
    return toResponse(failFromError(error));
  }
}
