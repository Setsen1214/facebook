import { z } from "zod";
import { listRoute } from "@/server/list-route";
import { listApprovedOutlets } from "@/server/services/admin-outlets.service";

// GET /api/admin/outlets/approved?cursor&limit (AC-M4-11, AC-M6-13): approved outlets for
// staff at aal2 (to suspend), oldest first. Same cursor contract as every list.

export async function GET(request: Request) {
  return listRoute("admin.outlets.approved", request, z.object({}), (_q, page) => listApprovedOutlets(page));
}
