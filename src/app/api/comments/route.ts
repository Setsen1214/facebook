import { listRoute } from "@/server/list-route";
import { listComments } from "@/server/services/comments.service";
import { commentsQuerySchema } from "@/server/validators/comments.schema";

// GET /api/comments?postId&parentId?&cursor&limit (spec features M2, AC-M2-06): top-level
// comments with their first 3 replies, or the replies of one comment with parentId.

export async function GET(request: Request) {
  return listRoute("comments", request, commentsQuerySchema, (q, page) => listComments({ ...q, ...page }));
}
