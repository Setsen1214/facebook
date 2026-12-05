import { listRoute } from "@/server/list-route";
import { listNews } from "@/server/services/articles-query.service";
import { newsQuerySchema } from "@/server/validators/news.schema";

// GET /api/news?scope=followed|all&outlet&cursor&limit (spec features M4, AC-M4-05):
// published articles, newest first by published_at only. Default scope: followed outlets.

export async function GET(request: Request) {
  return listRoute("news", request, newsQuerySchema, (q, page) => listNews({ ...q, ...page }));
}
