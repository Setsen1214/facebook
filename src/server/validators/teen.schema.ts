import { z } from "zod";
import { teenForms as m } from "@/lib/i18n/copy/teen-forms";
import { isParentToken } from "@/lib/parent-token";

// Teen profile, friends, settings and parent-link inputs (spec features M5 actions).
// Content inputs (posts, comments, groups, messages, staff decisions) are in teen-content.schema.ts.

const flag = z.preprocess((v) => (v === undefined || v === null || v === "" ? undefined : v === true || v === "true" || v === "on"), z.boolean().optional());

export const inviteParentSchema = z.object({
  parentEmail: z.string().trim().toLowerCase().pipe(z.email({ error: () => m.emailInvalid })),
});

export const parentTokenSchema = z.object({
  token: z.string().refine(isParentToken, { error: () => m.tokenInvalid }),
});

export const respondParentLinkSchema = parentTokenSchema.extend({
  accept: z.preprocess((v) => v === true || v === "true", z.boolean()),
  attestBirthdate: z.preprocess((v) => v === true || v === "true" || v === "on", z.boolean()),
  consent: z.preprocess((v) => v === true || v === "true" || v === "on", z.boolean()),
}).refine((v) => !v.accept || v.attestBirthdate, { error: () => m.attestRequired, path: ["attestBirthdate"] })
  .refine((v) => !v.accept || v.consent, { error: () => m.consentRequired, path: ["consent"] });

export const linkIdSchema = z.object({ linkId: z.uuid({ error: () => m.idInvalid }) });

const hobbies = z.preprocess(
  (v) => (typeof v === "string" ? v.split(",") : v),
  z.array(z.string().trim().min(1, { error: () => m.hobby }).max(40, { error: () => m.hobby })).max(10, { error: () => m.hobbiesMax }),
);

export const updateTeenProfileSchema = z.object({
  displayName: z.string().trim().min(1, { error: () => m.displayName }).max(50, { error: () => m.displayName }),
  avatarPath: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/, { error: () => m.imagePath }).optional(),
  hobbies: z.preprocess((v) => (Array.isArray(v) ? v.filter((h) => String(h).trim() !== "") : v), hobbies),
});

export const requestFriendSchema = z.union([
  z.object({ handleCode: z.string().trim().toUpperCase().regex(/^[A-HJ-NP-Z2-9]{8}$/, { error: () => m.handleCode }) }),
  z.object({ userId: z.uuid({ error: () => m.idInvalid }) }),
]);

export const respondFriendSchema = z.object({
  id: z.uuid({ error: () => m.idInvalid }),
  accept: z.preprocess((v) => v === true || v === "true", z.boolean()),
});

export const removeFriendSchema = z.object({
  userId: z.uuid({ error: () => m.idInvalid }),
  teenId: z.uuid({ error: () => m.idInvalid }).optional(),
});

export const updateTeenSettingsSchema = z.object({
  teenId: z.uuid({ error: () => m.idInvalid }),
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
