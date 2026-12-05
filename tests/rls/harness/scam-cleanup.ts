// Scam test hygiene: removes the scam reports (and their evidence files) that test users
// filed or that name them, so open reports never pile up in the staff queue.
import { admin, sql } from "./admin";
import type { FreshUser } from "./fresh";

const BUCKET = "scam-evidence";
const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

/** Deletes evidence objects uploaded by the users, then reports they filed or that name them. */
export async function dropScamData(users: (FreshUser | string | undefined)[]): Promise<void> {
  const ids = users.filter(Boolean).map((u) => (typeof u === "string" ? u : u!.id)).filter(isUuid);
  if (!ids.length) return;
  const list = ids.map((id) => `'${id}'`).join(",");
  const db = admin();
  const files = await sql<{ name: string }>(
    `select name from storage.objects where bucket_id = '${BUCKET}' and owner_id in (${list})`,
  );
  if (files.length) {
    const { error } = await db.storage.from(BUCKET).remove(files.map((f) => f.name));
    if (error) throw new Error(`scam evidence cleanup failed: ${error.message}`);
  }
  const { error } = await db.from("scam_reports").delete()
    .or(`reporter_id.in.(${ids.join(",")}),subject_profile_id.in.(${ids.join(",")})`);
  if (error) throw new Error(`scam report cleanup failed: ${error.message}`);
}
