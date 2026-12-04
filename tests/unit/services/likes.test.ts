import { beforeEach, describe, expect, it, vi } from "vitest";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const { toggleLike } = await import("@/server/services/likes.service");

const UID = "11111111-1111-4111-8111-111111111111";
const POST = "55555555-5555-4555-8555-555555555555";
const target = { targetType: "post" as const, targetId: POST };

// AC-M2-07: idempotent rows (primary key + ignore duplicates), count from the counter.
describe("likes.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true }).on("posts", { data: { like_count: 1 } });
  });

  it("likes when no row existed, without creating duplicates", async () => {
    f.on("likes", { data: [] }, {});
    expect(await toggleLike(target)).toEqual({ ok: true, data: { liked: true, count: 1 } });
    const [row, options] = f.argsOf("likes", "upsert")[0] as [unknown, { ignoreDuplicates: boolean }];
    expect(row).toEqual({ user_id: UID, target_type: "post", target_id: POST });
    expect(options.ignoreDuplicates).toBe(true);
  });

  it("unlikes when the own row existed", async () => {
    f.on("likes", { data: [{ target_id: POST }] }).on("posts", { data: { like_count: 0 } });
    expect(await toggleLike(target)).toEqual({ ok: true, data: { liked: false, count: 0 } });
    expect(f.argsOf("likes", "upsert")).toHaveLength(0);
  });

  it("reads the comment counter for comment likes", async () => {
    f.on("likes", { data: [] }, {}).on("comments", { data: { like_count: 4 } });
    expect(await toggleLike({ targetType: "comment", targetId: POST })).toEqual({ ok: true, data: { liked: true, count: 4 } });
  });

  it("hidden targets are NOT_FOUND; unverified is NOT_VERIFIED", async () => {
    f.on("likes", { data: [] }, { error: { code: "42501" } });
    expect(code(await toggleLike(target))).toBe("NOT_FOUND");
    f.on("rpc:is_verified", { data: false });
    expect(code(await toggleLike(target))).toBe("NOT_VERIFIED");
  });
});
