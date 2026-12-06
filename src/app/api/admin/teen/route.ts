import { z } from "zod";
import { listRoute } from "@/server/list-route";
import { listTeenQueue } from "@/server/services/admin-teen.service";

// GET /api/admin/teen?cursor&limit (AC-M5-12, AC-M6-13): pending teen posts and groups for
// staff at aal2, reported first, then oldest. Same cursor contract as every list.

export async function GET(request: Request) {
  return listRoute("admin.teen", request, z.object({}), (_q, page) => listTeenQueue(page));
}
