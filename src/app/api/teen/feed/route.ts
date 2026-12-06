import { listRoute } from "@/server/list-route";
import { listTeenFeed } from "@/server/services/teen-posts.service";
import { teenFeedQuerySchema } from "@/server/validators/teen-content.schema";

// GET /api/teen/feed?cursor&limit&groupId (spec features M5, AC-M5-12, AC-M5-21): teen
// posts the caller may see (RLS), newest first, keyset cursor. NOT_FOUND for Main
// accounts and while the flag is off. Never cached.

export async function GET(request: Request) {
  return listRoute("teen-feed", request, teenFeedQuerySchema, (q, page) => listTeenFeed({ ...q, ...page }));
}
