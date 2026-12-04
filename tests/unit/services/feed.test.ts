import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor } from "@/lib/cursor";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const { getFeedPage } = await import("@/server/services/feed.service");

const AUTHOR = "22222222-2222-4222-8222-222222222222";
const id = (n: number) => `99999999-9999-4999-8999-${String(n).padStart(12, "0")}`;
const row = (n: number, tier: number) => ({
  id: id(n), author_id: AUTHOR, business_id: null, kind: "post", body: `p${n}`, repost_of: null, like_count: 1000 - n,
  comment_count: 0, edited_at: null, created_at: `2026-12-04T01:${String(59 - n).padStart(2, "0")}:00+00:00`, tier,
});

// AC-M2-10 (order from feed_page, tier in cursor), AC-M2-11 (limit + 1, nextCursor null at end).
describe("feed.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("profiles", { data: [{ id: AUTHOR, handle: "a", display_name: "A", avatar_path: null }] });
    f.on("verified_public", { data: [] }).on("post_images", { data: [] }).on("likes", { data: [] });
  });

  it("asks for limit + 1 rows and keeps the DB order", async () => {
    const rows = [...Array.from({ length: 10 }, (_, i) => row(i, 0)), ...Array.from({ length: 6 }, (_, i) => row(20 + i, 1))];
    f.on("rpc:feed_page", { data: rows });
    const res = await getFeedPage({ cursor: null, limit: 15 });
    if (!res.ok) throw new Error("expected ok");
    expect(f.argsOf("rpc:feed_page", "args")[0]).toEqual([{ p_limit: 16, p_tier: undefined, p_ts: undefined, p_id: undefined }]);
    expect(res.data.items.map((p) => p.id)).toEqual(rows.slice(0, 15).map((r) => r.id));
    expect(decodeCursor(res.data.nextCursor)).toEqual({ tier: 1, ts: rows[14]?.created_at, id: rows[14]?.id });
  });

  it("passes the cursor tier, time and id; the last page has nextCursor null", async () => {
    f.on("rpc:feed_page", { data: [row(1, 1)] });
    const cursor = { tier: 1, ts: "2026-12-04T01:00:00+00:00", id: id(9) };
    const res = await getFeedPage({ cursor, limit: 15 });
    expect(res).toMatchObject({ ok: true, data: { nextCursor: null, items: [{ id: id(1), author: { handle: "a" } }] } });
    expect(f.argsOf("rpc:feed_page", "args")[0]).toEqual([{ p_limit: 16, p_tier: 1, p_ts: cursor.ts, p_id: cursor.id }]);
  });

  it("a cursor without a tier is VALIDATION; no session is UNAUTHENTICATED", async () => {
    expect(code(await getFeedPage({ cursor: { ts: "2026-12-04T01:00:00+00:00", id: id(1) }, limit: 15 }))).toBe("VALIDATION");
    f.signOut();
    expect(code(await getFeedPage({ cursor: null, limit: 15 }))).toBe("UNAUTHENTICATED");
  });

  it("an empty feed is an empty last page", async () => {
    f.on("rpc:feed_page", { data: [] });
    expect(await getFeedPage({ cursor: null, limit: 15 })).toEqual({ ok: true, data: { items: [], nextCursor: null } });
  });
});
