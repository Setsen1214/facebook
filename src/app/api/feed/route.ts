import { z } from "zod";
import { listRoute } from "@/server/list-route";
import { getFeedPage } from "@/server/services/feed.service";

// GET /api/feed?cursor&limit (spec features M2, AC-M2-10, AC-M2-11): followed and own
// posts first, then others, newest first; 15 per page by default.

export async function GET(request: Request) {
  return listRoute("feed", request, z.object({}), (_q, page) => getFeedPage(page));
}
