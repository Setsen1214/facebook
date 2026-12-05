import { beforeEach, describe, expect, it, vi } from "vitest";
import { submitReviewSchema } from "@/server/validators/market.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/reviews.service");

const UID = "11111111-1111-4111-8111-111111111111";
const SELLER = "22222222-2222-4222-8222-222222222222";
const DEAL = "44444444-4444-4444-8444-444444444444";
const input = submitReviewSchema.parse({ dealId: DEAL, stars: 5, body: "Сайн худалдагч" });
const reviewRow = { id: "66666666-6666-4666-8666-666666666666", deal_id: DEAL, author_id: UID, subject_id: SELLER, stars: 5, body: "Сайн худалдагч", created_at: "2026-12-05T00:00:00Z" };

// AC-M3-06: one review per party on a completed deal, about the counterparty.
describe("reviews.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("deals", { data: { seller_id: SELLER, buyer_id: UID, completed_at: "2026-12-05T00:00:00Z" } }).on("reviews", { data: reviewRow });
  });

  it("the buyer reviews the seller", async () => {
    expect(await svc.submitReview(input)).toMatchObject({ ok: true, data: { subjectId: SELLER, stars: 5 } });
    expect(f.argsOf("reviews", "insert")[0]).toEqual([{ deal_id: DEAL, author_id: UID, subject_id: SELLER, stars: 5, body: "Сайн худалдагч" }]);
  });

  it("before completion CONFLICT; a second review CONFLICT; a non-party NOT_FOUND", async () => {
    f.on("deals", { data: { seller_id: SELLER, buyer_id: UID, completed_at: null } });
    expect(code(await svc.submitReview(input))).toBe("CONFLICT");
    f.on("deals", { data: { seller_id: SELLER, buyer_id: UID, completed_at: "2026-12-05T00:00:00Z" } }).on("reviews", { error: { code: "23505" } });
    expect(code(await svc.submitReview(input))).toBe("CONFLICT");
    f.on("deals", { data: { seller_id: SELLER, buyer_id: "77777777-7777-4777-8777-777777777777", completed_at: "x" } });
    expect(code(await svc.submitReview(input))).toBe("NOT_FOUND");
  });

  it("signed out is UNAUTHENTICATED", async () => {
    f.signOut();
    expect(code(await svc.submitReview(input))).toBe("UNAUTHENTICATED");
  });
});
