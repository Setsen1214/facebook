import { z } from "zod";
import { listRoute } from "@/server/list-route";
import { listScamResponses } from "@/server/services/admin-scam.service";

// GET /api/admin/scam/responses?cursor&limit (AC-M3-14, AC-M6-13): open responses and
// appeals for staff at aal2, oldest first. Same cursor contract as every list.

export async function GET(request: Request) {
  return listRoute("admin.scam.responses", request, z.object({}), (_q, page) => listScamResponses(page));
}
