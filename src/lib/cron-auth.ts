import { createHash, timingSafeEqual } from "node:crypto";

// Vercel Cron bearer check for /api/cron/* (spec 4.3, 6.2). Constant-time compare.

const digest = (value: string) => createHash("sha256").update(value, "utf8").digest();

/** True only for `Authorization: Bearer <secret>` with a non-empty secret. */
export function isCronAuthorized(header: string | null | undefined, secret: string): boolean {
  if (!secret || !header?.startsWith("Bearer ")) return false;
  return timingSafeEqual(digest(header.slice("Bearer ".length)), digest(secret));
}
