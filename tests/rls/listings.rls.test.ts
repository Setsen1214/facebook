import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { listingAs, listingCategory, listingInsert } from "./harness/market";
import { block, dropAll, ids, socialUser, socialUsers } from "./harness/social";

// listings RLS (AC-M3-01, AC-M3-02, AC-M3-03, AC-X-01). Lookups are scoped to this file's rows.
let seller: FreshUser, other: FreshUser, blocked: FreshUser, unverified: FreshUser;
let inactiveCat: string;

beforeAll(async () => {
  [seller, other, blocked] = await socialUsers("ls", "lo", "lx");
  unverified = await socialUser("lu", { verified: false });
  inactiveCat = (await admin().from("categories").insert({ kind: "listing", slug: `off-${seller.id.slice(0, 8)}`, name_mn: "Идэвхгүй", active: false }).select("id").single()).data!.id;
});
afterAll(async () => {
  await dropAll([seller, other, blocked, unverified]);
  await admin().from("categories").delete().eq("id", inactiveCat);
});

describe("listings", () => {
  it("a verified user creates one; unverified, teen and anon cannot", async () => {
    expect((await listingInsert(seller)).error).toBeNull();
    expect((await listingInsert(unverified)).error?.code).toBe("42501");
    const cat = await listingCategory();
    const row = { title: "Teen", price_mnt: 1, category_id: cat, city: "УБ", condition: "new" };
    expect((await (await as("teen")).from("listings").insert(row)).error?.code).toBe("42501");
    expect((await (await as("anon")).from("listings").insert(row)).error).not.toBeNull();
  });

  it("validates title, price, condition and category", async () => {
    expect((await listingInsert(seller, "ab")).error).not.toBeNull();
    expect((await listingInsert(seller, "Сөрөг үнэ", { price_mnt: -1 })).error).not.toBeNull();
    expect((await listingInsert(seller, "Бутархай", { price_mnt: 1.5 })).error).not.toBeNull();
    expect((await listingInsert(seller, "Буруу төлөв", { condition: "broken" })).error).not.toBeNull();
    expect((await listingInsert(seller, "Идэвхгүй ангилал", { category_id: inactiveCat })).error?.message).toMatch(/category not available/);
    const biz = (await admin().from("categories").select("id").eq("kind", "business").limit(1).single()).data!.id;
    expect((await listingInsert(seller, "Бизнес ангилал", { category_id: biz })).error?.message).toMatch(/category not available/);
  });

  it("Main users see active listings; blocked users, teens and anon do not", async () => {
    const id = await listingAs(seller, "Харагдах");
    expect(ids((await other.db.from("listings").select("id").eq("id", id)).data)).toEqual([id]);
    await block(seller, blocked.id);
    expect((await blocked.db.from("listings").select("id").eq("id", id)).data).toEqual([]);
    expect((await (await as("teen")).from("listings").select("id").eq("id", id)).data).toEqual([]);
    expect((await (await as("anon")).from("listings").select("id").eq("id", id)).data ?? []).toEqual([]);
  });

  it("seller marks sold (hidden from others) and back; cannot set hidden, removed or is_demo", async () => {
    const id = await listingAs(seller, "Зарагдсан");
    expect((await seller.db.from("listings").update({ status: "sold" }).eq("id", id)).error).toBeNull();
    expect((await other.db.from("listings").select("id").eq("id", id)).data).toEqual([]);
    expect((await seller.db.from("listings").select("id").eq("id", id)).data).toHaveLength(1);
    expect((await seller.db.from("listings").update({ status: "active" }).eq("id", id)).error).toBeNull();
    expect((await seller.db.from("listings").update({ status: "hidden" }).eq("id", id)).error?.code).toBe("42501");
    expect((await seller.db.from("listings").update({ status: "removed" }).eq("id", id)).error?.code).toBe("42501");
    expect((await seller.db.from("listings").update({ is_demo: true }).eq("id", id)).error?.code).toBe("42501");
  });

  it("others cannot update or delete; nobody deletes through the API", async () => {
    const id = await listingAs(seller, "Хамгаалагдсан");
    expect((await other.db.from("listings").update({ title: "Хулгай" }).eq("id", id).select("id")).data).toEqual([]);
    expect((await seller.db.from("listings").delete().eq("id", id)).error?.code).toBe("42501");
  });

  it("staff see and hide a listing through moderate_content; the seller then cannot edit it", async () => {
    const id = await listingAs(seller, "Нуух");
    const mod = await as("moderator");
    expect((await mod.from("listings").select("id").eq("id", id)).data).toHaveLength(1);
    expect((await mod.rpc("moderate_content", { p_target_type: "listing", p_target_id: id, p_action: "hide", p_reason: "Хууран мэхлэлт" })).error).toBeNull();
    expect((await other.db.from("listings").select("id").eq("id", id)).data).toEqual([]);
    expect((await seller.db.from("listings").update({ title: "Засвар" }).eq("id", id).select("id")).data).toEqual([]);
    expect((await mod.rpc("moderate_content", { p_target_type: "listing", p_target_id: id, p_action: "restore", p_reason: "Шалгасан" })).error).toBeNull();
    expect((await admin().from("listings").select("status").eq("id", id).single()).data!.status).toBe("active");
  });
});
