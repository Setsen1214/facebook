import { hmacHex, sameDigest } from "@/lib/hmac";

// Re-authentication proof for sensitive reads (export, AC-M1-19). After the user types their
// password again, the server sets an HttpOnly cookie `<issuedAtSec>.<hmac>` bound to the user id.
// Valid for 10 minutes. Pure: the caller passes the key and the clock.

export const REAUTH_COOKIE = "reauth";
export const REAUTH_TTL_SEC = 10 * 60;
const CLOCK_SKEW_SEC = 30;

const mac = (userId: string, issuedAt: number, key: string) => hmacHex(`reauth:${userId}:${issuedAt}`, key);

export function signReauth(userId: string, nowSec: number, key: string): string {
  const issuedAt = Math.floor(nowSec);
  return `${issuedAt}.${mac(userId, issuedAt, key)}`;
}

/** True when the token was issued for this user within the last 10 minutes. */
export function verifyReauth(token: string | null | undefined, userId: string, nowSec: number, key: string): boolean {
  const match = token?.match(/^(\d{1,12})\.([0-9a-f]{64})$/);
  if (!match) return false;
  const issuedAt = Number(match[1]);
  const age = nowSec - issuedAt;
  if (age > REAUTH_TTL_SEC || age < -CLOCK_SKEW_SEC) return false;
  return sameDigest(match[2]!, mac(userId, issuedAt, key));
}
