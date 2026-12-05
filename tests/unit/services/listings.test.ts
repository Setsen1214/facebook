import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor, encodeCursor } from "@/lib/cursor";
import { createListingSchema, listingsQuerySchema } from "@/server/validators/market.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/listings.service");
const read = await import("@/server/services/listings-query.service");

const UID = "11111111-1111-4111-8111-111111111111";
const LID = "33333333-3333-4333-8333-333333333333";
const CAT = "44444444-4444-4444-8444-444444444444";
const img = (n: number, uid = UID) => `listings/${uid}/5555555${n}-5555-4555-8555-555555555555.webp`;
const row = {
  id: LID, seller_id: UID, title: "Ноутбук", price_mnt: 1250000, category_id: CAT, city: "УБ", condition: "used", description: null,
  status: "active", created_at: "2026-12-05T00:00:00Z", categories: { name_mn: "Бусад" },
  listing_images: [{ path: img(2), position: 1 }, { path: img(1), position: 0 }],
};
const input = (over: Record<string, unknown> = {}) =>
  createListingSchema.parse({ title: "Ноутбук", priceMnt: 1250000, categoryId: CAT, city: "УБ", condition: "used", imagePaths: [img(1), img(2)], ...over });

// AC-M3-01 (verified only), AC-M3-02 (images, category), AC-M3-03 (filters, AND, cursor).
describe("listings.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true }).on("rpc:check_rate_limit", { data: { allowed: true, remaining: 5, retry_after_sec: 0 } })
      .on("listings", { data: { id: LID } }, { data: row });
  });

  it("a verified user creates a listing with ordered images", async () => {
    const r = await svc.createListing(input());
    expect(r).toMatchObject({ ok: true, data: { id: LID, priceMnt: 1250000, imagePaths: [img(1), img(2)], categoryName: "Бусад" } });
    expect(f.argsOf("listing_images", "insert")[0]).toEqual([[
      { listing_id: LID, path: img(1), position: 0 }, { listing_id: LID, path: img(2), position: 1 },
    ]]);
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([expect.objectContaining({ scope: "listing" })]);
  });

  it("unverified is NOT_VERIFIED; rate limited is RATE_LIMITED; another folder is VALIDATION", async () => {
    f.on("rpc:is_verified", { data: false });
    expect(code(await svc.createListing(input()))).toBe("NOT_VERIFIED");
    f.on("rpc:is_verified", { data: true }).on("rpc:check_rate_limit", { data: { allowed: false, remaining: 0, retry_after_sec: 60 } });
    expect(code(await svc.createListing(input()))).toBe("RATE_LIMITED");
    f.on("rpc:check_rate_limit", { data: { allowed: true, remaining: 1, retry_after_sec: 0 } });
    const other = "99999999-9999-4999-8999-999999999999";
    expect(code(await svc.createListing(input({ imagePaths: [img(1, other)] })))).toBe("VALIDATION");
    expect(f.callsTo("listings").filter((c) => c.ops.some(([o]) => o === "insert"))).toHaveLength(0);
  });

  it("an inactive category is VALIDATION; a 7th image (trigger) is VALIDATION", async () => {
    f.on("listings", { error: { code: "23514" } });
    expect(await svc.createListing(input())).toMatchObject({ ok: false, error: { code: "VALIDATION", fields: { categoryId: expect.any(String) } } });
    f.on("listings", { data: { id: LID } }).on("listing_images", {}, { error: { code: "P0001" } });
    expect(code(await svc.createListing(input()))).toBe("VALIDATION");
  });

  it("update and markSold touch only the caller's listing", async () => {
    expect(code(await svc.markSold(LID, true))).toBe("ok");
    expect(f.argsOf("listings", "update")[0]).toEqual([{ status: "sold" }]);
    expect(f.argsOf("listings", "eq").slice(0, 2)).toEqual([["id", LID], ["seller_id", UID]]);
    f.on("listings", { data: null });
    expect(code(await svc.updateListing({ ...input(), id: LID }))).toBe("NOT_FOUND");
  });
});

describe("listings-query.service", () => {
  beforeEach(() => f.reset());

  it("combines every filter with AND on active rows", async () => {
    f.on("listings", { data: [row] });
    const q = listingsQuerySchema.parse({ q: "ноут%", category: CAT, city: "УБ", minPrice: "100", maxPrice: "2000000", condition: "used" });
    await read.listListings({ ...q, limit: 15 });
    expect(f.argsOf("listings", "eq")).toEqual([["status", "active"], ["category_id", CAT], ["condition", "used"]]);
    expect(f.argsOf("listings", "ilike")).toEqual([["title", "%ноут%"], ["city", "УБ"]]);
    expect(f.argsOf("listings", "gte")).toEqual([["price_mnt", 100]]);
    expect(f.argsOf("listings", "lte")).toEqual([["price_mnt", 2000000]]);
  });

  it("price sorts page by (price, id) with a numeric cursor", async () => {
    f.on("listings", { data: Array.from({ length: 11 }, (_, i) => ({ ...row, id: `3333333${i % 10}-3333-4333-8333-33333333333${i % 10}`, price_mnt: 100 * i })) });
    const page = await read.listListings({ ...listingsQuerySchema.parse({ sort: "price_asc" }), limit: 10 });
    expect(page.ok && decodeCursor(page.data.nextCursor)?.n).toBe(900);
    expect(f.argsOf("listings", "order")).toEqual([["price_mnt", { ascending: true }], ["id", { ascending: true }]]);
    const cursor = encodeCursor({ n: 900, ts: row.created_at, id: LID });
    await read.listListings({ ...listingsQuerySchema.parse({ sort: "price_asc", cursor }), limit: 10 });
    expect(f.argsOf("listings", "or").at(-1)).toEqual([`price_mnt.gt.900,and(price_mnt.eq.900,id.gt.${LID})`]);
  });

  it("a hidden listing is NOT_FOUND; the detail marks the caller's own", async () => {
    f.on("listings", { data: null });
    expect(code(await read.getListing(LID))).toBe("NOT_FOUND");
    f.on("listings", { data: row }).on("profiles", { data: [{ id: UID, handle: "bat", display_name: "Бат", avatar_path: null }] }).on("rpc:is_verified", { data: true });
    expect(await read.getListing(LID)).toMatchObject({ ok: true, data: { isMine: true, viewerVerified: true, seller: { handle: "bat" } } });
  });
});
