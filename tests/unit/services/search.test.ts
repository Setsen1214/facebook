import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor } from "@/lib/cursor";
import { searchQuerySchema } from "@/server/validators/search.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const { search } = await import("@/server/services/search.service");

const USER = "22222222-2222-4222-8222-222222222222";
const CAT = "44444444-4444-4444-8444-444444444444";
const id = (n: number) => `99999999-9999-4999-8999-${String(n).padStart(12, "0")}`;
const ts = (n: number) => `2026-12-04T01:${String(59 - n).padStart(2, "0")}:00+00:00`;
const person = (n: number) => ({ id: id(n), handle: `u${n}`, display_name: `Бат ${n}`, avatar_path: null, city: "УБ", created_at: ts(n) });
const input = (over: Record<string, unknown>) => ({ ...searchQuerySchema.parse({ q: "бат", ...over }), cursor: null, limit: 10 });

// AC-M2-13 (2-80 chars, cursor, DB filters), AC-M2-05 (kind filter), hashtag queries.
describe("search.service", () => {
  beforeEach(() => f.reset());

  it("people: badge from verified_public, next cursor from the last row", async () => {
    f.on("rpc:search_people", { data: Array.from({ length: 11 }, (_, i) => person(i)) }).on("verified_public", { data: [{ user_id: id(0) }] });
    const res = await search(input({ type: "people" }));
    if (!res.ok) throw new Error("expected ok");
    expect(res.data.items).toHaveLength(10);
    expect(res.data.items[0]).toMatchObject({ type: "person", person: { handle: "u0", verified: true, city: "УБ" } });
    expect(decodeCursor(res.data.nextCursor)).toEqual({ ts: ts(9), id: id(9) });
    expect(f.argsOf("rpc:search_people", "args")[0]).toEqual([{ p_q: "бат", p_limit: 11, p_ts: undefined, p_id: undefined }]);
  });

  it("posts: passes the kind filter and hashtag query through", async () => {
    const post = { id: id(1), author_id: USER, business_id: null, kind: "supplier", body: "#мах", repost_of: null, status: "visible",
      moderation_reason: null, like_count: 0, comment_count: 0, edited_at: null, created_at: ts(1) };
    f.on("rpc:search_posts", { data: [post] }).on("profiles", { data: [] }).on("verified_public", { data: [] });
    f.on("post_images", { data: [] }).on("likes", { data: [] });
    const res = await search(input({ q: "#мах", type: "posts", kind: "supplier" }));
    expect(res).toMatchObject({ ok: true, data: { nextCursor: null, items: [{ type: "post", post: { id: id(1), kind: "supplier" } }] } });
    expect(f.argsOf("rpc:search_posts", "args")[0]).toEqual([{ p_q: "#мах", p_kind: "supplier", p_limit: 11, p_ts: undefined, p_id: undefined }]);
  });

  it("businesses: category names are attached", async () => {
    const biz = { id: id(1), owner_id: USER, name: "Талх", category_id: CAT, city: null, bio: null, avatar_path: null,
      contact_kind: "message", contact_value: null, status: "visible", moderation_reason: null, created_at: ts(1) };
    f.on("rpc:search_businesses", { data: [biz] }).on("categories", { data: [{ id: CAT, name_mn: "Хоол, кафе" }] });
    expect(await search(input({ type: "businesses" }))).toMatchObject({ ok: true, data: { items: [{ business: { categoryName: "Хоол, кафе" } }] } });
  });

  it("queries outside 2-80 characters are rejected", async () => {
    expect(searchQuerySchema.safeParse({ q: "a" }).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: " a " }).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: "x".repeat(81) }).success).toBe(false);
    f.on("rpc:search_people", { error: { code: "22023" } });
    expect(code(await search(input({ type: "people" })))).toBe("VALIDATION");
  });
});
