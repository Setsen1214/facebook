import type { Cursor } from "@/lib/cursor";

// PostgREST filter for "rows after the cursor" in (created_at, id) order. The cursor was
// validated by lib/cursor (ISO time and uuid only), so the values are safe to quote here.
// Use with .or(); `desc` pages go to older rows, `asc` pages to newer rows.

export function afterCursor(cursor: Cursor, dir: "asc" | "desc", column = "created_at"): string {
  const op = dir === "asc" ? "gt" : "lt";
  const ts = `"${cursor.ts}"`;
  return `${column}.${op}.${ts},and(${column}.eq.${ts},id.${op}.${cursor.id})`;
}

type Keyed = { created_at: string; id: string };
const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const byKey = (a: Keyed, b: Keyed) => Date.parse(a.created_at) - Date.parse(b.created_at) || order(a.created_at, b.created_at) || order(a.id, b.id);

/** Merges lists already in (created_at, id) ascending order (several tables, one queue); first `take`. */
export function mergeAsc<T extends Keyed>(take: number, ...lists: T[][]): T[] {
  return lists.flat().sort(byKey).slice(0, take);
}
