import type { NextRequest, NextResponse } from "next/server";
import { parseRefSlug, REF_COOKIE, refCookieOptions } from "@/lib/ref";

// `?ref=<slug>` attribution for the proxy (AC-M1-24): a well-formed slug of an existing,
// active source sets a 30-day HttpOnly `ref` cookie; anything else sets nothing.

export type IsActiveSource = (slug: string) => Promise<boolean>;

export async function applyRefCookie(request: NextRequest, response: NextResponse, isActive: IsActiveSource): Promise<void> {
  const slug = parseRefSlug(request.nextUrl.searchParams.get("ref"));
  if (!slug) return;
  if (await isActive(slug)) response.cookies.set(REF_COOKIE, slug, refCookieOptions);
}
