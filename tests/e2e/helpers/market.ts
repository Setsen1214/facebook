// M3 E2E fixtures: the seeded listing category and service-role listings. Listings made
// here skip the form (the form itself is tested once).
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
