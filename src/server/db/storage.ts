import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

// Storage helpers (spec data 9). The caller chooses the client: the user's client for
// owner uploads (bucket policies apply); the service client, from whitelisted admin and
// cron services only, for signed URLs and deletes.
type Db = SupabaseClient<Database>;

export const ID_DOCS_BUCKET = "id-docs";
export const AVATARS_BUCKET = "avatars";
export const MEDIA_PUBLIC_BUCKET = "media-public";
export const DM_MEDIA_BUCKET = "dm-media";
export const SCAM_EVIDENCE_BUCKET = "scam-evidence";
export const OUTLET_DOCS_BUCKET = "outlet-docs";
export const TEEN_MEDIA_BUCKET = "teen-media";

/** Public URL of an object in a public bucket (avatars, media-public). No network call. */
export function publicUrl(db: Db, bucket: string, path: string | null): string | null {
  return path ? db.storage.from(bucket).getPublicUrl(path).data.publicUrl : null;
}

/** Uploads bytes; never overwrites. Returns true on success. */
export async function uploadObject(db: Db, bucket: string, path: string, bytes: Uint8Array, contentType: string) {
  const { error } = await db.storage.from(bucket).upload(path, bytes, { contentType, upsert: false });
  return !error;
}

/** Signed URLs in the same order as `paths`, or null if any could not be made. */
export async function signedUrls(db: Db, bucket: string, paths: string[], expiresInSec: number) {
  const { data, error } = await db.storage.from(bucket).createSignedUrls(paths, expiresInSec);
  if (error || !data || data.length !== paths.length || data.some((d) => !d.signedUrl)) return null;
  return paths.map((p) => data.find((d) => d.path === p)?.signedUrl ?? "");
}

/** Deletes every object directly under `prefix` (one folder level). True when none remain. */
export async function removeFolder(db: Db, bucket: string, prefix: string): Promise<boolean> {
  const folder = prefix.replace(/\/+$/, "");
  const { data, error } = await db.storage.from(bucket).list(folder, { limit: 100 });
  if (error) return false;
  const names = (data ?? []).filter((o) => o.id).map((o) => `${folder}/${o.name}`);
  if (names.length === 0) return true;
  const removed = await db.storage.from(bucket).remove(names);
  return !removed.error;
}
