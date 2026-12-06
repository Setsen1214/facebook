import { z } from "zod";
import { listRoute } from "@/server/list-route";
import { listQueue } from "@/server/services/admin-verification.service";

// GET /api/admin/verification?cursor&limit (AC-M1-43, AC-M6-13): pending ID requests for
// staff at aal2, oldest first. Same cursor contract as every list.

export async function GET(request: Request) {
  return listRoute("admin.verification", request, z.object({}), (_q, page) => listQueue(page));
}
