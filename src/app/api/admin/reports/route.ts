import { z } from "zod";
import { listRoute } from "@/server/list-route";
import { listReportQueue } from "@/server/services/admin-reports.service";

// GET /api/admin/reports?cursor&limit (AC-M2-19, AC-M2-20, AC-M2-32): open reports for
// staff at aal2, urgent first then oldest. Same cursor contract as every list.

export async function GET(request: Request) {
  return listRoute("admin.reports", request, z.object({}), (_q, page) => listReportQueue(page));
}
