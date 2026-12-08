import { z } from "zod";
import { profileCopy as m } from "@/lib/i18n/copy/profile";
import { displayNameField } from "./auth.schema";

// updateProfile (spec features M2, AC-M2-01). Avatar: avatars/<uid>/<uuid>.<ext>; the
// service checks the uid part.

export const AVATAR_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

const optionalText = (max: number, message: () => string) =>
  z.string({ error: message }).trim().max(max, { error: message }).transform((v) => (v === "" ? null : v));

export const updateProfileSchema = z.object({
  displayName: displayNameField,
  bio: optionalText(300, () => m.bioTooLong).nullable().default(null),
  city: optionalText(60, () => m.cityTooLong).nullable().default(null),
  avatarPath: z.string().regex(AVATAR_PATH, { error: () => m.avatarInvalid }).nullable().optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
