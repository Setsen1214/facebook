import { z } from "zod";
import { marketCopy } from "@/lib/i18n/copy/market";
import { cursorField } from "@/server/validators/pagination.schema";

// Listing, deal and review inputs (spec features M3, AC-M3-02..06). Prices are whole
// tugrik 0..10^10; images are media-public paths in the caller's listings folder.
const m = marketCopy.errors;
export const MAX_LISTING_PRICE = 10_000_000_000;
export const CONDITIONS = ["new", "like_new", "used", "for_parts"] as const;
export const LISTING_SORTS = ["newest", "price_asc", "price_desc"] as const;
export const LISTING_IMAGE_PATH = /^listings\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

const id = z.uuid({ error: () => m.idInvalid });
const price = (message: () => string) =>
  z.union([z.number(), z.string()], { error: message })
    .transform((v) => (typeof v === "string" ? Number(v.replace(/[\s,₮]/g, "")) : v))
    .refine((v) => v !== null && Number.isInteger(v) && v >= 0 && v <= MAX_LISTING_PRICE, { error: message });

/** Arrays may arrive as JSON text from FormData. */
const jsonArray = (v: unknown) => {
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return v; }
};

const listingFields = z.object({
  title: z.string({ error: () => m.titleInvalid }).trim().min(3, { error: () => m.titleInvalid }).max(80, { error: () => m.titleInvalid }),
  priceMnt: price(() => m.priceInvalid),
  categoryId: z.uuid({ error: () => m.categoryRequired }),
  city: z.string({ error: () => m.cityRequired }).trim().min(1, { error: () => m.cityRequired }).max(60, { error: () => m.cityRequired }),
  condition: z.enum(CONDITIONS, { error: () => m.conditionInvalid }),
  description: z.string().trim().max(2000, { error: () => m.descriptionTooLong }).transform((v) => v || null).nullable().default(null),
  imagePaths: z.preprocess(jsonArray, z.array(z.string().regex(LISTING_IMAGE_PATH, { error: () => m.photoInvalid }), { error: () => m.photoInvalid })
    .max(6, { error: () => m.photosTooMany })
    .refine((a) => new Set(a).size === a.length, { error: () => m.photoInvalid })).default([]),
});

export const createListingSchema = listingFields;
export const updateListingSchema = listingFields.extend({ id });
export const markSoldSchema = z.object({
  id,
  sold: z.preprocess((v) => (v === "false" ? false : v === "true" ? true : v), z.boolean()).default(true),
});

export const startDealSchema = z.object({ listingId: id });
export const confirmDealSchema = z.object({ dealId: id });
export const submitReviewSchema = z.object({
  dealId: id,
  stars: z.coerce.number({ error: () => m.starsInvalid }).int({ error: () => m.starsInvalid }).min(1, { error: () => m.starsInvalid }).max(5, { error: () => m.starsInvalid }),
  body: z.string().trim().max(1000, { error: () => m.reviewTooLong }).transform((v) => v || null).nullable().default(null),
});

const optional = <T extends z.ZodType>(s: T) => z.preprocess((v) => (v === "" || v === null ? undefined : v), s.optional());

/** GET /api/listings filters, combined with AND (AC-M3-03). */
export const listingsQuerySchema = z.object({
  q: optional(z.string().trim().min(1).max(80)),
  category: optional(z.uuid()),
  city: optional(z.string().trim().min(1).max(60)),
  minPrice: optional(price(() => m.filterInvalid)),
  maxPrice: optional(price(() => m.filterInvalid)),
  condition: optional(z.enum(CONDITIONS)),
  sort: optional(z.enum(LISTING_SORTS)).transform((v) => v ?? "newest"),
  cursor: cursorField,
}).refine((f) => f.minPrice === undefined || f.maxPrice === undefined || f.minPrice <= f.maxPrice, { error: () => m.filterInvalid, path: ["maxPrice"] });

export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
export type SubmitReviewInput = z.infer<typeof submitReviewSchema>;
export type ListingsQuery = z.infer<typeof listingsQuerySchema>;
