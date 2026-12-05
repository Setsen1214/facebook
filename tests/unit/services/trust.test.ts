import { beforeEach, describe, expect, it, vi } from "vitest";
import { computeTrust } from "@/lib/trust-explain";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/trust.service");

const UID = "22222222-2222-4222-8222-222222222222";

// AC-M3-07: the stored breakdown becomes the score plus Mongolian lines.
describe("trust.service", () => {
  beforeEach(() => f.reset());

  it("returns the score with explanation lines from the breakdown", async () => {
    const b = computeTrust({ verified: true, deals: 2, reviews: 0, starSum: 0, old: true, scams: 0 });
    f.on("trust_scores", { data: { user_id: UID, score: b.score, breakdown: b.parts, computed_at: "2026-12-05T00:00:00Z" } });
    const r = await svc.getTrust(UID);
    expect(r).toMatchObject({ ok: true, data: { score: 69, lines: [{ key: "verified" }, { key: "deals", points: "+4" }, { key: "account_age" }] } });
  });

  it("no row is null; signed out is UNAUTHENTICATED", async () => {
    f.on("trust_scores", { data: null });
    expect(await svc.getTrust(UID)).toEqual({ ok: true, data: null });
    f.signOut();
    expect(code(await svc.getTrust(UID))).toBe("UNAUTHENTICATED");
  });
});
