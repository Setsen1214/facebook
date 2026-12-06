// M3 market fixtures: a listing category, listings, a conversation, a completed deal.
import { admin } from "./admin";
import type { FreshUser } from "./fresh";
import { TINY_PNG } from "./verification";
import { CONSENT_VERSIONS } from "@/config/consent-versions";

let cat: string | undefined;

/** Id of the active 'other' listing category (seeded by m3_listings). */
export async function listingCategory(): Promise<string> {
  cat ??= (await admin().from("categories").select("id").eq("kind", "listing").eq("slug", "other").single()).data!.id;
  return cat;
}

export async function listingInsert(u: FreshUser, title = "Туршилтын бараа", extra: Record<string, unknown> = {}) {
  return u.db.from("listings").insert({
    seller_id: u.id, title, price_mnt: 15000, category_id: await listingCategory(), city: "УБ", condition: "used", ...extra,
  }).select("id").single();
}

/** Creates a listing as the user and returns its id (throws on denial). */
export async function listingAs(u: FreshUser, title?: string): Promise<string> {
  const { data, error } = await listingInsert(u, title);
  if (error || !data) throw new Error(`listing failed: ${error?.message}`);
  return data.id;
}

/** Buyer opens a conversation with the seller and starts a deal on the listing. */
export async function dealOn(listingId: string, seller: FreshUser, buyer: FreshUser): Promise<string> {
  const conv = await buyer.db.rpc("open_conversation", { p_other: seller.id });
  if (conv.error) throw new Error(`open_conversation failed: ${conv.error.message}`);
  const deal = await buyer.db.rpc("start_deal", { p_listing: listingId });
  if (deal.error || !deal.data) throw new Error(`start_deal failed: ${deal.error?.message}`);
  return deal.data;
}

/** A new listing and a deal that both parties confirmed. */
export async function completedDeal(seller: FreshUser, buyer: FreshUser): Promise<string> {
  const id = await dealOn(await listingAs(seller), seller, buyer);
  for (const u of [seller, buyer]) {
    const r = await u.db.rpc("confirm_deal", { p_deal: id });
    if (r.error) throw new Error(`confirm_deal failed: ${r.error.message}`);
  }
  return id;
}

export type ScamOpts = { kind?: "username" | "phone" | "profile"; handle?: string | null; phoneHex?: string | null; files?: number };

/** Uploads evidence into scam-evidence/<id>/ and submits the report; returns the rpc result. */
export async function submitScam(u: FreshUser, opts: ScamOpts = {}) {
  const id = crypto.randomUUID();
  const paths: string[] = [];
  for (let i = 0; i < (opts.files ?? 1); i++) {
    const p = `${id}/${crypto.randomUUID()}.png`;
    const up = await u.db.storage.from("scam-evidence").upload(p, TINY_PNG, { contentType: "image/png" });
    if (up.error) throw new Error(`evidence upload failed: ${up.error.message}`);
    paths.push(p);
  }
  const kind = opts.kind ?? "username";
  return u.db.rpc("submit_scam_report", {
    p_id: id, p_subject_kind: kind, p_handle: (opts.handle ?? (kind === "phone" ? null : "nobody-here")) as string,
    p_phone_hmac: (opts.phoneHex ? `\\x${opts.phoneHex}` : null) as string, p_scam_type: "non_delivery",
    p_description: "Мөнгө шилжүүлсэн ч бараа ирээгүй.", p_paths: paths, p_consent_version: CONSENT_VERSIONS.scam_report,
  });
}
