import "server-only";
import { getServiceClient } from "@/server/db/service-client";

// Anonymous growth writes that the data spec routes through the service client:
// waitlist insert after the IP rate limit, and the daily source visit counter
// (spec data 3: waitlist_entries, record_source_visit). Whitelisted in eslint.config.mjs.

export type WaitlistRow = { email: string; ref_source: string | null; consent_version: string };

/** Inserts once; a duplicate email is silently kept as is (identical answer, AC-M1-23). */
export async function insertWaitlistEntry(row: WaitlistRow): Promise<void> {
  const { error } = await getServiceClient()
    .from("waitlist_entries")
    .upsert(row, { onConflict: "email", ignoreDuplicates: true });
  if (error) throw new Error("waitlist insert failed");
}

/** +1 on today's counter of an active source; false for unknown or inactive slugs. */
export async function recordSourceVisit(slug: string): Promise<boolean> {
  const { data, error } = await getServiceClient().rpc("record_source_visit", { p_slug: slug });
  if (error) throw new Error("record visit failed");
  return data === true;
}
