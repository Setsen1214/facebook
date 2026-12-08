import "server-only";
import { marketCopy } from "@/lib/i18n/copy/market";
import { LISTING_COLUMNS, listingWriteError, toListing, type ListingRow } from "@/server/db/queries/listings";
import { fail, ok } from "@/server/http";
import { verifiedViewer, viewer, type Db } from "@/server/services/viewer.service";
import type { CreateListingInput, UpdateListingInput } from "@/server/validators/market.schema";
import type { ApiResult } from "@/types/api";
import type { Listing } from "@/types/market";

// Listing writes (spec features M3, AC-M3-01, AC-M3-02). Create needs a verified user
// (server check plus RLS) and counts one 'listing' rate-limit event; the DB checks the
// category (VALIDATION) and the 6-image limit. Images must be in the caller's own
// media-public listings/<uid>/ folder. Update and markSold touch only the caller's rows.

const m = marketCopy.errors;
const columns = (l: CreateListingInput) => ({
  title: l.title, price_mnt: l.priceMnt, category_id: l.categoryId, city: l.city, condition: l.condition, description: l.description,
});

function writeFailed(code: string | undefined): ApiResult<never> {
  const mapped = listingWriteError(code);
  return mapped === "VALIDATION" ? fail(mapped, { fields: { categoryId: m.categoryRequired } }) : fail(mapped);
}

const foreignImage = (paths: string[], uid: string) => paths.some((p) => !p.startsWith(`listings/${uid}/`));

async function replaceImages(db: Db, listingId: string, paths: string[]): Promise<boolean> {
  const del = await db.from("listing_images").delete().eq("listing_id", listingId);
  if (del.error) return false;
  if (paths.length === 0) return true;
  const rows = paths.map((path, position) => ({ listing_id: listingId, path, position }));
  return !(await db.from("listing_images").insert(rows)).error;
}

async function reload(db: Db, id: string): Promise<ApiResult<Listing>> {
  const { data, error } = await db.from("listings").select(LISTING_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error("listings: reload failed");
  return data ? ok(toListing(db, data as ListingRow)) : fail("NOT_FOUND");
}

export async function createListing(input: CreateListingInput): Promise<ApiResult<Listing>> {
  const who = await verifiedViewer("listing");
  if (!who.ok) return who;
  const { db, uid } = who.data;
  if (foreignImage(input.imagePaths, uid)) return fail("VALIDATION", { fields: { imagePaths: m.photoInvalid } });
  const { data, error } = await db.from("listings").insert({ ...columns(input), seller_id: uid }).select("id").single();
  if (error || !data) return writeFailed(error?.code);
  if (!(await replaceImages(db, data.id, input.imagePaths))) return fail("VALIDATION", { fields: { imagePaths: m.photosTooMany } });
  return reload(db, data.id);
}

export async function updateListing(input: UpdateListingInput): Promise<ApiResult<Listing>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  if (foreignImage(input.imagePaths, uid)) return fail("VALIDATION", { fields: { imagePaths: m.photoInvalid } });
  const { data, error } = await db.from("listings").update(columns(input)).eq("id", input.id).eq("seller_id", uid).select("id").maybeSingle();
  if (error) return writeFailed(error.code);
  if (!data) return fail("NOT_FOUND");
  if (!(await replaceImages(db, input.id, input.imagePaths))) return fail("VALIDATION", { fields: { imagePaths: m.photosTooMany } });
  return reload(db, input.id);
}

/** Seller moves an own listing between active and sold. */
export async function markSold(id: string, sold: boolean): Promise<ApiResult<Listing>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db
    .from("listings").update({ status: sold ? "sold" : "active" }).eq("id", id).eq("seller_id", uid).select("id").maybeSingle();
  if (error) return writeFailed(error.code);
  return data ? reload(db, id) : fail("NOT_FOUND");
}
