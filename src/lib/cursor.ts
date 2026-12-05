import { z } from "zod";

// Opaque keyset cursor for every M2 list (spec features "Cursor pagination contract",
// AC-M2-11, AC-M2-32). base64url of JSON { tier?, n?, ts, id }; n is a whole-number sort
// key (listing price, M3). Pure, no I/O.

export const LIMIT_MIN = 10;
export const LIMIT_MAX = 20;
export const LIMIT_DEFAULT = 15;

const cursorShape = z
  .object({
    tier: z.number().int().min(0).max(9).optional(),
    n: z.number().int().min(0).max(10_000_000_000).optional(),
    ts: z.iso.datetime({ offset: true }),
    id: z.uuid(),
  })
  .strict();

export type Cursor = z.infer<typeof cursorShape>;

// The JSON is ASCII only (digits, ISO time, uuid), so btoa/atob work in Node and browsers.
const toB64url = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) => atob(s.replace(/-/g, "+").replace(/_/g, "/"));

/** Encodes a cursor from the last row of a page. */
export function encodeCursor(cursor: Cursor): string {
  return toB64url(JSON.stringify(cursorShape.parse(cursor)));
}

/** Decodes an opaque cursor; null when missing, malformed or tampered. */
export function decodeCursor(value: string | null | undefined): Cursor | null {
  if (!value || value.length > 300 || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const parsed = cursorShape.safeParse(JSON.parse(fromB64url(value)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Clamps a requested page size to 10-20; missing or not a number gives 15. */
export function clampLimit(value: unknown): number {
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n)) return LIMIT_DEFAULT;
  return Math.min(LIMIT_MAX, Math.max(LIMIT_MIN, Math.trunc(n)));
}

/**
 * Builds a page from rows fetched with limit + 1: the extra row only signals that a next
 * page exists. nextCursor is null on the last page.
 */
export function toPage<T>(rows: T[], limit: number, cursorOf: (row: T) => Cursor): { items: T[]; nextCursor: string | null } {
  const items = rows.slice(0, limit);
  const last = items[items.length - 1];
  return { items, nextCursor: rows.length > limit && last ? encodeCursor(cursorOf(last)) : null };
}
