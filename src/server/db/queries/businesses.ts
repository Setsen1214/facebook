import type { SupabaseClient } from "@supabase/supabase-js";
import { MEDIA_PUBLIC_BUCKET, publicUrl } from "@/server/db/storage";
import type { Database } from "@/types/database.types";
import type { Business, ContactKind, Product } from "@/types/business";
import type { ContentStatus } from "@/types/post";

// Business and product rows to API shapes (businesses RLS: visible and seeable owner, the
// owner, staff). The category name comes from the embedded categories row.
type Db = SupabaseClient<Database>;

export const BUSINESS_COLUMNS =
  "id, owner_id, name, category_id, city, bio, avatar_path, contact_kind, contact_value, status, moderation_reason, created_at, categories(name_mn)";
export const PRODUCT_COLUMNS = "id, business_id, name, price_mnt, image_path, description";

export type BusinessRow = {
  id: string; owner_id: string; name: string; category_id: string; city: string | null; bio: string | null;
  avatar_path: string | null; contact_kind: string; contact_value: string | null; status: string;
  moderation_reason: string | null; created_at: string; categories?: { name_mn: string } | null;
};
export type ProductRow = { id: string; business_id: string; name: string; price_mnt: number; image_path: string | null; description: string | null };

export function toBusiness(db: Db, r: BusinessRow): Business {
  return {
    id: r.id,
    ownerId: r.owner_id,
    name: r.name,
    categoryId: r.category_id,
    categoryName: r.categories?.name_mn ?? null,
    city: r.city,
    bio: r.bio,
    avatarUrl: publicUrl(db, MEDIA_PUBLIC_BUCKET, r.avatar_path),
    contactKind: r.contact_kind as ContactKind,
    contactValue: r.contact_kind === "message" ? null : r.contact_value,
    status: r.status as ContentStatus,
    moderationReason: r.moderation_reason,
    createdAt: r.created_at,
  };
}

export function toProduct(db: Db, r: ProductRow): Product {
  return {
    id: r.id,
    businessId: r.business_id,
    name: r.name,
    priceMnt: r.price_mnt,
    imageUrl: publicUrl(db, MEDIA_PUBLIC_BUCKET, r.image_path),
    description: r.description,
  };
}

/** Maps a write error: limit of 3 is CONFLICT, an unavailable category VALIDATION. */
export function businessWriteError(code: string | undefined): "CONFLICT" | "VALIDATION" | "FORBIDDEN" | "INTERNAL" {
  if (code === "P0001") return "CONFLICT";
  if (code === "23514") return "VALIDATION";
  return code === "42501" ? "FORBIDDEN" : "INTERNAL";
}

/** Adds category names to rows read without the embed (search function rows). */
export async function withCategoryNames(db: Db, rows: BusinessRow[]): Promise<BusinessRow[]> {
  const ids = [...new Set(rows.map((r) => r.category_id))];
  if (ids.length === 0) return rows;
  const { data, error } = await db.from("categories").select("id, name_mn").in("id", ids);
  if (error) throw new Error("businesses: categories select failed");
  const names = new Map((data ?? []).map((c) => [c.id, c.name_mn]));
  return rows.map((r) => ({ ...r, categories: names.has(r.category_id) ? { name_mn: names.get(r.category_id) ?? "" } : null }));
}
