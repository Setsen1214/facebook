import { z } from "zod";
import { feedCopy as m } from "@/lib/i18n/copy/feed";

// Post inputs (spec features M2 createPost/editPost/deletePost, AC-M2-04, AC-M2-05, AC-M2-08).
// Image paths are media-public objects of the caller; the service checks the uid part.

export const POST_BODY_MAX = 2000;
export const POST_IMAGES_MAX = 4;
export const POST_KINDS = ["post", "supplier", "partner", "employee"] as const;
export const POST_IMAGE_PATH = /^posts\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

export const idField = z.uuid({ error: () => m.idInvalid });
const bodyField = z.string({ error: () => m.bodyRequired }).trim().max(POST_BODY_MAX, { error: () => m.bodyTooLong });

export const createPostSchema = z
  .object({
    body: bodyField.default(""),
    imagePaths: z
      .array(z.string().regex(POST_IMAGE_PATH, { error: () => m.imageInvalid }))
      .max(POST_IMAGES_MAX, { error: () => m.tooManyImages })
      .refine((a) => new Set(a).size === a.length, { error: () => m.imageInvalid })
      .default([]),
    kind: z.enum(POST_KINDS, { error: () => m.kindInvalid }).default("post"),
    businessId: idField.optional(),
    repostOf: idField.optional(),
  })
  .refine((p) => p.body.length > 0 || p.imagePaths.length > 0 || p.repostOf, { error: () => m.bodyRequired, path: ["body"] });

export const editPostSchema = z.object({
  id: idField,
  body: bodyField.min(1, { error: () => m.bodyRequired }),
});

export const deletePostSchema = z.object({ id: idField });

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type EditPostInput = z.infer<typeof editPostSchema>;
