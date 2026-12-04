import { listRoute } from "@/server/list-route";
import { listMessages } from "@/server/services/messages.service";
import { messagesQuerySchema } from "@/server/validators/messages.schema";

// GET /api/messages?conversationId&cursor&limit (spec features M2, AC-M2-23, AC-M2-24):
// newest first; participants only (RLS), nothing while a block exists.

export async function GET(request: Request) {
  return listRoute("messages", request, messagesQuerySchema, (q, page) => listMessages({ ...q, ...page }));
}
