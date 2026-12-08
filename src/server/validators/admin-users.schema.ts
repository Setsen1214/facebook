import { z } from "zod";
import { adminUsersCopy as m } from "@/lib/i18n/copy/admin-users";

// Admin user management inputs (spec features M2 setUserRole, suspendUser, banUser,
// unbanUser, AC-M2-29). Reasons are shown to the user; audit rows keep only the code.

export const SANCTION_REASON_CODES = ["spam", "harassment", "scam", "impersonation", "minor_safety", "hate", "ban_evasion", "other"] as const;

const userId = z.uuid({ error: () => m.idInvalid });
const reason = z.string({ error: () => m.reasonRequired }).trim().min(1, { error: () => m.reasonRequired }).max(500, { error: () => m.reasonRequired });
// <input type="datetime-local"> gives "YYYY-MM-DDTHH:mm" in Asia/Ulaanbaatar (UTC+8).
const endsAt = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? `${v}:00+08:00` : v;
    const t = Date.parse(iso);
    if (Number.isNaN(t) || t <= Date.now()) {
      ctx.addIssue({ code: "custom", message: m.endsAtInvalid });
      return z.NEVER;
    }
    return new Date(t).toISOString();
  });

export const userSearchSchema = z.object({
  q: z.string({ error: () => m.queryInvalid }).trim().min(2, { error: () => m.queryInvalid }).max(80, { error: () => m.queryInvalid }),
});

export const setRoleSchema = z.object({ userId, role: z.enum(["user", "moderator", "admin"], { error: () => m.roleInvalid }) });

export const sanctionSchema = z
  .object({
    userId,
    kind: z.enum(["suspend", "ban"], { error: () => m.idInvalid }),
    reasonCode: z.enum(SANCTION_REASON_CODES).default("other"),
    reason,
    endsAt,
  })
  .refine((d) => d.kind === "suspend" || d.endsAt === null, { error: () => m.endsAtInvalid, path: ["endsAt"] });

export const unbanSchema = z.object({ userId, reason });

export type SetRoleInput = z.infer<typeof setRoleSchema>;
export type SanctionInput = z.infer<typeof sanctionSchema>;
export type UnbanInput = z.infer<typeof unbanSchema>;
