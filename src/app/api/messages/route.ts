import { listRoute } from "@/server/list-route";
import { conversationAccess } from "@/server/services/conversation-access.service";
import { listMessages } from "@/server/services/messages.service";
import { messagesQuerySchema } from "@/server/validators/messages.schema";

// GET /api/messages?conversationId&cursor&limit (spec features M2, AC-M2-23, AC-M2-24):
// newest first; participants only (RLS), nothing while a block exists. A non-participant,
// such as a parent on their teen's conversation, gets FORBIDDEN (AC-M5-15).

export async function GET(request: Request) {
  return listRoute("messages", request, messagesQuerySchema, async (q, page) => {
    const access = await conversationAccess(q.conversationId);
    return access.ok ? listMessages({ ...q, ...page }) : access;
  });
}
