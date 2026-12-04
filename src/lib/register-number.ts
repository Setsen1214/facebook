// Mongolian civil register number (регистрийн дугаар): two Cyrillic letters and eight
// digits, e.g. "УБ90010112". The first six digits are YYMMDD; people born in 2000 or later
// have 20 added to the month. Only the normalized form is hashed (HMAC), never stored.

const LATIN_TO_CYRILLIC: Record<string, string> = {
  A: "А", B: "В", C: "С", E: "Е", H: "Н", K: "К", M: "М", O: "О", P: "Р", T: "Т", X: "Х", Y: "У",
};

const PATTERN = /^[А-ЯЁӨҮ]{2}\d{8}$/;

/** Uppercase, no spaces or dashes, Latin look-alike letters mapped to Cyrillic. */
export function normalizeRegisterNumber(input: string): string {
  const compact = input.replace(/[\s\-_.]/g, "").toLocaleUpperCase("mn-MN");
  const letters = [...compact.slice(0, 2)].map((ch) => LATIN_TO_CYRILLIC[ch] ?? ch).join("");
  return letters + compact.slice(2);
}

/** True when the normalized value has the right shape and a plausible birth date. */
export function isValidRegisterNumber(normalized: string): boolean {
  if (!PATTERN.test(normalized)) return false;
  const month = Number(normalized.slice(4, 6));
  const day = Number(normalized.slice(6, 8));
  const realMonth = month > 20 ? month - 20 : month;
  return realMonth >= 1 && realMonth <= 12 && day >= 1 && day <= 31;
}

/** Normalized value, or null when it is not a valid register number. */
export function parseRegisterNumber(input: string): string | null {
  const value = normalizeRegisterNumber(input);
  return isValidRegisterNumber(value) ? value : null;
}
