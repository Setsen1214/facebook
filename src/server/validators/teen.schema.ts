import { z } from "zod";
import { teenForms as m } from "@/lib/i18n/mn/teen-forms";
import { isParentToken } from "@/lib/parent-token";

// Teen profile, friends, settings and parent-link inputs (spec features M5 actions).
// Content inputs (posts, comments, groups, messages, staff decisions) are in teen-content.schema.ts.

const flag = z.preprocess((v) => (v === undefined || v === null || v === "" ? undefined : v === true || v === "true" || v === "on"), z.boolean().optional());

export const inviteParentSchema = z.object({
  parentEmail: z.string().trim().toLowerCase().pipe(z.email({ message: m.emailInvalid })),
});

export const parentTokenSchema = z.object({
  token: z.string().refine(isParentToken, { message: m.tokenInvalid }),
});

export const respondParentLinkSchema = parentTokenSchema.extend({
  accept: z.preprocess((v) => v === true || v === "true", z.boolean()),
  attestBirthdate: z.preprocess((v) => v === true || v === "true" || v === "on", z.boolean()),
  consent: z.preprocess((v) => v === true || v === "true" || v === "on", z.boolean()),
}).refine((v) => !v.accept || v.attestBirthdate, { message: m.attestRequired, path: ["attestBirthdate"] })
  .refine((v) => !v.accept || v.consent, { message: m.consentRequired, path: ["consent"] });

export const linkIdSchema = z.object({ linkId: z.uuid({ message: m.idInvalid }) });

const hobbies = z.preprocess(
  (v) => (typeof v === "string" ? v.split(",") : v),
  z.array(z.string().trim().min(1, { message: m.hobby }).max(40, { message: m.hobby })).max(10, { message: m.hobbiesMax }),
);

export const updateTeenProfileSchema = z.object({
  displayName: z.string().trim().min(1, { message: m.displayName }).max(50, { message: m.displayName }),
  avatarPath: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/, { message: m.imagePath }).optional(),
  hobbies: z.preprocess((v) => (Array.isArray(v) ? v.filter((h) => String(h).trim() !== "") : v), hobbies),
});

export const requestFriendSchema = z.union([
  z.object({ handleCode: z.string().trim().toUpperCase().regex(/^[A-HJ-NP-Z2-9]{8}$/, { message: m.handleCode }) }),
  z.object({ userId: z.uuid({ message: m.idInvalid }) }),
]);

export const respondFriendSchema = z.object({
  id: z.uuid({ message: m.idInvalid }),
  accept: z.preprocess((v) => v === true || v === "true", z.boolean()),
});

export const removeFriendSchema = z.object({
  userId: z.uuid({ message: m.idInvalid }),
  teenId: z.uuid({ message: m.idInvalid }).optional(),
});

export const updateTeenSettingsSchema = z.object({
  teenId: z.uuid({ message: m.idInvalid }),
  friendRequestsAllowed: flag,
  groupJoinAllowed: flag,
  dmAllowed: flag,
});

export type InviteParentInput = z.output<typeof inviteParentSchema>;
export type RespondParentLinkInput = z.output<typeof respondParentLinkSchema>;
export type UpdateTeenProfileInput = z.output<typeof updateTeenProfileSchema>;
export type RequestFriendInput = z.output<typeof requestFriendSchema>;
export type RemoveFriendInput = z.output<typeof removeFriendSchema>;
export type UpdateTeenSettingsInput = z.output<typeof updateTeenSettingsSchema>;
