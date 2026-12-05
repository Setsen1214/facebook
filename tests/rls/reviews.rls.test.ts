import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { completedDeal, dealOn, listingAs } from "./harness/market";
import { block, dropAll, socialUsers } from "./harness/social";

// reviews RLS (AC-M3-06): one per party per completed deal, counterparty only, no edit.
let seller: FreshUser, buyer: FreshUser, third: FreshUser, blocked: FreshUser;
let deal: string;
const review = (u: FreshUser, subject: string, stars = 5, id = deal) =>
  u.db.from("reviews").insert({ deal_id: id, author_id: u.id, subject_id: subject, stars, body: "Сайн" }).select("id").single();

beforeAll(async () => {
  [seller, buyer, third, blocked] = await socialUsers("rs", "rb", "rt", "rx");
  deal = await completedDeal(seller, buyer);
});
afterAll(() => dropAll([seller, buyer, third, blocked]));

describe("reviews", () => {
  it("rejects a review before completion", async () => {
    const open = await dealOn(await listingAs(seller, "Дуусаагүй"), seller, buyer);
    expect((await review(buyer, seller.id, 5, open)).error?.code).toBe("42501");
  });

  it("rejects stars outside 1-5", async () => {
    expect((await review(buyer, seller.id, 0)).error).not.toBeNull();
    expect((await review(buyer, seller.id, 6)).error).not.toBeNull();
  });

  it("rejects a non-party, a self review and a wrong subject", async () => {
    expect((await review(third, seller.id)).error?.code).toBe("42501");
    expect((await review(buyer, buyer.id)).error).not.toBeNull();
    expect((await review(buyer, third.id)).error?.code).toBe("42501");
  });

  it("each party reviews once; a second review is rejected", async () => {
    expect((await review(buyer, seller.id, 4)).error).toBeNull();
    expect((await review(seller, buyer.id, 5)).error).toBeNull();
    expect((await review(buyer, seller.id, 3)).error?.code).toBe("23505");
  });

  it("reviews cannot be edited or deleted by clients, and is_demo is not writable", async () => {
    const id = (await buyer.db.from("reviews").select("id").eq("deal_id", deal).eq("author_id", buyer.id).single()).data!.id;
    expect((await buyer.db.from("reviews").update({ stars: 1 }).eq("id", id)).error?.code).toBe("42501");
    expect((await buyer.db.from("reviews").delete().eq("id", id)).error?.code).toBe("42501");
    const other = await completedDeal(seller, third);
    const demo = await third.db.from("reviews").insert({ deal_id: other, author_id: third.id, subject_id: seller.id, stars: 5, is_demo: true });
    expect(demo.error?.code).toBe("42501");
  });

  it("Main users read reviews; blocked users, teens and anon do not see the author's", async () => {
    expect((await third.db.from("reviews").select("id").eq("deal_id", deal)).data).toHaveLength(2);
    await block(buyer, blocked.id);
    const seen = (await blocked.db.from("reviews").select("author_id").eq("deal_id", deal)).data ?? [];
    expect(seen.map((r) => r.author_id)).not.toContain(buyer.id);
    expect((await (await as("teen")).from("reviews").select("id").eq("deal_id", deal)).data).toEqual([]);
    expect((await (await as("anon")).from("reviews").select("id").eq("deal_id", deal)).data ?? []).toEqual([]);
  });
});
