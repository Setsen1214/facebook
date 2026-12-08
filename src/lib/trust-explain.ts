import { t } from "@/lib/i18n/format";
import { trustCopy as m } from "@/lib/i18n/copy/trust";

// Trust score formula and its Mongolian explanation (spec data 10.3, AC-M3-07). Pure; the
// same formula as SQL trust_breakdown(), checked on shared fixtures by
// tests/rls/trust-fixtures.rls.test.ts. Rounding is half away from zero, as in Postgres.

export type TrustInput = { verified: boolean; deals: number; reviews: number; starSum: number; old: boolean; scams: number };
export type TrustPart = { key: "verified" | "deals" | "reviews" | "account_age" | "scam"; points: number; count?: number; average?: number };
export type TrustBreakdown = { score: number; parts: TrustPart[] };

/** round(num / den, digits) with integers, half away from zero (Postgres numeric round). */
function roundRatio(num: number, den: number, digits: number): number {
  const scale = 10 ** digits;
  const scaled = Math.abs(num) * scale;
  const r = Math.floor((2 * scaled + den) / (2 * den));
  return (Math.sign(num) * r) / scale;
}

export function computeTrust(i: TrustInput): TrustBreakdown {
  const verified = i.verified ? 10 : 0;
  const deals = Math.min(20, i.deals * 2);
  const reviews = i.reviews >= 3 ? Math.max(-10, Math.min(10, roundRatio((i.starSum - 3 * i.reviews) * 5, i.reviews, 1))) : 0;
  const age = i.old ? 5 : 0;
  const scam = i.scams > 0 ? Math.max(-60, -20 * i.scams) : 0; // never -0
  const total = 50 + verified + deals + reviews + age + scam;
  const score = Math.max(0, Math.min(100, Math.sign(total) * Math.round(Math.abs(total))));
  return {
    score,
    parts: [
      { key: "verified", points: verified },
      { key: "deals", points: deals, count: i.deals },
      { key: "reviews", points: reviews, count: i.reviews, average: i.reviews > 0 ? roundRatio(i.starSum, i.reviews, 2) : 0 },
      { key: "account_age", points: age },
      { key: "scam", points: scam, count: i.scams },
    ],
  };
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** One Mongolian line per part that applies, with its points, from the stored breakdown. */
export function explainTrust(parts: TrustPart[]): { key: string; text: string; points: string }[] {
  const lines: { key: string; text: string; points: string }[] = [];
  for (const p of parts) {
    const count = p.count ?? 0;
    if (p.key === "reviews" && count > 0) {
      const text = count >= 3 ? t(m.parts.reviews, { count, average: p.average ?? 0 }) : t(m.parts.reviewsFew, { count });
      lines.push({ key: p.key, text, points: signed(p.points) });
    } else if (p.key !== "reviews" && p.points !== 0) {
      lines.push({ key: p.key, text: t(m.parts[p.key], { count }), points: signed(p.points) });
    }
  }
  return lines;
}
