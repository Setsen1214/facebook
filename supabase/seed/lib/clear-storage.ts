// Storage part of the demo clear (AC-M6-20): removes every object a demo user owns or
// whose folder is a demo user's (via user_storage_objects, the same lookup as the anonymize
// scrub) plus the evidence images of demo scam reports. Returns the number removed.
import { must, type SeedDb } from "./client.ts";

type Obj = { bucket: string; path: string };

async function objectsOf(db: SeedDb, userIds: string[]): Promise<Obj[]> {
  const out: Obj[] = [];
  for (const uid of userIds) {
    out.push(...(must(await db.rpc("user_storage_objects", { p_uid: uid }), "user_storage_objects") as Obj[]));
  }
  const reports = must(await db.from("scam_reports").select("id").eq("is_demo", true), "demo scam reports") as { id: string }[];
  for (let i = 0; i < reports.length; i += 100) {
    const ids = reports.slice(i, i + 100).map((r) => r.id);
    const ev = must(await db.from("scam_evidence").select("path").in("report_id", ids), "scam evidence") as { path: string }[];
    out.push(...ev.map((e) => ({ bucket: "scam-evidence", path: e.path })));
  }
  return out;
}

export async function clearDemoStorage(db: SeedDb, userIds: string[]): Promise<number> {
  const objects = await objectsOf(db, userIds);
  const byBucket = new Map<string, string[]>();
  for (const o of objects) byBucket.set(o.bucket, [...(byBucket.get(o.bucket) ?? []), o.path]);
  let removed = 0;
  for (const [bucket, names] of byBucket) {
    for (let i = 0; i < names.length; i += 100) {
      const res = await db.storage.from(bucket).remove(names.slice(i, i + 100));
      removed += must(res, `remove ${bucket}`).length;
    }
  }
  return removed;
}
