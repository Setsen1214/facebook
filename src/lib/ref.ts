import { DAY } from "@/lib/constants";

// Source attribution (spec features M1 Part 2, AC-M1-24, AC-M1-25). Pure helpers.
// `ref` cookie: the slug of the source a visitor came from, kept 30 days.
// `ref_seen` cookie: "<day>:<slug>,<slug>" so a visit counts once per source per day.

export const REF_COOKIE = "ref";
export const REF_MAX_AGE = 30 * DAY;
export const SEEN_COOKIE = "ref_seen";
export const SLUG_PATTERN = /^[a-z0-9-]{2,40}$/;
const MAX_SEEN = 20;

export const refCookieOptions = { path: "/", httpOnly: true, secure: true, sameSite: "lax" as const, maxAge: REF_MAX_AGE };
export const seenCookieOptions = { path: "/", httpOnly: true, secure: true, sameSite: "lax" as const, maxAge: DAY };

/** The slug if well formed, else null. Never trims or lowercases: odd input is rejected. */
export function parseRefSlug(value: string | null | undefined): string | null {
  return value && SLUG_PATTERN.test(value) ? value : null;
}

/** Decides whether this visit counts and returns the new `ref_seen` cookie value. */
export function markVisit(seen: string | undefined, slug: string, day: string): { count: boolean; value: string } {
  const [seenDay, list = ""] = (seen ?? "").split(":");
  const slugs = seenDay === day ? list.split(",").filter((s) => SLUG_PATTERN.test(s)) : [];
  if (slugs.includes(slug)) return { count: false, value: `${day}:${slugs.join(",")}` };
  const next = [...slugs, slug].slice(-MAX_SEEN);
  return { count: true, value: `${day}:${next.join(",")}` };
}
