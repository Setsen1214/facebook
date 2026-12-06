import { createHash, randomBytes } from "node:crypto";

// Parent-link token and email hashing (spec data 7 parent_links, AC-M5-05). The raw token
// travels only in the email link (URL-safe base64, not a list cursor); the DB stores SHA-256 hex digests of the token and of
// the trimmed, lower-cased email. Pure: never log the inputs.

const TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** SHA-256 as lowercase hex. */
export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/** New one-time token: 32 random bytes, URL-safe base64 without padding (43 characters). */
export function newParentToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** True for a string shaped like a token from newParentToken(). */
export function isParentToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

export function hashParentToken(token: string): string {
  return sha256Hex(token);
}

/** Digest of the email as the DB compares it (trimmed, lower-case). */
export function hashParentEmail(email: string): string {
  return sha256Hex(email.trim().toLowerCase());
}
