import { listRoute } from "@/server/list-route";
import { listListings } from "@/server/services/listings-query.service";
import { listingsQuerySchema } from "@/server/validators/market.schema";

// GET /api/listings?q&category&city&minPrice&maxPrice&condition&sort&cursor&limit (spec
// features M3, AC-M3-03): active listings, every filter combined with AND, keyset paged.

export async function GET(request: Request) {
  return listRoute("listings", request, listingsQuerySchema, (q, page) => listListings({ ...q, ...page }));
}
