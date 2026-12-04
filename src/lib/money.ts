// Tugrik amounts (AC-M2-03). Prices are stored as whole tugrik integers.

export const MAX_PRICE_MNT = 2_000_000_000;

/** True for a whole, non-negative tugrik amount within the int column range. */
export function isValidPriceMnt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_PRICE_MNT;
}

/** "12,500₮": thousands separated by commas, the tugrik sign after the number. */
export function formatMnt(amount: number): string {
  const whole = Math.trunc(amount);
  const sign = whole < 0 ? "-" : "";
  const digits = String(Math.abs(whole)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}${digits}₮`;
}

/** Parses user input such as "12 500", "12,500" or "12500₮" to an integer, or null. */
export function parseMnt(input: string): number | null {
  const cleaned = input.replace(/[\s,₮]/g, "");
  if (!/^\d{1,10}$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return isValidPriceMnt(n) ? n : null;
}
