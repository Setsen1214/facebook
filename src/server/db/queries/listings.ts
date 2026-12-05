import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cursor } from "@/lib/cursor";
import { MEDIA_PUBLIC_BUCKET, publicUrl } from "@/server/db/storage";
import type { Database } from "@/types/database.types";
import type { Listing, ListingCondition, ListingStatus } from "@/types/market";

// Listing rows to API shapes (listings RLS: active and seeable seller, the seller, staff).
// Category name and images come from embedded rows; images are ordered by position.
type Db = SupabaseClient<Database>;

export const LISTING_COLUMNS =
  "id, seller_id, title, price_mnt, category_id, city, condition, description, status, is_demo, created_at, categories(name_mn), listing_images(path, position)";

export type ListingRow = {
  id: string; seller_id: string; title: string; price_mnt: number; category_id: string; city: string; condition: string;
  description: string | null; status: string; is_demo?: boolean; created_at: string; categories?: { name_mn: string } | null;
  listing_images?: { path: string; position: number }[] | null;
};

export function toListing(db: Db, r: ListingRow): Listing {
  const paths = [...(r.listing_images ?? [])].sort((a, b) => a.position - b.position).map((i) => i.path);
  return {
    id: r.id,
    sellerId: r.seller_id,
    title: r.title,
    priceMnt: Number(r.price_mnt),
    categoryId: r.category_id,
    categoryName: r.categories?.name_mn ?? null,
    city: r.city,
    condition: r.condition as ListingCondition,
    description: r.description,
    status: r.status as ListingStatus,
    imagePaths: paths,
    imageUrls: paths.map((p) => publicUrl(db, MEDIA_PUBLIC_BUCKET, p) ?? ""),
    isDemo: r.is_demo === true,
    createdAt: r.created_at,
  };
}

/** Postgres error of a listing write mapped to an API code. */
export function listingWriteError(code: string | undefined): "VALIDATION" | "FORBIDDEN" | "CONFLICT" | "INTERNAL" {
  if (code === "23514" || code === "22P02" || code === "23502") return "VALIDATION";
  if (code === "42501") return "FORBIDDEN";
  if (code === "P0001" || code === "23505") return "CONFLICT";
  return "INTERNAL";
}

/** Keyset filter after a price cursor (price, id), validated by lib/cursor. */
export function afterPrice(cursor: Cursor, dir: "asc" | "desc"): string {
  const op = dir === "asc" ? "gt" : "lt";
  const n = cursor.n ?? 0;
  return `price_mnt.${op}.${n},and(price_mnt.eq.${n},id.${op}.${cursor.id})`;
}

/** Text for ilike: wildcards and PostgREST separators removed. */
export const likeLiteral = (s: string) => s.replace(/[%_*\\,()"]/g, "").trim();
