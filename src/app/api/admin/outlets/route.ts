import { z } from "zod";
import { listRoute } from "@/server/list-route";
import { listOutletQueue } from "@/server/services/admin-outlets.service";

// GET /api/admin/outlets?cursor&limit (AC-M4-11, AC-M6-13): pending outlet applications
// for staff at aal2, oldest first. Same cursor contract as every list.

export async function GET(request: Request) {
  return listRoute("admin.outlets", request, z.object({}), (_q, page) => listOutletQueue(page));
}
