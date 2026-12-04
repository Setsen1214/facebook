import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import type { FreshUser } from "./harness/fresh";
import { block, dropAll, ids, socialUsers } from "./harness/social";

// business_products RLS (AC-M2-03): owner-only CRUD, integer tugrik price.
let owner: FreshUser, viewer: FreshUser, blocked: FreshUser;
let bizId: string, productId: string;

beforeAll(async () => {
  [owner, viewer, blocked] = await socialUsers("po", "pv", "px");
  const cat = (await admin().from("categories").select("id").eq("kind", "business").eq("slug", "food").single()).data!.id;
  bizId = (await owner.db.from("businesses").insert({ owner_id: owner.id, name: "Дэлгүүр", category_id: cat }).select("id").single()).data!.id;
  await block(owner, blocked.id);
});
afterAll(() => dropAll([owner, viewer, blocked]));

describe("business_products", () => {
  it("owner creates, updates and deletes a product", async () => {
    const ins = await owner.db.from("business_products").insert({ business_id: bizId, name: "Талх", price_mnt: 2500 }).select("id, price_mnt").single();
    expect(ins.error).toBeNull();
    expect(ins.data?.price_mnt).toBe(2500);
    productId = ins.data!.id;
    expect((await owner.db.from("business_products").update({ price_mnt: 3000 }).eq("id", productId).select("id").single()).error).toBeNull();
  });

  it("price must be a non-negative integer", async () => {
    expect((await owner.db.from("business_products").insert({ business_id: bizId, name: "x", price_mnt: -1 })).error).not.toBeNull();
    expect((await owner.db.from("business_products").insert({ business_id: bizId, name: "x", price_mnt: 1.5 })).error).not.toBeNull();
  });

  it("another user cannot write products of the business", async () => {
    expect((await viewer.db.from("business_products").insert({ business_id: bizId, name: "x", price_mnt: 1 })).error?.code).toBe("42501");
    expect((await viewer.db.from("business_products").update({ price_mnt: 1 }).eq("id", productId).select("id")).data).toEqual([]);
    expect((await viewer.db.from("business_products").delete().eq("id", productId).select("id")).data).toEqual([]);
  });

  it("visible as the business: Main viewer yes, blocked user no", async () => {
    expect(ids((await viewer.db.from("business_products").select("id").eq("id", productId)).data)).toEqual([productId]);
    expect(ids((await blocked.db.from("business_products").select("id").eq("id", productId)).data)).toEqual([]);
  });

  it("owner deletes", async () => {
    expect((await owner.db.from("business_products").delete().eq("id", productId).select("id")).data).toHaveLength(1);
  });
});
