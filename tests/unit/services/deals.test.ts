import { beforeEach, describe, expect, it, vi } from "vitest";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/deals.service");

const UID = "11111111-1111-4111-8111-111111111111";
const SELLER = "22222222-2222-4222-8222-222222222222";
const LID = "33333333-3333-4333-8333-333333333333";
const DEAL = "44444444-4444-4444-8444-444444444444";
const CONV = "55555555-5555-4555-8555-555555555555";
const dealRow = {
  id: DEAL, listing_id: LID, seller_id: SELLER, buyer_id: UID, conversation_id: CONV, seller_confirmed_at: null,
  buyer_confirmed_at: "2026-12-05T01:00:00Z", completed_at: null, created_at: "2026-12-05T00:00:00Z",
};

// AC-M3-04 (contact: verified, not self), AC-M3-05 (deal confirmations).
describe("deals.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true }).on("listings", { data: { seller_id: SELLER } })
      .on("rpc:open_conversation", { data: CONV }).on("rpc:start_deal", { data: DEAL });
  });

  it("contact opens a DM with the seller of an active listing", async () => {
    expect(await svc.contactSeller(LID)).toEqual({ ok: true, data: { conversationId: CONV, sellerId: SELLER } });
    expect(f.argsOf("rpc:open_conversation", "args")[0]).toEqual([{ p_other: SELLER }]);
  });

  it("an unverified buyer is NOT_VERIFIED; self-contact is VALIDATION; a hidden listing NOT_FOUND", async () => {
    f.on("rpc:is_verified", { data: false });
    expect(code(await svc.contactSeller(LID))).toBe("NOT_VERIFIED");
    f.on("rpc:is_verified", { data: true }).on("listings", { data: { seller_id: UID } });
    expect(await svc.contactSeller(LID)).toMatchObject({ ok: false, error: { code: "VALIDATION", fields: { listingId: expect.any(String) } } });
    expect(f.callsTo("rpc:open_conversation")).toHaveLength(0);
    f.on("listings", { data: null });
    expect(code(await svc.contactSeller(LID))).toBe("NOT_FOUND");
  });

  it("startDeal returns the deal and conversation; DB errors map to codes", async () => {
    expect(await svc.startDeal(LID)).toEqual({ ok: true, data: { dealId: DEAL, conversationId: CONV } });
    f.on("rpc:start_deal", { error: { code: "42501", message: "start_deal: no_conversation" } });
    expect(code(await svc.startDeal(LID))).toBe("CONFLICT");
    f.on("rpc:open_conversation", { error: { code: "42501", message: "open_conversation: age_rule" } });
    expect(code(await svc.startDeal(LID))).toBe("AGE_RESTRICTED");
  });

  it("confirmDeal maps the row; a third user is FORBIDDEN", async () => {
    f.on("rpc:confirm_deal", { data: dealRow });
    expect(await svc.confirmDeal(DEAL)).toMatchObject({ ok: true, data: { id: DEAL, buyerConfirmedAt: dealRow.buyer_confirmed_at, completedAt: null } });
    f.on("rpc:confirm_deal", { error: { code: "42501", message: "confirm_deal: not_allowed" } });
    expect(code(await svc.confirmDeal(DEAL))).toBe("FORBIDDEN");
  });

  it("getDeal gives the caller's role; a non-participant gets NOT_FOUND", async () => {
    f.on("deals", { data: { ...dealRow, listings: { title: "Ноутбук" } } }).on("reviews", { data: [] });
    expect(await svc.getDeal(DEAL)).toMatchObject({ ok: true, data: { role: "buyer", listingTitle: "Ноутбук", reviews: [] } });
    f.on("deals", { data: null });
    expect(code(await svc.getDeal(DEAL))).toBe("NOT_FOUND");
  });
  it("listMyDeals keeps only the caller's deals, newest first (AC-M3-05)", async () => {
    const other = { ...dealRow, id: CONV, seller_id: SELLER, buyer_id: LID, listings: { title: "x" } };
    f.on("deals", { data: [{ ...dealRow, listings: { title: "Дугуй" } }, other] });
    const res = await svc.listMyDeals();
    expect(res).toEqual({ ok: true, data: [{ id: DEAL, listingTitle: "Дугуй", role: "buyer", completed: false, createdAt: dealRow.created_at }] });
    expect(JSON.stringify(f.callsTo("deals"))).toContain(`seller_id.eq.${UID},buyer_id.eq.${UID}`);
  });
});
