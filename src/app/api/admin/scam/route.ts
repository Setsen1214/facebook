import { z } from "zod";
import { listRoute } from "@/server/list-route";
import { listScamQueue } from "@/server/services/admin-scam.service";

// GET /api/admin/scam?cursor&limit (AC-M3-13, AC-M6-13): open scam reports for staff at
// aal2, oldest first, with short signed evidence URLs. Same cursor contract as every list.

export async function GET(request: Request) {
  return listRoute("admin.scam", request, z.object({}), (_q, page) => listScamQueue(page));
}
