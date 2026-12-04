import { listRoute } from "@/server/list-route";
import { search } from "@/server/services/search.service";
import { searchQuerySchema } from "@/server/validators/search.schema";

// GET /api/search?q&type&kind?&cursor&limit (spec features M2, AC-M2-05, AC-M2-13):
// people, posts or businesses; q 2-80 characters; '#tag' matches hashtags.

export async function GET(request: Request) {
  return listRoute("search", request, searchQuerySchema, (q, page) => search({ ...q, ...page }));
}
