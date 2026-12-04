import "server-only";
import { toPage, type Cursor } from "@/lib/cursor";
import { selectVerified, toAuthor } from "@/server/db/queries/authors";
import { toBusiness, withCategoryNames } from "@/server/db/queries/businesses";
import * as q from "@/server/db/queries/feed";
import { fail, ok } from "@/server/http";
import { toPosts } from "@/server/services/post-view.service";
import { viewer, type Viewer } from "@/server/services/viewer.service";
import type { SearchQuery } from "@/server/validators/search.schema";
import type { ApiResult } from "@/types/api";
import type { Page } from "@/types/post";
import type { SearchItem } from "@/types/search";

// GET /api/search (spec features M2, AC-M2-05, AC-M2-13). Trigram + substring matching in
// the DB, security invoker (blocked, banned, removed and teen items never match). Newest
// first, keyset (created_at, id). '#tag' queries match hashtags exactly (posts tab).

type Input = SearchQuery & { cursor: Cursor | null; limit: number };
type Rows<T> = { rows: T[]; code: string | null };
const keyOf = (r: { created_at: string; id: string }): Cursor => ({ ts: r.created_at, id: r.id });

async function paged<T extends { created_at: string; id: string }>(
  read: Rows<T>,
  limit: number,
  map: (rows: T[]) => Promise<SearchItem[]>,
): Promise<ApiResult<Page<SearchItem>>> {
  if (read.code === "22023") return fail("VALIDATION");
  if (read.code) throw new Error("search: query failed");
  const page = toPage(read.rows, limit, keyOf);
  return ok({ items: await map(page.items), nextCursor: page.nextCursor });
}

async function people({ db }: Viewer, rows: q.PersonRow[]): Promise<SearchItem[]> {
  const verified = await selectVerified(db, rows.map((r) => r.id));
  return rows.map((r) => ({ type: "person", person: { ...toAuthor(db, r, verified.has(r.id)), city: r.city } }));
}

export async function search(input: Input): Promise<ApiResult<Page<SearchItem>>> {
  const who = await viewer();
  if (!who.ok) return who;
  const v = who.data;
  const take = input.limit + 1;
  if (input.type === "people") {
    return paged(await q.searchPeople(v.db, input.q, input.cursor, take), input.limit, (rows) => people(v, rows));
  }
  if (input.type === "businesses") {
    return paged(await q.searchBusinesses(v.db, input.q, input.cursor, take), input.limit, async (rows) =>
      (await withCategoryNames(v.db, rows)).map((r) => ({ type: "business", business: toBusiness(v.db, r) })),
    );
  }
  return paged(await q.searchPosts(v.db, input.q, input.kind, input.cursor, take), input.limit, async (rows) =>
    (await toPosts(v.db, v.uid, rows)).map((post) => ({ type: "post", post })),
  );
}
