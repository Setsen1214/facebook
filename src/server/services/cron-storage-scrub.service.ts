import "server-only";
import { getServiceClient } from "@/server/db/service-client";

// Storage scrub for account anonymization (spec data 10.5, TODO ANON_STORAGE_OUTLET_DOCS).
// user_storage_objects(uid) lists the user's objects in every bucket (avatars, media-public,
// dm-media, id-docs, scam-evidence except upheld reports, outlet-docs, teen-media); they are
// removed through the Storage API in chunks. System job (service role). Throws on failure,
// so the caller skips the account and the next daily run retries. Paths are never logged.

const CHUNK = 100;

export async function scrubUserStorage(uid: string): Promise<number> {
  const db = getServiceClient();
  const { data, error } = await db.rpc("user_storage_objects", { p_uid: uid });
  if (error) throw new Error("storage-scrub: listing failed");
  const byBucket = new Map<string, string[]>();
  for (const row of (data ?? []) as { bucket: string; path: string }[]) {
    byBucket.set(row.bucket, [...(byBucket.get(row.bucket) ?? []), row.path]);
  }
  let removed = 0;
  for (const [bucket, paths] of byBucket) {
    for (let i = 0; i < paths.length; i += CHUNK) {
      const part = paths.slice(i, i + CHUNK);
      const res = await db.storage.from(bucket).remove(part);
      if (res.error) throw new Error("storage-scrub: remove failed");
      removed += part.length;
    }
  }
  return removed;
}
