import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor } from "@/lib/cursor";
import { directoryQuerySchema } from "@/server/validators/business.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const { listDirectory } = await import("@/server/services/directory.service");

const CAT = "44444444-4444-4444-8444-444444444444";
const id = (n: number) => `99999999-9999-4999-8999-${String(n).padStart(12, "0")}`;
const ts = (n: number) => `2026-12-04T01:${String(59 - n).padStart(2, "0")}:00+00:00`;
const biz = (n: number) => ({
  id: id(n), owner_id: id(100), name: `Б${n}`, category_id: CAT, city: "УБ", bio: null, avatar_path: null, contact_kind: "email",
  contact_value: "a@b.mn", status: "visible", moderation_reason: null, created_at: ts(n), categories: { name_mn: "Хоол, кафе" },
});

// AC-M2-18: category AND city, visible only, cursor pagination.
describe("directory.service", () => {
  beforeEach(() => f.reset());

  it("filters visible businesses by category and city together", async () => {
    f.on("businesses", { data: Array.from({ length: 11 }, (_, i) => biz(i)) });
    const res = await listDirectory({ category: CAT, city: "уб", cursor: null, limit: 10 });
    if (!res.ok) throw new Error("expected ok");
    expect(res.data.items).toHaveLength(10);
    expect(res.data.items[0]).toMatchObject({ categoryName: "Хоол, кафе", contactValue: "a@b.mn" });
    expect(decodeCursor(res.data.nextCursor)).toEqual({ ts: ts(9), id: id(9) });
    expect(f.argsOf("businesses", "eq")).toEqual([["status", "visible"], ["category_id", CAT]]);
    expect(f.argsOf("businesses", "ilike")).toEqual([["city", "уб"]]);
  });

  it("without filters lists all visible ones; wildcards in the city are stripped", async () => {
    f.on("businesses", { data: [biz(1)] });
    expect(await listDirectory({ cursor: { ts: ts(0), id: id(0) }, limit: 10 })).toMatchObject({ ok: true, data: { nextCursor: null } });
    expect(f.argsOf("businesses", "eq")).toEqual([["status", "visible"]]);
    expect(f.argsOf("businesses", "or")[0]).toEqual([`created_at.lt."${ts(0)}",and(created_at.eq."${ts(0)}",id.lt.${id(0)})`]);
    await listDirectory({ city: "%_*", cursor: null, limit: 10 });
    expect(f.argsOf("businesses", "ilike")).toHaveLength(0);
  });

  it("validates the query and needs a session", async () => {
    expect(directoryQuerySchema.safeParse({ category: "x" }).success).toBe(false);
    f.signOut();
    expect(code(await listDirectory({ cursor: null, limit: 10 }))).toBe("UNAUTHENTICATED");
  });
});
