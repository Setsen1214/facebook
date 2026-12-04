import { beforeEach, describe, expect, it, vi } from "vitest";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/posts.service");

const UID = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const P1 = "55555555-5555-4555-8555-555555555555";
const P0 = "66666666-6666-4666-8666-666666666666";
const IMG = `posts/${UID}/77777777-7777-4777-8777-777777777777.webp`;
const row = (over: Record<string, unknown> = {}) => ({
  id: P1, author_id: UID, business_id: null, kind: "post", body: "Сайн уу #мон", repost_of: null, status: "visible",
  moderation_reason: null, like_count: 2, comment_count: 1, edited_at: null, created_at: "2026-12-04T01:00:00.123456+00:00", ...over,
});
const input = (over: Record<string, unknown> = {}) => ({ body: "Сайн уу", imagePaths: [], kind: "post" as const, ...over });
const allow = { data: { allowed: true, remaining: 19, retry_after_sec: 0 } };

// AC-M2-04, AC-M2-05, AC-M2-08, AC-M1-29.
describe("posts.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true }).on("rpc:check_rate_limit", allow).on("rpc:can_repost", { data: true });
    f.on("posts", { data: row() }).on("profiles", { data: [{ id: UID, handle: "bat", display_name: "Бат", avatar_path: null }] });
    f.on("verified_public", { data: [{ user_id: UID }] }).on("post_images", { data: [] }).on("likes", { data: [] });
  });

  it("unverified users get NOT_VERIFIED before any write or limit", async () => {
    f.on("rpc:is_verified", { data: false });
    expect(code(await svc.createPost(input()))).toBe("NOT_VERIFIED");
    expect(code(await svc.editPost({ id: P1, body: "x" }))).toBe("NOT_VERIFIED");
    expect(f.callsTo("posts")).toHaveLength(0);
    expect(f.callsTo("rpc:check_rate_limit")).toHaveLength(0);
  });

  it("creates a post with images in order and returns the hydrated post", async () => {
    f.on("post_images", {}, { data: [{ post_id: P1, path: IMG, position: 0 }] });
    const res = await svc.createPost(input({ imagePaths: [IMG], kind: "supplier" }));
    expect(res).toMatchObject({ ok: true, data: { id: P1, author: { handle: "bat", verified: true }, likeCount: 2, viewerLiked: false } });
    expect(res.ok && res.data.images).toEqual([{ url: `https://cdn.test/media-public/${IMG}`, position: 0 }]);
    expect(f.argsOf("posts", "insert")[0]).toEqual([{ body: "Сайн уу", kind: "supplier", business_id: null, repost_of: null }]);
    expect(f.argsOf("post_images", "insert")[0]).toEqual([[{ post_id: P1, path: IMG, position: 0 }]]);
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([{ scope: "post", subject: "self", window_sec: 3600, max: 20 }]);
  });

  it("rejects images outside the caller's folder", async () => {
    const other = `posts/${OTHER}/77777777-7777-4777-8777-777777777777.webp`;
    expect(code(await svc.createPost(input({ imagePaths: [other] })))).toBe("VALIDATION");
  });

  it("a repost of a hidden, removed or unseen post is rejected", async () => {
    f.on("rpc:can_repost", { data: false });
    expect(code(await svc.createPost(input({ repostOf: P0 })))).toBe("VALIDATION");
    f.on("rpc:can_repost", { data: true }).on("posts", { error: { code: "23514" } });
    expect(code(await svc.createPost(input({ repostOf: P0 })))).toBe("VALIDATION");
  });

  it("shows the original of a repost, or unavailable when it is gone", async () => {
    f.on("posts", { data: row({ repost_of: P0 }) }, { data: [row({ id: P0, author_id: OTHER })] });
    const res = await svc.createPost(input({ repostOf: P0 }));
    expect(res.ok && typeof res.data.repostOf === "object" && res.data.repostOf?.id).toBe(P0);
    f.on("posts", { data: row({ repost_of: P0 }) }, { data: [row({ id: P0, status: "removed" })] });
    const gone = await svc.createPost(input({ repostOf: P0 }));
    expect(gone.ok && gone.data.repostOf).toBe("unavailable");
  });

  it("is rate limited at 20 per hour", async () => {
    f.on("rpc:check_rate_limit", { data: { allowed: false, remaining: 0, retry_after_sec: 120 } });
    expect(await svc.createPost(input())).toMatchObject({ ok: false, error: { code: "RATE_LIMITED", retryAfterSec: 120 } });
    expect(f.argsOf("posts", "insert")).toHaveLength(0);
  });

  it("a business post needs an own business", async () => {
    f.on("rpc:owns_business", { data: false });
    expect(code(await svc.createPost(input({ businessId: P0 })))).toBe("FORBIDDEN");
  });

  it("edit after 15 minutes is refused by the DB guard; missing post is NOT_FOUND", async () => {
    f.on("posts", { error: { code: "42501" } });
    const res = await svc.editPost({ id: P1, body: "засвар" });
    expect(res).toMatchObject({ ok: false, error: { code: "FORBIDDEN", fields: { body: expect.any(String) } } });
    f.on("posts", { data: null });
    expect(code(await svc.editPost({ id: P1, body: "засвар" }))).toBe("NOT_FOUND");
  });

  it("delete is a soft delete of an own post", async () => {
    f.on("posts", { data: row({ status: "removed" }) });
    expect(await svc.deletePost(P1)).toMatchObject({ ok: true, data: { status: "removed" } });
    expect(f.argsOf("posts", "update")[0]).toEqual([{ status: "removed" }]);
    expect(f.argsOf("posts", "eq")).toEqual([["id", P1], ["author_id", UID]]);
  });
});
