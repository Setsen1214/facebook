import { normalizePhone } from "@/lib/phone";

// Scam check and report subjects (AC-M3-12): a phone number, a handle ("@name" or
// "name"), or a profile link ("/u/<handle>" or a full URL ending in it) parsed to the handle.

export const HANDLE_PATTERN = /^[a-z0-9_.-]{3,30}$/;

export type ScamQuery = { kind: "phone"; phone: string } | { kind: "handle"; handle: string };

/** "/u/bat", "https://site/u/bat?x=1" -> "bat"; null when no profile path is found. */
export function handleFromProfileUrl(input: string): string | null {
  const m = input.trim().match(/(?:^|\/)u\/([^/?#\s]+)\/?(?:[?#].*)?$/i);
  const handle = m?.[1] ? decodeURIComponent(m[1]).toLowerCase() : null;
  return handle && HANDLE_PATTERN.test(handle) ? handle : null;
}

/** A bare handle, with or without "@". */
export function normalizeHandle(input: string): string | null {
  const v = input.trim().replace(/^@/, "").toLowerCase();
  return HANDLE_PATTERN.test(v) ? v : null;
}

/** Phone first (8 digits), then a profile link, then a handle. */
export function parseScamQuery(input: string): ScamQuery | null {
  const phone = normalizePhone(input);
  if (phone) return { kind: "phone", phone };
  const handle = handleFromProfileUrl(input) ?? normalizeHandle(input);
  return handle ? { kind: "handle", handle } : null;
}
