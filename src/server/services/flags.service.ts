import "server-only";
import { flagDefault, resolveFlag, type FlagName } from "@/config/flags";
import { logger } from "@/lib/logger";
import { getServerClient } from "@/server/db/server-client";

type FlagClient = Awaited<ReturnType<typeof getServerClient>>;

/**
 * Reads the stored flag. `null` when the row is missing or nothing can be read.
 * Authenticated callers read the table; anonymous callers (no select grant) use
 * `is_feature_on`, which returns a boolean only.
 */
export async function readFlag(client: FlagClient, name: FlagName): Promise<boolean | null> {
  const row = await client.from("feature_flags").select("enabled").eq("name", name).maybeSingle();
  if (!row.error) return row.data ? row.data.enabled : null;
  const rpc = await client.rpc("is_feature_on", { flag_name: name });
  if (!rpc.error && typeof rpc.data === "boolean") return rpc.data;
  logger.warn("flags: read failed, using env default", { flag: name });
  return null;
}

/** Final flag value for this request: DB value, else env default. */
export async function isFeatureOn(name: FlagName, client?: FlagClient): Promise<boolean> {
  const db = client ?? (await getServerClient());
  return resolveFlag(await readFlag(db, name), flagDefault(name));
}
