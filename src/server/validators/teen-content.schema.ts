import { z } from "zod";
import { teenForms as m } from "@/lib/i18n/mn/teen-forms";

// Teen posts, comments, groups, messages and staff decisions (spec features M5 actions).

const id = z.uuid({ message: m.idInvalid });
const imagePath = z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/, { message: m.imagePath });
const optionalId = z.preprocess((v) => (v === "" || v === null ? undefined : v), id.optional());

export const createTeenPostSchema = z.object({
  body: z.string().trim().min(1, { message: m.postBody }).max(2000, { message: m.postBody }),
  kind: z.enum(["lifestyle", "hobby", "homework"], { message: m.postKind }),
  groupId: optionalId,
  imagePaths: z.preprocess((v) => (v === undefined ? [] : typeof v === "string" ? [v] : v), z.array(imagePath).max(4, { message: m.imagesMax })),
});

export const createTeenCommentSchema = z.object({
  postId: id,
  body: z.string().trim().min(1, { message: m.commentBody }).max(1000, { message: m.commentBody }),
});

export const createTeenGroupSchema = z.object({
  name: z.string().trim().min(3, { message: m.groupName }).max(60, { message: m.groupName }),
  kind: z.enum(["hobby", "homework"], { message: m.groupKind }),
  description: z.string().trim().max(500, { message: m.description }).optional().transform((v) => v || undefined),
});

export const groupIdSchema = z.object({ groupId: id });
export const postIdSchema = z.object({ postId: id });
export const otherTeenSchema = z.object({ userId: id });

export const sendTeenMessageSchema = z.object({
  conversationId: id,
  body: z.string().trim().min(1, { message: m.messageBody }).max(2000, { message: m.messageBody }),
});

export const decideTeenContentSchema = z.object({
  type: z.enum(["post", "group", "comment"], { message: m.decision }),
  id,
  decision: z.enum(["approve", "reject", "hide"], { message: m.decision }),
  reason: z.string().trim().min(3, { message: m.reason }).max(500, { message: m.reason }),
});

/** GET /api/teen/feed?cursor&limit&groupId (cursor and limit go through list-route). */
export const teenFeedQuerySchema = z.object({ groupId: optionalId });

export type CreateTeenPostInput = z.output<typeof createTeenPostSchema>;
export type CreateTeenCommentInput = z.output<typeof createTeenCommentSchema>;
export type CreateTeenGroupInput = z.output<typeof createTeenGroupSchema>;
export type SendTeenMessageInput = z.output<typeof sendTeenMessageSchema>;
export type DecideTeenContentInput = z.output<typeof decideTeenContentSchema>;
