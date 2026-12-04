import { ADULT_AGE, MIN_AGE, TIMEZONE } from "@/lib/constants";

// Age math on the Asia/Ulaanbaatar calendar day (spec data 1 `user_age`, AC-M1-03).
// Pure: pass `now` in tests. Birthdates are ISO calendar dates "YYYY-MM-DD".

export type AgeBracket = "under13" | "teen" | "main";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses "YYYY-MM-DD" into parts, or null when it is not a real calendar date. */
export function parseIsoDate(value: string): { y: number; m: number; d: number } | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return { y, m, d };
}

/** Builds "YYYY-MM-DD" from select values; null when the date does not exist. */
export function toIsoDate(y: number, m: number, d: number): string | null {
  const iso = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return parseIsoDate(iso) ? iso : null;
}

/** Today's calendar date in Asia/Ulaanbaatar as "YYYY-MM-DD". */
export function todayInUb(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(now);
}

/** Whole years between birthdate and today (both ISO dates). */
export function ageOn(birthdate: string, today: string): number {
  const b = parseIsoDate(birthdate);
  const t = parseIsoDate(today);
  if (!b || !t) throw new Error("age: invalid date");
  const hadBirthday = t.m > b.m || (t.m === b.m && t.d >= b.d);
  return t.y - b.y - (hadBirthday ? 0 : 1);
}

/** Age in whole years on today's Ulaanbaatar date. */
export function ageFromBirthdate(birthdate: string, now: Date = new Date()): number {
  return ageOn(birthdate, todayInUb(now));
}

/** under13 (rejected), teen (13-15, behind flag), main (16+). */
export function ageBracket(age: number): AgeBracket {
  if (age < MIN_AGE) return "under13";
  return age < ADULT_AGE ? "teen" : "main";
}

/** True when the birthdate is after today's Ulaanbaatar date. */
export function isFutureDate(birthdate: string, now: Date = new Date()): boolean {
  return birthdate > todayInUb(now);
}
