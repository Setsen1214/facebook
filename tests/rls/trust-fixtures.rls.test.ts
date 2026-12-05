import { describe, expect, it } from "vitest";
import { computeTrust } from "@/lib/trust-explain";
import { TRUST_FIXTURES } from "../fixtures/trust";
import { admin } from "./harness/admin";

// SQL trust_breakdown() and TS computeTrust() agree on every shared fixture (AC-M3-07).
describe("trust fixtures: SQL equals TS", () => {
  for (const f of TRUST_FIXTURES) {
    it(f.name, async () => {
      const { data, error } = await admin().rpc("trust_breakdown", {
        p_verified: f.input.verified, p_deals: f.input.deals, p_reviews: f.input.reviews,
        p_star_sum: f.input.starSum, p_old: f.input.old, p_scams: f.input.scams,
      });
      expect(error).toBeNull();
      expect(data).toEqual(computeTrust(f.input));
      expect((data as { score: number }).score).toBe(f.score);
    });
  }
});
