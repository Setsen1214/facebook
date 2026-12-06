import "server-only";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/server/db/service-client";
import { OUTLET_DOCS_BUCKET } from "@/server/db/storage";

// Launch fix M6: outlet certificates left after a decision, or uploaded and never used,
// are deleted by the daily purge (spec data 9). The DB function picks the paths
// (decided outlet, or no outlet and older than the cutoff); pending applications stay.
export type OutletPurge = { purged: number; failed: number };

export async function purgeOutletDocs(cutoffIso: string, limit = 200): Promise<OutletPurge> {
  const db = getServiceClient();
  const { data, error } = await db.rpc("outlet_docs_due", { p_cutoff: cutoffIso, p_limit: limit });
  if (error) throw new Error("cron.purge-outlet-docs: listing failed");
  const paths = ((data ?? []) as Array<{ path: string }>).map((r) => r.path);
  if (paths.length === 0) return { purged: 0, failed: 0 };
  const removed = await db.storage.from(OUTLET_DOCS_BUCKET).remove(paths);
  const result = removed.error ? { purged: 0, failed: paths.length } : { purged: paths.length, failed: 0 };
  logger.info("cron.purge-outlet-docs: done", result);
  return result;
}
