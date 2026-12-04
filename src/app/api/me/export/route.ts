import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/lib/logger";
import { REAUTH_COOKIE } from "@/lib/reauth";
import { failFromError, toResponse } from "@/server/http";
import { exportMyData } from "@/server/services/export.service";

// GET /api/me/export (AC-M1-19): JSON attachment of the signed-in user's data.
export async function GET(request: NextRequest) {
  try {
    const result = await exportMyData({
      reauthToken: request.cookies.get(REAUTH_COOKIE)?.value,
      nowSec: Date.now() / 1000,
    });
    if (!result.ok) return toResponse(result);
    const day = result.data.exportedAt.slice(0, 10);
    return new NextResponse(JSON.stringify(result.data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="my-data-${day}.json"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    logger.error("api.me.export failed", { errorName: error instanceof Error ? error.name : "unknown" });
    return toResponse(failFromError(error));
  }
}
