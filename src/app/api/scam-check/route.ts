import { clientIp } from "@/lib/hmac";
import { logger } from "@/lib/logger";
import { fail, failFromError, toResponse } from "@/server/http";
import { checkScam } from "@/server/services/scam.service";
import { fieldsFrom } from "@/server/validators/auth.schema";
import { scamCheckQuerySchema } from "@/server/validators/scam.schema";

// GET /api/scam-check?q= (spec features M3, AC-M3-11, AC-M3-12, AC-M3-17): public (anon
// allowed), 30 requests per minute per IP hash, upheld entries only with the disclaimer.
// The query may be a phone number: it is never logged and the response is never cached.

export async function GET(request: Request) {
  let result;
  try {
    const parsed = scamCheckQuerySchema.safeParse({ q: new URL(request.url).searchParams.get("q") ?? "" });
    result = parsed.success
      ? await checkScam(parsed.data.q, clientIp(request.headers.get("x-forwarded-for")))
      : fail("VALIDATION", { fields: fieldsFrom(parsed.error) });
  } catch (error) {
    logger.error("api.scam-check failed", { errorName: error instanceof Error ? error.name : "unknown" });
    result = failFromError(error);
  }
  const response = toResponse(result);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
