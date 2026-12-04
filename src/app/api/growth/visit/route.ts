import type { NextRequest } from "next/server";
import { getEnv } from "@/config/env";
import { clientIp } from "@/lib/hmac";
import { logger } from "@/lib/logger";
import { isAllowedOrigin } from "@/lib/origin";
import { SEEN_COOKIE, seenCookieOptions } from "@/lib/ref";
import { fail, failFromError, ok, toResponse } from "@/server/http";
import { recordVisit } from "@/server/services/growth.service";
import { visitSchema } from "@/server/validators/growth.schema";

// POST /api/growth/visit { source } (AC-M1-25): counts a source visit once per browser per
// source per day. Same-origin only (Origin must equal SITE_URL).
export async function POST(request: NextRequest) {
  try {
    if (!isAllowedOrigin(request.headers.get("origin"), getEnv().SITE_URL)) return toResponse(fail("FORBIDDEN"));
    const body: unknown = await request.json().catch(() => null);
    const parsed = visitSchema.safeParse(body);
    if (!parsed.success) return toResponse(fail("VALIDATION"));
    const ip = clientIp(request.headers.get("x-forwarded-for"));
    const result = await recordVisit(parsed.data.source, request.cookies.get(SEEN_COOKIE)?.value, ip);
    if (!result.ok) return toResponse(result);
    const response = toResponse(ok({}));
    response.cookies.set(SEEN_COOKIE, result.data.seenCookie, seenCookieOptions);
    return response;
  } catch (error) {
    logger.error("api.growth.visit failed", { errorName: error instanceof Error ? error.name : "unknown" });
    return toResponse(failFromError(error));
  }
}
