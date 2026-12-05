import { hmacBytes } from "@/lib/hmac";

// Scam-report phone subjects (AC-M3-10). Normalized (spaces, dashes, dots, brackets and a
// +976 / 976 / 00976 country prefix removed) to the 8-digit Mongolian number, then
// HMAC-SHA256 with PHONE_HMAC_PEPPER (passed in by the caller, from src/config/env.ts).
// The plain number is never stored, logged, returned or rendered.

const SEPARATORS = /[\s\-().]/g;

/** "+976 9911-2233" -> "99112233"; null when it is not an 8-digit Mongolian number. */
export function normalizePhone(input: string): string | null {
  let v = input.replace(SEPARATORS, "");
  if (v.startsWith("+976")) v = v.slice(4);
  else if (v.startsWith("00976")) v = v.slice(5);
  else if (v.startsWith("976") && v.length === 11) v = v.slice(3);
  return /^[1-9]\d{7}$/.test(v) ? v : null;
}

/** True when the text reads as a phone number (scam check decides how to search). */
export function looksLikePhone(input: string): boolean {
  return normalizePhone(input) !== null;
}

/** 32 HMAC bytes of the normalized number, or null when the input is not a phone. */
export function phoneHmac(input: string, pepper: string): Buffer | null {
  const phone = normalizePhone(input);
  return phone ? hmacBytes(`phone:${phone}`, pepper) : null;
}

/** Postgres bytea literal for PostgREST ("\x" + hex). */
export function toBytea(bytes: Buffer): string {
  return `\\x${bytes.toString("hex")}`;
}
