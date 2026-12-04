import { z } from "zod";
import { listRoute } from "@/server/list-route";
import { listNotifications } from "@/server/services/notifications.service";

// GET /api/notifications?cursor&limit (spec features M2, AC-M2-17): own rows, newest first.

export async function GET(request: Request) {
  return listRoute("notifications", request, z.object({}), (_q, page) => listNotifications(page));
}
