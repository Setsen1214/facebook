import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin } from "./harness/admin";
import { as } from "./harness/as";
import type { FreshUser } from "./harness/fresh";
import { dealOn, listingAs } from "./harness/market";
import { block, dropAll, socialUser, socialUsers } from "./harness/social";

// deals RLS and functions (AC-M3-04, AC-M3-05, AC-X-01).
let seller: FreshUser, buyer: FreshUser, third: FreshUser, unverified: FreshUser;

beforeAll(async () => {
  [seller, buyer, third] = await socialUsers("ds", "db", "dt");
  unverified = await socialUser("du", { verified: false });
});
afterAll(() => dropAll([seller, buyer, third, unverified]));

const confirm = (u: FreshUser, id: string) => u.db.rpc("confirm_deal", { p_deal: id });

describe("start_deal", () => {
  it("needs a conversation with the seller first", async () => {
    const listing = await listingAs(seller, "Харилцаагүй");
    expect((await third.db.rpc("start_deal", { p_listing: listing })).error?.message).toMatch(/no_conversation/);
  });

  it("rejects the seller, an unverified buyer, a blocked pair and a sold listing", async () => {
    const listing = await listingAs(seller, "Хориг");
    expect((await seller.db.rpc("start_deal", { p_listing: listing })).error?.message).toMatch(/not_allowed/);
    expect((await unverified.db.rpc("start_deal", { p_listing: listing })).error?.message).toMatch(/not_verified/);
    await seller.db.from("listings").update({ status: "sold" }).eq("id", listing);
    expect((await buyer.db.rpc("start_deal", { p_listing: listing })).error?.message).toMatch(/not_allowed/);
  });

  it("returns the same deal twice; clients cannot insert or update deals", async () => {
    const listing = await listingAs(seller, "Давхар");
    const id = await dealOn(listing, seller, buyer);
    expect((await buyer.db.rpc("start_deal", { p_listing: listing })).data).toBe(id);
    const row = { listing_id: listing, seller_id: seller.id, buyer_id: third.id };
    expect((await third.db.from("deals").insert(row)).error?.code).toBe("42501");
    expect((await buyer.db.from("deals").update({ completed_at: new Date().toISOString() }).eq("id", id)).error?.code).toBe("42501");
  });
});

describe("confirm_deal", () => {
  it("completes only after both confirm; a repeat does nothing; a third user cannot", async () => {
    const id = await dealOn(await listingAs(seller, "Батлах"), seller, buyer);
    const first = await confirm(buyer, id);
    expect(first.error).toBeNull();
    const again = await confirm(buyer, id);
    expect((again.data as { buyer_confirmed_at: string }).buyer_confirmed_at)
      .toBe((first.data as { buyer_confirmed_at: string }).buyer_confirmed_at);
    expect((again.data as { completed_at: string | null }).completed_at).toBeNull();
    expect((await confirm(third, id)).error?.message).toMatch(/not_allowed/);
    const done = await confirm(seller, id);
    expect((done.data as { completed_at: string | null }).completed_at).not.toBeNull();
  });

  it("only participants and staff read a deal", async () => {
    const id = await dealOn(await listingAs(seller, "Унших"), seller, buyer);
    expect((await buyer.db.from("deals").select("id").eq("id", id)).data).toHaveLength(1);
    expect((await seller.db.from("deals").select("id").eq("id", id)).data).toHaveLength(1);
    expect((await third.db.from("deals").select("id").eq("id", id)).data).toEqual([]);
    expect((await (await as("moderator")).from("deals").select("id").eq("id", id)).data).toHaveLength(1);
    expect((await (await as("anon")).from("deals").select("id").eq("id", id)).data ?? []).toEqual([]);
  });

  it("the /deals list query never returns other people's deals", async () => {
    const id = await dealOn(await listingAs(seller, "Жагсаалт"), seller, buyer);
    const mine = (u: FreshUser) => u.db.from("deals").select("id, seller_id, buyer_id").or(`seller_id.eq.${u.id},buyer_id.eq.${u.id}`);
    expect((await mine(buyer)).data?.map((r) => r.id)).toContain(id);
    expect((await mine(third)).data?.map((r) => r.id)).not.toContain(id);
    expect((await third.db.from("deals").select("id")).data?.every((r) => r.id !== id)).toBe(true);
  });

  it("the seller is notified of a new deal", async () => {
    const id = await dealOn(await listingAs(seller, "Мэдэгдэл"), seller, buyer);
    const n = await admin().from("notifications").select("type").eq("user_id", seller.id).eq("target_id", id);
    expect(n.data?.map((r) => r.type)).toContain("deal");
  });

  it("a block after the conversation stops a new deal", async () => {
    const listing = await listingAs(seller, "Блок");
    await buyer.db.rpc("open_conversation", { p_other: seller.id });
    await block(seller, buyer.id);
    expect((await buyer.db.rpc("start_deal", { p_listing: listing })).error?.message).toMatch(/not_allowed/);
  });
});
