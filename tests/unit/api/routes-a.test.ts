import { beforeEach, describe, expect, it, vi } from "vitest";
import { encodeCursor } from "@/lib/cursor";

vi.mock("server-only", () => ({}));
const feed = vi.fn();
const comments = vi.fn();
const search = vi.fn();
vi.mock("@/server/services/feed.service", () => ({ getFeedPage: (...a: unknown[]) => feed(...a) }));
vi.mock("@/server/services/comments.service", () => ({ listComments: (...a: unknown[]) => comments(...a) }));
vi.mock("@/server/services/search.service", () => ({ search: (...a: unknown[]) => search(...a) }));
const feedRoute = await import("@/app/api/feed/route");
const commentsRoute = await import("@/app/api/comments/route");
const searchRoute = await import("@/app/api/search/route");

const POST = "55555555-5555-4555-8555-555555555555";
const ID = "99999999-9999-4999-8999-000000000001";
const empty = { ok: true, data: { items: [], nextCursor: null } };
const get = (path: string) => new Request(`http://localhost:3100/api/${path}`);
const cursor = encodeCursor({ tier: 0, ts: "2026-12-04T01:00:00.123456+00:00", id: ID });

// AC-M2-11 (limit default 15, clamp 10-20, cursor), AC-M2-13 (search query rules).
describe("list routes A", () => {
  beforeEach(() => {
    for (const fn of [feed, comments, search]) fn.mockReset().mockResolvedValue(empty);
  });

  it("feed: default limit 15, clamped limits, decoded cursor, never cached", async () => {
    const res = await feedRoute.GET(get("feed"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await res.json()).toEqual(empty);
    expect(feed).toHaveBeenLastCalledWith({ cursor: null, limit: 15 });
    await feedRoute.GET(get("feed?limit=500"));
    expect(feed).toHaveBeenLastCalledWith({ cursor: null, limit: 20 });
    await feedRoute.GET(get(`feed?limit=1&cursor=${cursor}`));
    expect(feed).toHaveBeenLastCalledWith({ cursor: { tier: 0, ts: "2026-12-04T01:00:00.123456+00:00", id: ID }, limit: 10 });
  });

  it("a tampered cursor is 400 VALIDATION and the service is not called", async () => {
    const res = await feedRoute.GET(get("feed?cursor=bm90LWpzb24"));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(feed).not.toHaveBeenCalled();
  });

  it("service errors keep their status; a throw is 500 without details", async () => {
    feed.mockResolvedValue({ ok: false, error: { code: "UNAUTHENTICATED", message: "x" } });
    expect((await feedRoute.GET(get("feed"))).status).toBe(401);
    feed.mockRejectedValue(new Error("db password=secret"));
    const res = await feedRoute.GET(get("feed"));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("secret");
  });

  it("comments: postId required; parentId passed through", async () => {
    expect((await commentsRoute.GET(get("comments"))).status).toBe(400);
    await commentsRoute.GET(get(`comments?postId=${POST}&parentId=${ID}&limit=12`));
    expect(comments).toHaveBeenLastCalledWith({ postId: POST, parentId: ID, cursor: null, limit: 12 });
  });

  it("search: q 2-80 characters, type and kind validated", async () => {
    expect((await searchRoute.GET(get("search?q=a"))).status).toBe(400);
    expect((await searchRoute.GET(get("search?q=ab&type=teens"))).status).toBe(400);
    expect(search).not.toHaveBeenCalled();
    await searchRoute.GET(get(`search?q=${encodeURIComponent("#мах")}&type=posts&kind=supplier`));
    expect(search).toHaveBeenLastCalledWith({ q: "#мах", type: "posts", kind: "supplier", cursor: null, limit: 15 });
  });
});
