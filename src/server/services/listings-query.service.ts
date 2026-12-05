import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { blankAuthor, fetchAuthors } from "@/server/db/queries/authors";
import { afterCursor } from "@/server/db/queries/keyset";
import { afterPrice, likeLiteral, LISTING_COLUMNS, toListing, type ListingRow } from "@/server/db/queries/listings";
import { fail, ok } from "@/server/http";
import { isVerified, viewer } from "@/server/services/viewer.service";
import type { ListingsQuery } from "@/server/validators/market.schema";
import type { ApiResult } from "@/types/api";
import type { Category } from "@/types/business";
import type { Listing, ListingDetail } from "@/types/market";
import type { Page } from "@/types/post";

// Listing reads (spec features M3, AC-M3-03, AC-M3-04). Search filters combine with AND;
// only active listings (sold, hidden and removed are never in results, also not the
// caller's own). Demo rows are listed with isDemo for the "Demo" label (AC-M6-16). Keyset by (created_at, id) for newest, (price, id) for price sorts.

type Query = ListingsQuery & { limit: number };

export async function listListings(input: Query): Promise<ApiResult<Page<Listing>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db } = who.data;
  let query = db.from("listings").select(LISTING_COLUMNS).eq("status", "active");
  const q = input.q ? likeLiteral(input.q) : "";
  if (q) query = query.ilike("title", `%${q}%`);
  if (input.category) query = query.eq("category_id", input.category);
  const city = input.city ? likeLiteral(input.city) : "";
  if (city) query = query.ilike("city", city);
  if (input.condition) query = query.eq("condition", input.condition);
  if (input.minPrice !== undefined) query = query.gte("price_mnt", input.minPrice);
  if (input.maxPrice !== undefined) query = query.lte("price_mnt", input.maxPrice);
  const byPrice = input.sort !== "newest";
  const asc = input.sort === "price_asc";
  if (input.cursor) query = query.or(byPrice ? afterPrice(input.cursor, asc ? "asc" : "desc") : afterCursor(input.cursor, "desc"));
  query = byPrice
    ? query.order("price_mnt", { ascending: asc }).order("id", { ascending: asc })
    : query.order("created_at", { ascending: false }).order("id", { ascending: false });
  const { data, error } = await query.limit(input.limit + 1);
  if (error) throw new Error("listings: search failed");
  const rows = (data ?? []) as ListingRow[];
  const cursorOf = (r: ListingRow): Cursor => (byPrice ? { n: Number(r.price_mnt), ts: r.created_at, id: r.id } : { ts: r.created_at, id: r.id });
  const page = toPage(rows, input.limit, cursorOf);
  return ok({ items: page.items.map((r) => toListing(db, r)), nextCursor: page.nextCursor });
}

/** The caller's own listings in every state but removed, newest first. */
export async function listMine(cursor: Cursor | null, limit: number): Promise<ApiResult<Page<Listing>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  let query = db.from("listings").select(LISTING_COLUMNS).eq("seller_id", uid).neq("status", "removed");
  if (cursor) query = query.or(afterCursor(cursor, "desc"));
  const { data, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(limit + 1);
  if (error) throw new Error("listings: mine failed");
  const page = toPage((data ?? []) as ListingRow[], limit, (r) => ({ ts: r.created_at, id: r.id }));
  return ok({ items: page.items.map((r) => toListing(db, r)), nextCursor: page.nextCursor });
}

/** One listing with its seller; NOT_FOUND when RLS hides it. */
export async function getListing(id: string): Promise<ApiResult<ListingDetail>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db.from("listings").select(LISTING_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error("listings: select failed");
  if (!data) return fail("NOT_FOUND");
  const listing = toListing(db, data as ListingRow);
  const [authors, verified] = await Promise.all([fetchAuthors(db, [listing.sellerId]), isVerified(db, uid)]);
  const seller = authors.get(listing.sellerId) ?? blankAuthor(listing.sellerId);
  return ok({ ...listing, seller, isMine: listing.sellerId === uid, viewerVerified: verified });
}

export async function listListingCategories(): Promise<ApiResult<Category[]>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.from("categories").select("id, slug, name_mn, sort, active").eq("kind", "listing").eq("active", true).order("sort");
  if (error) throw new Error("listings: categories failed");
  return ok((data ?? []).map((c) => ({ id: c.id, kind: "listing", slug: c.slug, nameMn: c.name_mn, sort: c.sort, active: c.active })));
}
