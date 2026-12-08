import { z } from "zod";
import { dmCopy as m } from "@/lib/i18n/copy/dm";

// DM and notification inputs (spec features M2, AC-M2-22, AC-M2-23, AC-M2-17).

const id = z.uuid({ error: () => m.idInvalid });
const DM_IMAGE_PATH = /^([0-9a-f-]{36})\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

export const openConversationSchema = z.object({ userId: id });

/** sendMessage: body or image required; the image lives in the conversation's folder. */
export const sendMessageSchema = z
  .object({
    conversationId: id,
    body: z.string().trim().max(2000, { error: () => m.bodyTooLong }).optional().transform((v) => v || undefined),
    imagePath: z.string().regex(DM_IMAGE_PATH, { error: () => m.imageInvalid }).optional(),
  })
  .refine((v) => v.body || v.imagePath, { error: () => m.bodyRequired, path: ["body"] })
  .refine((v) => !v.imagePath || v.imagePath.startsWith(`${v.conversationId}/`), { error: () => m.imageInvalid, path: ["imagePath"] });

export const markReadSchema = z.object({ conversationId: id });

export const markNotificationsReadSchema = z.object({ ids: z.array(id).max(100).optional() });

/** GET /api/messages. */
export const messagesQuerySchema = z.object({ conversationId: id });

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
