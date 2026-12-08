import { z } from "zod";
import { authErrors as m } from "@/lib/i18n/copy/auth";
import { currentPasswordField, emailField, newPasswordField } from "@/server/validators/auth.schema";

// Password and email change schemas (spec features M1, AC-M1-11, AC-M1-12).

export const resetPasswordSchema = z
  .object({ password: newPasswordField, confirmPassword: z.string({ error: () => m.passwordMismatch }) })
  .refine((v) => v.password === v.confirmPassword, { error: () => m.passwordMismatch, path: ["confirmPassword"] });

export const changePasswordSchema = z
  .object({ current: currentPasswordField, next: newPasswordField, confirm: z.string({ error: () => m.passwordMismatch }) })
  .refine((v) => v.next === v.confirm, { error: () => m.passwordMismatch, path: ["confirm"] })
  .refine((v) => v.next !== v.current, { error: () => m.passwordSame, path: ["next"] });

export const changeEmailSchema = z.object({ newEmail: emailField, password: currentPasswordField });

/** Delete account and export re-authentication (AC-M1-19, AC-M1-20). */
export const accountPasswordSchema = z.object({ password: currentPasswordField });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ChangeEmailInput = z.infer<typeof changeEmailSchema>;
export type AccountPasswordInput = z.infer<typeof accountPasswordSchema>;
