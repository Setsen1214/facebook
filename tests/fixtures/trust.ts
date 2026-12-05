import type { TrustInput } from "@/lib/trust-explain";

// Shared trust fixtures (AC-M3-07): run through TS (unit) and SQL trust_breakdown (RLS).
export const TRUST_FIXTURES: { name: string; input: TrustInput; score: number }[] = [
  { name: "new account", input: { verified: false, deals: 0, reviews: 0, starSum: 0, old: false, scams: 0 }, score: 50 },
  { name: "verified", input: { verified: true, deals: 0, reviews: 0, starSum: 0, old: false, scams: 0 }, score: 60 },
  { name: "deal cap", input: { verified: true, deals: 15, reviews: 0, starSum: 0, old: true, scams: 0 }, score: 85 },
  { name: "two reviews ignored", input: { verified: false, deals: 2, reviews: 2, starSum: 2, old: false, scams: 0 }, score: 54 },
  { name: "perfect reviews", input: { verified: true, deals: 10, reviews: 10, starSum: 50, old: true, scams: 0 }, score: 95 },
  { name: "bad reviews", input: { verified: false, deals: 3, reviews: 3, starSum: 3, old: false, scams: 0 }, score: 46 },
  { name: "half rounding", input: { verified: false, deals: 0, reviews: 4, starSum: 13, old: false, scams: 0 }, score: 51 },
  { name: "thirds", input: { verified: true, deals: 1, reviews: 3, starSum: 11, old: false, scams: 0 }, score: 65 },
  { name: "one scam", input: { verified: true, deals: 4, reviews: 0, starSum: 0, old: true, scams: 1 }, score: 53 },
  { name: "scam cap and clamp", input: { verified: false, deals: 0, reviews: 5, starSum: 5, old: false, scams: 5 }, score: 0 },
  { name: "below zero half", input: { verified: false, deals: 0, reviews: 4, starSum: 11, old: false, scams: 3 }, score: 0 },
];
