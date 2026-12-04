"use server";

import { runAction } from "@/server/actions/run-action";
import * as convs from "@/server/services/conversations.service";
import * as svc from "@/server/services/messages.service";
import { markReadSchema, openConversationSchema, sendMessageSchema } from "@/server/validators/messages.schema";
import type { ApiResult } from "@/types/api";
import type { Message } from "@/types/message";

// DM adapters (spec features M2, AC-M2-22, AC-M2-23, AC-M2-26, AC-M2-27). Open and send
// need a verified user; send is limited to 30 per minute. Message bodies are never logged.

export async function openConversation(input: unknown): Promise<ApiResult<{ conversationId: string }>> {
  return runAction("openConversation", openConversationSchema, input, (data) => convs.openConversation(data.userId));
}

export async function sendMessage(input: unknown): Promise<ApiResult<Message>> {
  return runAction("sendMessage", sendMessageSchema, input, (data) => svc.sendMessage(data));
}

export async function markRead(input: unknown): Promise<ApiResult<{ updated: number }>> {
  return runAction("markRead", markReadSchema, input, (data) => svc.markRead(data.conversationId));
}
