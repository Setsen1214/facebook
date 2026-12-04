import { logger } from "@/lib/logger";
import { failFromError, toResponse } from "@/server/http";
import { getPublicStats } from "@/server/services/stats.service";

// GET /api/stats (spec features API, AC-M1-26): public totals and per-source counts.
// Readable by anon; shared caches may keep it for 10 seconds.

export async function GET() {
  try {
    const response = toResponse(await getPublicStats());
    response.headers.set("Cache-Control", "public, max-age=0, s-maxage=10, stale-while-revalidate=10");
    return response;
  } catch (error) {
    logger.error("api.stats failed", { errorName: error instanceof Error ? error.name : "unknown" });
    return toResponse(failFromError(error));
  }
}
