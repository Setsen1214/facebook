import "server-only";
import { businessCopy as m } from "@/lib/i18n/copy/profile";
import * as q from "@/server/db/queries/businesses";
import { fail, ok } from "@/server/http";
import { verifiedViewer, viewer } from "@/server/services/viewer.service";
import type { CreateBusinessInput, UpdateBusinessInput, UpsertProductInput } from "@/server/validators/business.schema";
import type { ApiResult } from "@/types/api";
import type { Business, Category, Product } from "@/types/business";

// Business profiles and products (spec features M2, AC-M2-02, AC-M2-03). Create needs a
// verified user; the DB trigger allows 3 per owner (CONFLICT) and only active business
// categories (VALIDATION). Products: owner only (RLS), price in whole tugrik, image in
// the caller's media-public products/<uid>/ folder.

const columns = (b: CreateBusinessInput) => ({
  name: b.name, category_id: b.categoryId, city: b.city, bio: b.bio, contact_kind: b.contactKind, contact_value: b.contactValue,
});

function writeFailed(code: string | undefined): ApiResult<never> {
  const mapped = q.businessWriteError(code);
  return mapped === "VALIDATION" ? fail(mapped, { fields: { categoryId: m.categoryRequired } }) : fail(mapped);
}

export async function createBusiness(input: CreateBusinessInput): Promise<ApiResult<Business>> {
  const who = await verifiedViewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db.from("businesses").insert({ ...columns(input), owner_id: uid }).select(q.BUSINESS_COLUMNS).single();
  return error || !data ? writeFailed(error?.code) : ok(q.toBusiness(db, data));
}

export async function updateBusiness(input: UpdateBusinessInput): Promise<ApiResult<Business>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db
    .from("businesses").update(columns(input)).eq("id", input.id).eq("owner_id", uid).select(q.BUSINESS_COLUMNS).maybeSingle();
  if (error) return writeFailed(error.code);
  return data ? ok(q.toBusiness(db, data)) : fail("NOT_FOUND");
}

export async function getBusiness(id: string): Promise<ApiResult<{ business: Business; products: Product[] }>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db } = who.data;
  const [b, p] = await Promise.all([
    db.from("businesses").select(q.BUSINESS_COLUMNS).eq("id", id).maybeSingle(),
    db.from("business_products").select(q.PRODUCT_COLUMNS).eq("business_id", id).order("created_at").limit(100),
  ]);
  if (b.error || p.error) throw new Error("businesses: select failed");
  if (!b.data) return fail("NOT_FOUND");
  return ok({ business: q.toBusiness(db, b.data), products: (p.data ?? []).map((r) => q.toProduct(db, r)) });
}

/** Visible businesses of one owner (max 3, profile businesses tab, AC-M2-02). */
export async function listOwnerBusinesses(ownerId: string): Promise<ApiResult<Business[]>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db } = who.data;
  const { data, error } = await db.from("businesses").select(q.BUSINESS_COLUMNS).eq("owner_id", ownerId).eq("status", "visible").order("created_at");
  if (error) throw new Error("businesses: owner select failed");
  return ok((data ?? []).map((r) => q.toBusiness(db, r)));
}

export async function listCategories(): Promise<ApiResult<Category[]>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.from("categories").select("id, kind, slug, name_mn, sort, active").eq("kind", "business").eq("active", true).order("sort");
  if (error) throw new Error("businesses: categories select failed");
  return ok((data ?? []).map((c) => ({ id: c.id, kind: "business", slug: c.slug, nameMn: c.name_mn, sort: c.sort, active: c.active })));
}

export async function upsertProduct(input: UpsertProductInput): Promise<ApiResult<Product>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  if (input.imagePath && !input.imagePath.startsWith(`products/${uid}/`)) return fail("VALIDATION", { fields: { imagePath: m.imageInvalid } });
  const fields = { name: input.name, price_mnt: input.priceMnt, image_path: input.imagePath ?? null, description: input.description };
  const write = input.id
    ? db.from("business_products").update(fields).eq("id", input.id).eq("business_id", input.businessId).select(q.PRODUCT_COLUMNS).maybeSingle()
    : db.from("business_products").insert({ ...fields, business_id: input.businessId }).select(q.PRODUCT_COLUMNS).maybeSingle();
  const { data, error } = await write;
  if (error) return fail(error.code === "42501" ? "FORBIDDEN" : "INTERNAL");
  return data ? ok(q.toProduct(db, data)) : fail("NOT_FOUND");
}

export async function deleteProduct(id: string): Promise<ApiResult<{ id: string }>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { data, error } = await who.data.db.from("business_products").delete().eq("id", id).select("id");
  if (error) throw new Error("businesses: product delete failed");
  return (data ?? []).length > 0 ? ok({ id }) : fail("NOT_FOUND");
}
