// M3 E2E fixtures: the seeded listing category, service-role listings and scam queue
// hygiene. Listings made here skip the form (the form itself is tested once).
import { admin } from "../../rls/harness/admin";

type Category = { id: string; nameMn: string };
let other: Category | undefined;

/** The active 'other' listing category seeded by m3_listings. */
export async function listingCategory(): Promise<Category> {
  if (!other) {
    const { data, error } = await admin().from("categories").select("id, name_mn").eq("kind", "listing").eq("slug", "other").single();
    if (error || !data) throw new Error(`listing category missing: ${error?.message}`);
    other = { id: data.id, nameMn: data.name_mn };
  }
  return other;
}

type ListingSeed = { title: string; price?: number; city?: string; condition?: "new" | "like_new" | "used" | "for_parts" };

/** An active listing by `sellerId`; returns its id. */
export async function seedListing(sellerId: string, seed: ListingSeed): Promise<string> {
  const { data, error } = await admin().from("listings").insert({
    seller_id: sellerId, title: seed.title, price_mnt: seed.price ?? 15000, category_id: (await listingCategory()).id,
    city: seed.city ?? "Улаанбаатар", condition: seed.condition ?? "used",
  }).select("id").single();
  if (error || !data) throw new Error(`seed listing failed: ${error?.message}`);
  return data.id;
}

/**
 * The staff queue shows the 50 oldest open reports. Open reports left by earlier RLS or
 * E2E runs (older than 30 minutes) are dismissed first, so this run's report is listed.
 */
export async function clearStaleScamReports() {
  const cutoff = new Date(Date.now() - 30 * 60_000).toISOString();
  const { error } = await admin().from("scam_reports").update({ status: "dismissed", decided_at: new Date().toISOString(), decision_reason: "e2e cleanup" })
    .eq("status", "open").lt("created_at", cutoff);
  if (error) throw new Error(`scam cleanup failed: ${error.message}`);
}
