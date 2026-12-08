import { describe, expect, it } from "vitest";
import { trustCopy } from "@/lib/i18n/copy/trust";
import { computeTrust, explainTrust } from "@/lib/trust-explain";
import { TRUST_FIXTURES } from "../../fixtures/trust";

// Trust formula and explanation (spec data 10.3, AC-M3-07).
describe("computeTrust", () => {
  for (const f of TRUST_FIXTURES) {
    it(`fixture: ${f.name}`, () => expect(computeTrust(f.input).score).toBe(f.score));
  }

  it("keeps every part within its caps", () => {
    const b = computeTrust({ verified: true, deals: 50, reviews: 9, starSum: 45, old: true, scams: 9 });
    const pts = Object.fromEntries(b.parts.map((p) => [p.key, p.points]));
    expect(pts).toEqual({ verified: 10, deals: 20, reviews: 10, account_age: 5, scam: -60 });
  });

  it("rounds the review part half away from zero to 0.1", () => {
    expect(computeTrust({ verified: false, deals: 0, reviews: 4, starSum: 13, old: false, scams: 0 }).parts[2]!.points).toBe(1.3);
    expect(computeTrust({ verified: false, deals: 0, reviews: 4, starSum: 11, old: false, scams: 0 }).parts[2]!.points).toBe(-1.3);
    expect(computeTrust({ verified: false, deals: 0, reviews: 3, starSum: 11, old: false, scams: 0 }).parts[2]!.average).toBe(3.67);
  });
});

describe("explainTrust", () => {
  it("lists only the parts that apply, in Mongolian, with signed points", () => {
    const lines = explainTrust(computeTrust({ verified: true, deals: 3, reviews: 3, starSum: 15, old: false, scams: 1 }).parts);
    expect(lines).toEqual([
      { key: "verified", text: trustCopy.parts.verified, points: "+10" },
      { key: "deals", text: "Амжилттай гүйлгээ: 3", points: "+6" },
      { key: "reviews", text: "Үнэлгээ: 3, дундаж 5 од", points: "+10" },
      { key: "scam", text: "Батлагдсан луйврын гомдол: 1", points: "-20" },
    ]);
  });

  it("says when fewer than 3 reviews do not count, and is empty for a new account", () => {
    const few = explainTrust(computeTrust({ verified: false, deals: 0, reviews: 2, starSum: 10, old: false, scams: 0 }).parts);
    expect(few).toEqual([{ key: "reviews", text: "Үнэлгээ: 2 (3-аас цөөн тул тооцохгүй)", points: "0" }]);
    expect(explainTrust(computeTrust({ verified: false, deals: 0, reviews: 0, starSum: 0, old: false, scams: 0 }).parts)).toEqual([]);
  });
});
