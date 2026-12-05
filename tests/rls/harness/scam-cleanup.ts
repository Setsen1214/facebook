// Test storage and scam hygiene: removes files the test users uploaded, and the scam
// reports they filed or that name them, so open reports never pile up in the staff queue.
import { admin, sql } from "./admin";
import type { FreshUser } from "./fresh";

const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);
const idsOf = (users: (FreshUser | string | undefined)[]) =>
  users.filter(Boolean).map((u) => (typeof u === "string" ? u : u!.id)).filter(isUuid);

/** Deletes every object in `bucket` uploaded by the users (through the storage API). */
export async function dropOwnedFiles(bucket: string, users: (FreshUser | string | undefined)[]): Promise<void> {
  const ids = idsOf(users);
  if (!ids.length || !/^[a-z-]+$/.test(bucket)) return;
  const list = ids.map((id) => `'${id}'`).join(",");
  const files = await sql<{ name: string }>(
    `select name from storage.objects where bucket_id = '${bucket}' and owner_id in (${list})`,
  );
  if (!files.length) return;
  const { error } = await admin().storage.from(bucket).remove(files.map((f) => f.name));
  if (error) throw new Error(`${bucket} cleanup failed: ${error.message}`);
}

/** Deletes evidence objects uploaded by the users, then reports they filed or that name them. */
export async function dropScamData(users: (FreshUser | string | undefined)[]): Promise<void> {
  const ids = idsOf(users);
  if (!ids.length) return;
  await dropOwnedFiles("scam-evidence", ids);
  const { error } = await admin().from("scam_reports").delete()
    .or(`reporter_id.in.(${ids.join(",")}),subject_profile_id.in.(${ids.join(",")})`);
  if (error) throw new Error(`scam report cleanup failed: ${error.message}`);
}
