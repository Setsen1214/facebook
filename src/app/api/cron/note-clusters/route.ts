import type { NextRequest } from "next/server";
import { getEnv } from "@/config/env";
import { isCronAuthorized } from "@/lib/cron-auth";
import { logger } from "@/lib/logger";
import { fail, failFromError, toResponse } from "@/server/http";
import { computeNoteClusters } from "@/server/services/cron-note-clusters.service";

// Vercel Cron, daily (spec data 10.4, AC-M4-09): rebuilds note_rater_clusters. Bearer
// CRON_SECRET or 401.
export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"), getEnv().CRON_SECRET)) {
    return toResponse(fail("UNAUTHENTICATED"));
  }
  try {
    return toResponse(await computeNoteClusters());
  } catch (error) {
    logger.error("cron.note-clusters failed", { errorName: error instanceof Error ? error.name : "unknown" });
    return toResponse(failFromError(error));
  }
}
