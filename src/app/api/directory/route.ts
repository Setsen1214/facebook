import { listRoute } from "@/server/list-route";
import { listDirectory } from "@/server/services/directory.service";
import { directoryQuerySchema } from "@/server/validators/business.schema";

// GET /api/directory?category?&city?&cursor&limit (spec features M2, AC-M2-18): visible
// businesses, filters combined with AND, newest first.

export async function GET(request: Request) {
  return listRoute("directory", request, directoryQuerySchema, (q, page) => listDirectory({ ...q, ...page }));
}
