import { z } from "zod";
import { businessCopy as m } from "@/lib/i18n/mn/profile";
import { isValidPriceMnt, parseMnt } from "@/lib/money";

// Business, product and directory inputs (spec features M2, AC-M2-02, AC-M2-03, AC-M2-18).

const id = z.uuid({ message: m.idInvalid });
const text = (max: number, message: string) =>
  z.string({ message }).trim().max(max, { message }).transform((v) => (v === "" ? null : v)).nullable().default(null);
export const PRODUCT_IMAGE_PATH = /^products\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;
const PHONE = /^\+?[0-9][0-9 -]{5,18}[0-9]$/;

const businessFields = z.object({
  name: z.string({ message: m.nameInvalid }).trim().min(2, { message: m.nameInvalid }).max(80, { message: m.nameInvalid }),
  categoryId: z.uuid({ message: m.categoryRequired }),
  city: text(60, m.cityTooLong),
  bio: text(1000, m.bioTooLong),
  contactKind: z.enum(["message", "email", "phone_link"]).default("message"),
  contactValue: text(200, m.contactValueRequired),
});

type BusinessFields = z.infer<typeof businessFields>;

function checkContact(b: BusinessFields, ctx: z.RefinementCtx) {
  if (b.contactKind === "message") return;
  const path = ["contactValue"];
  if (!b.contactValue) ctx.addIssue({ code: "custom", path, message: m.contactValueRequired });
  else if (b.contactKind === "email" && !z.email().safeParse(b.contactValue).success) ctx.addIssue({ code: "custom", path, message: m.emailInvalid });
  else if (b.contactKind === "phone_link" && !PHONE.test(b.contactValue)) ctx.addIssue({ code: "custom", path, message: m.phoneInvalid });
}

/** createBusiness; a message contact stores no contact value. */
export const createBusinessSchema = businessFields
  .superRefine(checkContact)
  .transform((b) => ({ ...b, contactValue: b.contactKind === "message" ? null : b.contactValue }));

export const updateBusinessSchema = businessFields
  .extend({ id })
  .superRefine(checkContact)
  .transform((b) => ({ ...b, contactValue: b.contactKind === "message" ? null : b.contactValue }));

const priceField = z
  .union([z.number(), z.string()], { message: m.priceInvalid })
  .transform((v) => (typeof v === "string" ? parseMnt(v) : v))
  .refine(isValidPriceMnt, { message: m.priceInvalid });

export const upsertProductSchema = z.object({
  id: id.optional(),
  businessId: id,
  name: z.string({ message: m.productNameInvalid }).trim().min(1, { message: m.productNameInvalid }).max(80, { message: m.productNameInvalid }),
  priceMnt: priceField,
  imagePath: z.string().regex(PRODUCT_IMAGE_PATH, { message: m.imageInvalid }).nullable().optional(),
  description: text(1000, m.bioTooLong),
});

export const deleteProductSchema = z.object({ id });

/** GET /api/directory filters, combined with AND. */
export const directoryQuerySchema = z.object({
  category: z.uuid().optional(),
  city: z.string().trim().min(1).max(60).optional(),
});

export type CreateBusinessInput = z.infer<typeof createBusinessSchema>;
export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;
export type UpsertProductInput = z.infer<typeof upsertProductSchema>;
