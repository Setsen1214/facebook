import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { BUSINESS_COLUMNS, toBusiness } from "@/server/db/queries/businesses";
import { afterCursor } from "@/server/db/queries/keyset";
import { ok } from "@/server/http";
import { viewer } from "@/server/services/viewer.service";
import type { ApiResult } from "@/types/api";
import type { Business } from "@/types/business";
import type { Page } from "@/types/post";

// GET /api/directory (spec features M2, AC-M2-18). Category and city filters combine with
// AND; only visible businesses (an owner's own hidden ones are not listed either). The
// city matches case-insensitively and exactly: like wildcards are stripped from input.
// Newest first, keyset (created_at, id).

type Input = { category?: string; city?: string; cursor: Cursor | null; limit: number };

const literal = (s: string) => s.replace(/[%_*\\,()"]/g, "").trim();

export async function listDirectory(input: Input): Promise<ApiResult<Page<Business>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db } = who.data;
  let query = db.from("businesses").select(BUSINESS_COLUMNS).eq("status", "visible");
  if (input.category) query = query.eq("category_id", input.category);
  const city = input.city ? literal(input.city) : "";
  if (city) query = query.ilike("city", city);
  if (input.cursor) query = query.or(afterCursor(input.cursor, "desc"));
  const { data, error } = await query
    .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(input.limit + 1);
  if (error) throw new Error("directory: select failed");
  const page = toPage(data ?? [], input.limit, (r) => ({ ts: r.created_at, id: r.id }));
  return ok({ items: page.items.map((r) => toBusiness(db, r)), nextCursor: page.nextCursor });
}
