import { z } from "zod";
import { sourcesCopy } from "@/lib/i18n/copy/growth";
import { SLUG_PATTERN } from "@/lib/ref";
import { emailField, requiredCheckbox } from "./auth.schema";

// Growth inputs (spec features M1 submitWaitlist, createSource, /api/growth/visit).

export const slugField = z.string({ error: () => sourcesCopy.slugInvalid }).trim().regex(SLUG_PATTERN, { error: () => sourcesCopy.slugInvalid });

export const waitlistSchema = z.object({ email: emailField, consent: requiredCheckbox });

export const sourceSchema = z.object({
  slug: slugField,
  label: z.string({ error: () => sourcesCopy.labelInvalid }).trim().min(1, { error: () => sourcesCopy.labelInvalid }).max(80, { error: () => sourcesCopy.labelInvalid }),
  kind: z.enum(["qr", "campaign", "invite"]).default("qr"),
});

export const visitSchema = z.object({ source: slugField });

export type WaitlistInput = z.infer<typeof waitlistSchema>;
export type SourceInput = z.infer<typeof sourceSchema>;
