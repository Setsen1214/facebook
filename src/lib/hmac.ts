import { createHmac, timingSafeEqual } from "node:crypto";

// HMAC-SHA256 helpers (spec 5: register numbers, scam phones, IP rate-limit keys).
// Pure: the caller passes the pepper or salt from src/config/env.ts. Never log inputs or keys.

function requireKey(key: string): string {
  if (key.trim().length < 16) throw new Error("hmac: key must be at least 16 characters");
  return key;
}

/** HMAC-SHA256 as raw bytes (stored as `bytea`). */
export function hmacBytes(value: string, key: string): Buffer {
  return createHmac("sha256", requireKey(key)).update(value, "utf8").digest();
}

/** HMAC-SHA256 as lowercase hex. */
export function hmacHex(value: string, key: string): string {
  return hmacBytes(value, key).toString("hex");
}

/** Constant-time comparison of two hex digests. */
export function sameDigest(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

/** Canonical IP text: trimmed, lowercase, IPv4-mapped IPv6 reduced to IPv4. */
export function normalizeIp(ip: string): string {
  const v = ip.trim().toLowerCase();
  const mapped = v.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  return mapped?.[1] ?? v;
}

/** First address of an `x-forwarded-for` header, or "unknown". */
export function clientIp(forwardedFor: string | null | undefined): string {
  const first = forwardedFor?.split(",")[0]?.trim();
  return first ? normalizeIp(first) : "unknown";
}

/** Salted hash of an IP, used as a rate-limit subject. The raw IP is never stored. */
export function ipHash(ip: string, salt: string): string {
  return hmacHex(`ip:${normalizeIp(ip)}`, salt);
}

/** Salted hash of an email (lowercased), used for per-account login limits. */
export function emailHash(email: string, salt: string): string {
  return hmacHex(`email:${email.trim().toLowerCase()}`, salt);
}
