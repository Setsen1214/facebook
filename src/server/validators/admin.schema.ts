import { z } from "zod";
import { mfaCopy } from "@/lib/i18n/copy/mfa";
import { currentPasswordField, emailField } from "./auth.schema";

// Admin login and TOTP inputs (spec features M1 adminLogin, AC-M1-14, AC-M1-15).

export const adminLoginSchema = z.object({ email: emailField, password: currentPasswordField });

export const mfaCodeSchema = z.object({
  code: z.string({ error: () => mfaCopy.codeInvalid }).trim().regex(/^\d{6}$/, { error: () => mfaCopy.codeInvalid }),
});

export const mfaEnrollVerifySchema = mfaCodeSchema.extend({ factorId: z.uuid({ error: () => mfaCopy.codeInvalid }) });

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type MfaCodeInput = z.infer<typeof mfaCodeSchema>;
export type MfaEnrollVerifyInput = z.infer<typeof mfaEnrollVerifySchema>;
