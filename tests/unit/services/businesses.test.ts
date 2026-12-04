import { beforeEach, describe, expect, it, vi } from "vitest";
import { createBusinessSchema, upsertProductSchema } from "@/server/validators/business.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/businesses.service");

const UID = "11111111-1111-4111-8111-111111111111";
const BIZ = "33333333-3333-4333-8333-333333333333";
const CAT = "44444444-4444-4444-8444-444444444444";
const PROD = "55555555-5555-4555-8555-555555555555";
const bizRow = {
  id: BIZ, owner_id: UID, name: "Талх", category_id: CAT, city: "УБ", bio: null, avatar_path: null, contact_kind: "message",
  contact_value: null, status: "visible", moderation_reason: null, created_at: "2026-12-04T00:00:00Z", categories: { name_mn: "Хоол, кафе" },
};
const input = createBusinessSchema.parse({ name: "Талх", categoryId: CAT, city: "УБ" });
const product = (over: Record<string, unknown> = {}) => upsertProductSchema.parse({ businessId: BIZ, name: "Боов", priceMnt: "12,500", ...over });

// AC-M2-02 (verified, max 3, category), AC-M2-03 (owner-only products, integer tugrik).
describe("businesses.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true }).on("businesses", { data: bizRow });
  });

  it("a verified user creates a business with category name and owner", async () => {
    expect(await svc.createBusiness(input)).toMatchObject({ ok: true, data: { id: BIZ, categoryName: "Хоол, кафе", contactValue: null } });
    expect(f.argsOf("businesses", "insert")[0]).toEqual([{ ...{ name: "Талх", category_id: CAT, city: "УБ", bio: null }, contact_kind: "message", contact_value: null, owner_id: UID }]);
  });

  it("unverified is NOT_VERIFIED; the fourth is CONFLICT; inactive category is VALIDATION", async () => {
    f.on("rpc:is_verified", { data: false });
    expect(code(await svc.createBusiness(input))).toBe("NOT_VERIFIED");
    f.on("rpc:is_verified", { data: true }).on("businesses", { error: { code: "P0001" } });
    expect(code(await svc.createBusiness(input))).toBe("CONFLICT");
    f.on("businesses", { error: { code: "23514" } });
    expect(await svc.createBusiness(input)).toMatchObject({ ok: false, error: { code: "VALIDATION", fields: { categoryId: expect.any(String) } } });
  });

  it("update touches only the caller's business", async () => {
    expect(code(await svc.updateBusiness({ ...input, id: BIZ }))).toBe("ok");
    expect(f.argsOf("businesses", "eq")).toEqual([["id", BIZ], ["owner_id", UID]]);
    f.on("businesses", { data: null });
    expect(code(await svc.updateBusiness({ ...input, id: BIZ }))).toBe("NOT_FOUND");
  });

  it("products store integer tugrik; non-owners are FORBIDDEN", async () => {
    const prodRow = { id: PROD, business_id: BIZ, name: "Боов", price_mnt: 12500, image_path: null, description: null };
    f.on("business_products", { data: prodRow });
    expect(await svc.upsertProduct(product())).toMatchObject({ ok: true, data: { priceMnt: 12500 } });
    expect(f.argsOf("business_products", "insert")[0]).toEqual([{ name: "Боов", price_mnt: 12500, image_path: null, description: null, business_id: BIZ }]);
    f.on("business_products", { error: { code: "42501" } });
    expect(code(await svc.upsertProduct(product()))).toBe("FORBIDDEN");
  });

  it("product images must be in the caller's products folder; update keeps the business", async () => {
    const foreign = "products/22222222-2222-4222-8222-222222222222/66666666-6666-4666-8666-666666666666.jpg";
    expect(code(await svc.upsertProduct(product({ imagePath: foreign })))).toBe("VALIDATION");
    f.on("business_products", { data: null });
    expect(code(await svc.upsertProduct(product({ id: PROD })))).toBe("NOT_FOUND");
    expect(f.argsOf("business_products", "eq")).toEqual([["id", PROD], ["business_id", BIZ]]);
  });

  it("business page returns products; a hidden business is NOT_FOUND", async () => {
    f.on("business_products", { data: [{ id: PROD, business_id: BIZ, name: "Боов", price_mnt: 100, image_path: null, description: null }] });
    expect(await svc.getBusiness(BIZ)).toMatchObject({ ok: true, data: { business: { id: BIZ }, products: [{ id: PROD }] } });
    f.on("businesses", { data: null });
    expect(code(await svc.getBusiness(BIZ))).toBe("NOT_FOUND");
  });
});
