import { z } from "zod";
import { teenForms as m } from "@/lib/i18n/copy/teen-forms";

// Teen posts, comments, groups, messages and staff decisions (spec features M5 actions).

const id = z.uuid({ error: () => m.idInvalid });
const imagePath = z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/, { error: () => m.imagePath });
const optionalId = z.preprocess((v) => (v === "" || v === null ? undefined : v), id.optional());

export const createTeenPostSchema = z.object({
  body: z.string().trim().min(1, { error: () => m.postBody }).max(2000, { error: () => m.postBody }),
  kind: z.enum(["lifestyle", "hobby", "homework"], { error: () => m.postKind }),
  groupId: optionalId,
  imagePaths: z.preprocess((v) => (v === undefined ? [] : typeof v === "string" ? [v] : v), z.array(imagePath).max(4, { error: () => m.imagesMax })),
});

export const createTeenCommentSchema = z.object({
  postId: id,
  body: z.string().trim().min(1, { error: () => m.commentBody }).max(1000, { error: () => m.commentBody }),
});

export const createTeenGroupSchema = z.object({
  name: z.string().trim().min(3, { error: () => m.groupName }).max(60, { error: () => m.groupName }),
  kind: z.enum(["hobby", "homework"], { error: () => m.groupKind }),
  description: z.string().trim().max(500, { error: () => m.description }).optional().transform((v) => v || undefined),
});

export const groupIdSchema = z.object({ groupId: id });
export const postIdSchema = z.object({ postId: id });
export const otherTeenSchema = z.object({ userId: id });

export const sendTeenMessageSchema = z.object({
  conversationId: id,
  body: z.string().trim().min(1, { error: () => m.messageBody }).max(2000, { error: () => m.messageBody }),
});

export const decideTeenContentSchema = z.object({
  type: z.enum(["post", "group", "comment"], { error: () => m.decision }),
  id,
  decision: z.enum(["approve", "reject", "hide"], { error: () => m.decision }),
  reason: z.string().trim().min(3, { error: () => m.reason }).max(500, { error: () => m.reason }),
});

/** GET /api/teen/feed?cursor&limit&groupId (cursor and limit go through list-route). */
export const teenFeedQuerySchema = z.object({ groupId: optionalId });

export type CreateTeenPostInput = z.output<typeof createTeenPostSchema>;
export type CreateTeenCommentInput = z.output<typeof createTeenCommentSchema>;
export type CreateTeenGroupInput = z.output<typeof createTeenGroupSchema>;
export type SendTeenMessageInput = z.output<typeof sendTeenMessageSchema>;
export type DecideTeenContentInput = z.output<typeof decideTeenContentSchema>;
