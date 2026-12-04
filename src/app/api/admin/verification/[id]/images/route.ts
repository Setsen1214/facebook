import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/lib/logger";
import { failFromError, statusFor } from "@/server/http";
import { issueImageUrls } from "@/server/services/admin-verification.service";

// GET /api/admin/verification/[id]/images (staff, AC-M1-33): two 5-minute signed URLs.
// Each call writes a view_id_images audit row. Never cached, URLs never logged.
export async function GET(_request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const result = await issueImageUrls(id);
    return NextResponse.json(result, { status: statusFor(result), headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    logger.error("api.admin.verification.images failed", { errorName: error instanceof Error ? error.name : "unknown" });
    return NextResponse.json(failFromError(error), { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
