import "server-only";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/server/db/service-client";
import { ok } from "@/server/http";
import type { ApiResult } from "@/types/api";

// Daily metadata retention (spec 6.2 purge-metadata): purge_metadata() deletes decided
// verification requests older than 1 year, audit rows older than 2 years and consent rows
// of anonymized accounts older than 1 year. System job: service role. Only counts logged.

export type PurgeMetadataResult = { verificationRequests: number; audit: number; consents: number };

export async function purgeMetadata(): Promise<ApiResult<PurgeMetadataResult>> {
  const { data, error } = await getServiceClient().rpc("purge_metadata");
  if (error) throw new Error("cron.purge-metadata: rpc failed");
  const r = (data ?? {}) as Record<string, unknown>;
  const out = {
    verificationRequests: Number(r.verification_requests) || 0,
    audit: Number(r.audit) || 0,
    consents: Number(r.consents) || 0,
  };
  logger.info("cron.purge-metadata: done", out);
  return ok(out);
}
