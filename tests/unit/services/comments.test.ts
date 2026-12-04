import { beforeEach, describe, expect, it, vi } from "vitest";
import { encodeCursor } from "@/lib/cursor";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/comments.service");

const UID = "11111111-1111-4111-8111-111111111111";
const POST = "55555555-5555-4555-8555-555555555555";
const C1 = "88888888-8888-4888-8888-888888888881";
const id = (n: number) => `99999999-9999-4999-8999-${String(n).padStart(12, "0")}`;
const row = (n: number, over: Record<string, unknown> = {}) => ({
  id: id(n), post_id: POST, parent_id: null, author_id: UID, body: `c${n}`, status: "visible", like_count: 0,
  created_at: `2026-12-04T01:00:${String(n).padStart(2, "0")}+00:00`, ...over,
});
const allow = { data: { allowed: true, remaining: 59, retry_after_sec: 0 } };

// AC-M2-06 (one reply level), AC-M1-29 (verified), GET /api/comments threads.
describe("comments.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true }).on("rpc:check_rate_limit", allow);
    f.on("profiles", { data: [] }).on("verified_public", { data: [] }).on("likes", { data: [] });
  });

  it("creates a top-level comment and a reply to a top-level comment", async () => {
    f.on("comments", { data: row(1) });
    expect(await svc.createComment({ postId: POST, body: "сайн" })).toMatchObject({ ok: true, data: { id: id(1), postId: POST } });
    f.on("comments", { data: row(1) }, { data: row(2, { parent_id: id(1) }) });
    expect(await svc.createComment({ postId: POST, parentId: id(1), body: "хариу" })).toMatchObject({ ok: true, data: { parentId: id(1) } });
    expect(f.argsOf("rpc:check_rate_limit", "args").at(-1)).toEqual([{ scope: "comment", subject: "self", window_sec: 3600, max: 60 }]);
  });

  it("a reply to a reply, or to a comment of another post, is VALIDATION", async () => {
    f.on("comments", { data: row(2, { parent_id: C1 }) });
    expect(code(await svc.createComment({ postId: POST, parentId: id(2), body: "x" }))).toBe("VALIDATION");
    f.on("comments", { data: row(1, { post_id: C1 }) });
    expect(code(await svc.createComment({ postId: POST, parentId: id(1), body: "x" }))).toBe("VALIDATION");
    f.on("comments", { data: row(1) }, { error: { code: "23514" } });
    expect(code(await svc.createComment({ postId: POST, parentId: id(1), body: "x" }))).toBe("VALIDATION");
  });

  it("unverified users get NOT_VERIFIED; RLS refusal is FORBIDDEN", async () => {
    f.on("rpc:is_verified", { data: false });
    expect(code(await svc.createComment({ postId: POST, body: "x" }))).toBe("NOT_VERIFIED");
    f.on("rpc:is_verified", { data: true }).on("comments", { error: { code: "42501" } });
    expect(code(await svc.createComment({ postId: POST, body: "x" }))).toBe("FORBIDDEN");
  });

  it("lists threads oldest first with the first 3 replies and a next cursor", async () => {
    const top = Array.from({ length: 11 }, (_, i) => row(i + 1));
    const replies = [1, 2, 3, 4].map((n) => row(20 + n, { parent_id: id(1) }));
    f.on("comments", { data: top }, { data: replies }, { data: [] });
    const res = await svc.listComments({ postId: POST, cursor: null, limit: 10 });
    if (!res.ok) throw new Error("expected ok");
    expect(res.data.items).toHaveLength(10);
    expect(res.data.items[0]).toMatchObject({ id: id(1), hasMoreReplies: true });
    expect(res.data.items[0]?.replies.map((r) => r.id)).toEqual([id(21), id(22), id(23)]);
    expect(res.data.nextCursor).toBe(encodeCursor({ ts: top[9]?.created_at ?? "", id: id(10) }));
    expect(f.argsOf("comments", "is")[0]).toEqual(["parent_id", null]);
    expect(f.argsOf("comments", "limit")[0]).toEqual([11]);
  });

  it("pages replies of one comment after a cursor", async () => {
    f.on("comments", { data: [row(5, { parent_id: id(1) })] });
    const cursor = { ts: "2026-12-04T01:00:04+00:00", id: id(4) };
    const res = await svc.listComments({ postId: POST, parentId: id(1), cursor, limit: 10 });
    expect(res).toMatchObject({ ok: true, data: { nextCursor: null, items: [{ id: id(5), replies: [] }] } });
    expect(f.argsOf("comments", "or")[0]).toEqual([`created_at.gt."${cursor.ts}",and(created_at.eq."${cursor.ts}",id.gt.${id(4)})`]);
  });

  it("delete reports NOT_FOUND when RLS removed nothing", async () => {
    f.on("comments", { data: [] });
    expect(code(await svc.deleteComment(id(1)))).toBe("NOT_FOUND");
    f.on("comments", { data: [{ id: id(1) }] });
    expect(code(await svc.deleteComment(id(1)))).toBe("ok");
  });
});
