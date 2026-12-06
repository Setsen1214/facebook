import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTeenPostSchema } from "@/server/validators/teen-content.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
let flag = true;
vi.mock("@/server/services/flags.service", () => ({ isFeatureOn: async () => flag }));
const posts = await import("@/server/services/teen-posts.service");
const groups = await import("@/server/services/teen-groups.service");

const UID = "11111111-1111-4111-8111-111111111111";
const P = "66666666-6666-4666-8666-666666666666";
const img = `${UID}/${P}.webp`;
const row = { id: P, author_id: UID, group_id: null, kind: "hobby", body: "Зураг", status: "pending", has_images: true, created_at: "2026-12-07T00:00:00+00:00" };
const allow = { data: { allowed: true, remaining: 9, retry_after_sec: 0 } };

// T-M5-19 (AC-M5-12, AC-M5-21): image posts pending, groups pending, teen-only endpoints.
describe("teen posts and groups", () => {
  beforeEach(() => {
    f.reset();
    flag = true;
    f.on("rpc:my_space", { data: "teen" }).on("rpc:check_rate_limit", allow).on("teen_posts", { data: row })
      .on("teen_profiles", { data: [{ user_id: UID, display_name: "Туяа" }] }).on("teen_post_images", { data: [] });
  });

  it("validates at most 4 WebP images in the caller-style path", () => {
    expect(createTeenPostSchema.safeParse({ body: "a", kind: "hobby", imagePaths: Array(5).fill(img) }).success).toBe(false);
    expect(createTeenPostSchema.safeParse({ body: "a", kind: "hobby", imagePaths: [`${UID}/${P}.jpg`] }).success).toBe(false);
    expect(createTeenPostSchema.parse({ body: " a ", kind: "hobby" })).toEqual({ body: "a", kind: "hobby", imagePaths: [] });
  });

  it("an image post is inserted with has_images and its images; the DB sets pending", async () => {
    f.on("storage:createSignedUrls", { data: [{ path: img, signedUrl: "https://s/1" }] });
    const r = await posts.createTeenPost({ body: "Зураг", kind: "hobby", imagePaths: [img] });
    expect(r).toMatchObject({ ok: true, data: { id: P, status: "pending", mine: true } });
    expect(f.argsOf("teen_posts", "insert")[0]).toEqual([{ author_id: UID, group_id: null, kind: "hobby", body: "Зураг", has_images: true }]);
    expect(f.argsOf("teen_post_images", "insert")[0]).toEqual([[{ post_id: P, path: img, position: 0 }]]);
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([{ scope: "teen_post", subject: "self", window_sec: 3600, max: 10 }]);
  });

  it("refuses foreign image paths and maps RLS refusals before approval", async () => {
    expect(code(await posts.createTeenPost({ body: "x", kind: "hobby", imagePaths: [`${P}/${P}.webp`] }))).toBe("FORBIDDEN");
    f.on("teen_posts", { error: { code: "42501", message: "new row violates row-level security policy" } });
    expect(code(await posts.createTeenPost({ body: "x", kind: "hobby", imagePaths: [] }))).toBe("FORBIDDEN");
  });

  it("feed and groups are NOT_FOUND for Main users and when the flag is off", async () => {
    f.on("rpc:my_space", { data: "main" });
    expect(code(await posts.listTeenFeed({ cursor: null, limit: 15 }))).toBe("NOT_FOUND");
    expect(code(await groups.listTeenGroups())).toBe("NOT_FOUND");
    f.on("rpc:my_space", { data: "teen" });
    flag = false;
    expect(code(await posts.listTeenFeed({ cursor: null, limit: 15 }))).toBe("NOT_FOUND");
  });

  it("pages the feed by keyset", async () => {
    const rows = Array.from({ length: 16 }, (_, i) => ({ ...row, id: `${P.slice(0, -2)}${String(i).padStart(2, "0")}`, has_images: false, status: "visible" }));
    f.on("teen_posts", { data: rows });
    const r = await posts.listTeenFeed({ cursor: null, limit: 15 });
    expect(r.ok && r.data.items.length).toBe(15);
    expect(r.ok && r.data.nextCursor).toBeTruthy();
  });

  it("a new group is inserted by the creator (the DB keeps it pending)", async () => {
    f.on("teen_groups", { data: { id: P, name: "Шатар", kind: "hobby", description: null, status: "pending" } });
    expect(await groups.createTeenGroup({ name: "Шатар", kind: "hobby", description: undefined })).toMatchObject({ ok: true, data: { status: "pending", member: true } });
    expect(f.argsOf("teen_groups", "insert")[0]).toEqual([{ name: "Шатар", kind: "hobby", description: null, created_by: UID }]);
    for (const file of ["src/server/services/teen-posts.service.ts", "src/server/services/teen-groups.service.ts", "src/server/db/queries/teen-content.ts"]) {
      expect(readFileSync(file, "utf8")).not.toMatch(/service-client|getServiceClient/);
    }
  });
});
