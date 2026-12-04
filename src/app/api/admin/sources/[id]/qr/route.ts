import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/lib/logger";
import { failFromError, toResponse } from "@/server/http";
import { sourceQrPng } from "@/server/services/admin-sources.service";

// GET /api/admin/sources/[id]/qr (admin, AC-M1-27): PNG download. The proxy admin gate runs
// first; the service checks the role again.
export async function GET(_request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const result = await sourceQrPng(id);
    if (!result.ok) return toResponse(result);
    return new NextResponse(new Uint8Array(result.data.png), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="qr-${result.data.slug}.png"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    logger.error("api.admin.sources.qr failed", { errorName: error instanceof Error ? error.name : "unknown" });
    return toResponse(failFromError(error));
  }
}
