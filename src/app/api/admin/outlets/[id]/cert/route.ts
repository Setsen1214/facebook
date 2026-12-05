import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/lib/logger";
import { failFromError, statusFor } from "@/server/http";
import { issueCertUrl } from "@/server/services/admin-outlets.service";

// GET /api/admin/outlets/[id]/cert (staff, AC-M4-01): redirects to a 10-minute signed URL
// of the application's certificate. Each call writes a view_outlet_cert audit row.
// Never cached; the URL is never logged.
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET(_request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const result = await issueCertUrl(id);
    if (result.ok) return NextResponse.redirect(result.data.url, { status: 303, headers: NO_STORE });
    return NextResponse.json(result, { status: statusFor(result), headers: NO_STORE });
  } catch (error) {
    logger.error("api.admin.outlets.cert failed", { errorName: error instanceof Error ? error.name : "unknown" });
    return NextResponse.json(failFromError(error), { status: 500, headers: NO_STORE });
  }
}
