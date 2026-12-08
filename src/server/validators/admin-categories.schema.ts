import { z } from "zod";
import { categoriesCopy as m } from "@/lib/i18n/copy/admin-content";

// upsertCategory (spec features M2, AC-M2-30, AC-M3-15). No id creates a category; with
// an id it renames, reorders or (de)activates it. Checkbox values come as "on".

export const upsertCategorySchema = z.object({
  id: z.uuid().optional().or(z.literal("").transform(() => undefined)),
  kind: z.enum(["business", "listing"]),
  slug: z.string({ error: () => m.slugInvalid }).trim().regex(/^[a-z0-9-]{2,40}$/, { error: () => m.slugInvalid }),
  nameMn: z.string({ error: () => m.nameInvalid }).trim().min(2, { error: () => m.nameInvalid }).max(60, { error: () => m.nameInvalid }),
  sort: z.coerce.number({ error: () => m.sortInvalid }).int({ error: () => m.sortInvalid }).min(0, { error: () => m.sortInvalid }).max(10000, { error: () => m.sortInvalid }),
  active: z.union([z.boolean(), z.literal("on"), z.literal("true"), z.literal("false")]).optional()
    .transform((v) => v === true || v === "on" || v === "true"),
});

export type UpsertCategoryInput = z.infer<typeof upsertCategorySchema>;
