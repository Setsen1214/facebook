import { z } from "zod";
import { listRoute } from "@/server/list-route";
import { listUserPosts } from "@/server/services/user-posts.service";
import { idField } from "@/server/validators/posts.schema";

// GET /api/posts?authorId&cursor&limit (spec features M2 /u/[handle] posts tab): one
// author's visible posts, newest first; 15 per page by default.
const query = z.object({ authorId: idField });

export async function GET(request: Request) {
  return listRoute("posts", request, query, (q, page) => listUserPosts({ ...q, ...page }));
}
