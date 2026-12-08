import { z } from "zod";
import { isFutureDate, parseIsoDate } from "@/lib/age";
import { authErrors as m } from "@/lib/i18n/copy/auth";
import { hasDigit, hasLetter, PASSWORD_MAX, PASSWORD_MIN, passwordBytes } from "@/lib/password-strength";
import type { FieldErrors } from "@/types/api";

// Auth input schemas (spec features M1 Server Actions, AC-M1-02, AC-X-07).
// Inputs may come from FormData (strings, checkbox "on") or plain objects.

const isChecked = (v: unknown) => v === true || v === "on" || v === "true";

/** Required checkbox: must be ticked. */
export const requiredCheckbox = z.preprocess(isChecked, z.literal(true, { error: () => m.consentRequired }));
/** Optional checkbox: ticked or not. */
export const optionalCheckbox = z.preprocess(isChecked, z.boolean());

export const emailField = z
  .string({ error: () => m.emailInvalid })
  .trim()
  .toLowerCase()
  .max(254, { error: () => m.emailInvalid })
  .pipe(z.email({ error: () => m.emailInvalid }));

/** A new password: 8+ characters, at most 72 UTF-8 bytes, at least one letter and one number. */
export const newPasswordField = z
  .string({ error: () => m.required })
  .min(PASSWORD_MIN, { error: () => m.passwordShort })
  .refine((v) => passwordBytes(v) <= PASSWORD_MAX, { error: () => m.passwordLong })
  .refine(hasLetter, { error: () => m.passwordLetter })
  .refine(hasDigit, { error: () => m.passwordDigit });

/** An existing password (login, re-auth): never reveals the rules. */
export const currentPasswordField = z.string({ error: () => m.required }).min(1, { error: () => m.required }).max(PASSWORD_MAX * 4);

/** Real name or pseudonym, 2-40 characters after trimming (AC-X-07). */
export const displayNameField = z
  .string({ error: () => m.displayNameLength })
  .trim()
  .min(2, { error: () => m.displayNameLength })
  .max(40, { error: () => m.displayNameLength });

export const birthdateField = z
  .string({ error: () => m.birthdateInvalid })
  .refine((v) => parseIsoDate(v) !== null && !isFutureDate(v) && v >= "1900-01-01", {
    error: () => m.birthdateInvalid,
  });

export const registerSchema = z
  .object({
    email: emailField,
    password: newPasswordField,
    confirmPassword: z.string({ error: () => m.passwordMismatch }),
    displayName: displayNameField,
    birthdate: birthdateField,
    consents: z.object({
      terms: requiredCheckbox,
      privacy: requiredCheckbox,
      crossBorder: requiredCheckbox,
    }),
  })
  .refine((v) => v.password === v.confirmPassword, { error: () => m.passwordMismatch, path: ["confirmPassword"] });

export const loginSchema = z.object({
  email: emailField,
  password: currentPasswordField,
  remember: optionalCheckbox.default(false),
});

/** requestPasswordReset and resendVerification. */
export const emailOnlySchema = z.object({ email: emailField });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type EmailOnlyInput = z.infer<typeof emailOnlySchema>;

/** Zod issues to `{ "path.to.field": firstMessage }` for `fail("VALIDATION", { fields })`. */
export function fieldsFrom(error: z.ZodError): FieldErrors {
  const fields: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "_form";
    fields[key] ??= issue.message;
  }
  return fields;
}
