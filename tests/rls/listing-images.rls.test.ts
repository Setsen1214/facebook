import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FreshUser } from "./harness/fresh";
import { listingAs } from "./harness/market";
import { block, dropAll, socialUsers } from "./harness/social";

// listing_images RLS (AC-M3-02): as the listing, seller folder only, at most 6 (trigger).
let seller: FreshUser, other: FreshUser, blocked: FreshUser;
let listing: string;
const path = (u: FreshUser) => `listings/${u.id}/${crypto.randomUUID()}.webp`;
const add = (u: FreshUser, position: number, p = path(u), id = listing) =>
  u.db.from("listing_images").insert({ listing_id: id, path: p, position });

beforeAll(async () => {
  [seller, other, blocked] = await socialUsers("lis", "lio", "lix");
  listing = await listingAs(seller, "Зурагтай бараа");
});
afterAll(() => dropAll([seller, other, blocked]));

describe("listing_images", () => {
  it("the seller adds 6 images; the 7th is rejected", async () => {
    for (let i = 0; i < 6; i++) expect((await add(seller, i)).error).toBeNull();
    const seventh = await seller.db.from("listing_images").insert({ listing_id: listing, path: path(seller), position: 5 });
    expect(seventh.error).not.toBeNull();
    const other6 = await add(seller, 6);
    expect(other6.error).not.toBeNull();
  });

  it("the limit trigger rejects a 7th row even with free positions", async () => {
    const id = await listingAs(seller, "Хязгаар");
    for (let i = 0; i < 6; i++) expect((await add(seller, i, path(seller), id)).error).toBeNull();
    await seller.db.from("listing_images").delete().eq("listing_id", id).eq("position", 5);
    expect((await add(seller, 5, path(seller), id)).error).toBeNull();
    const { error } = await add(seller, 5, path(seller), id);
    expect(error).not.toBeNull();
  });

  it("another user cannot add to the listing or use another folder", async () => {
    const id = await listingAs(seller, "Хавтас");
    expect((await add(other, 0, path(other), id)).error?.code).toBe("42501");
    expect((await add(seller, 0, path(other), id)).error?.code).toBe("42501");
  });

  it("images are visible as the listing: Main yes, blocked no", async () => {
    expect((await other.db.from("listing_images").select("id").eq("listing_id", listing)).data).toHaveLength(6);
    await block(seller, blocked.id);
    expect((await blocked.db.from("listing_images").select("id").eq("listing_id", listing)).data).toEqual([]);
  });

  it("only the seller deletes", async () => {
    expect((await other.db.from("listing_images").delete().eq("listing_id", listing).select("id")).data).toEqual([]);
    expect((await seller.db.from("listing_images").delete().eq("listing_id", listing).eq("position", 0).select("id")).data).toHaveLength(1);
  });
});
