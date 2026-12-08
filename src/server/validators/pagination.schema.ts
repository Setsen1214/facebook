import { z } from "zod";
import { errorMessages } from "@/lib/i18n/copy/errors";
import { clampLimit, decodeCursor, type Cursor } from "@/lib/cursor";

// Query of every cursor list route (spec features cursor contract, AC-M2-11, AC-M2-32).
// limit is clamped, never rejected; a malformed cursor is a VALIDATION error.

export const cursorField = z
  .string()
  .optional()
  .nullable()
  .transform((value, ctx): Cursor | null => {
    if (value === undefined || value === null || value === "") return null;
    const cursor = decodeCursor(value);
    if (!cursor) {
      ctx.addIssue({ code: "custom", message: errorMessages.VALIDATION });
      return z.NEVER;
    }
    return cursor;
  });

export const paginationSchema = z.object({
  cursor: cursorField,
  limit: z.unknown().transform(clampLimit),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

/** Reads cursor and limit from URL search params. */
export function paginationFrom(params: URLSearchParams) {
  return paginationSchema.safeParse({ cursor: params.get("cursor"), limit: params.get("limit") ?? undefined });
}
