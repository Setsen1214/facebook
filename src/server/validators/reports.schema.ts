import { z } from "zod";
import { reportsCopy as m } from "@/lib/i18n/copy/reports";

// Report inputs (spec features M2 createReport/decideReport, AC-M2-19, AC-M2-21).

export const REPORT_TARGETS = ["post", "comment", "profile", "business", "message", "article", "note", "teen_post", "teen_group"] as const;
export const REPORT_REASONS = ["spam", "harassment", "scam", "impersonation", "minor_safety", "hate", "other"] as const;

export const createReportSchema = z.object({
  targetType: z.enum(REPORT_TARGETS, { error: () => m.targetInvalid }),
  targetId: z.uuid({ error: () => m.targetInvalid }),
  reason: z.enum(REPORT_REASONS, { error: () => m.reasonRequired }),
  note: z.string().trim().max(1000, { error: () => m.noteTooLong }).optional().transform((v) => v || undefined),
});

/** Staff decision; a content action is allowed only when upholding. */
export const decideReportSchema = z
  .object({
    id: z.uuid({ error: () => m.targetInvalid }),
    decision: z.enum(["uphold", "dismiss"], { error: () => m.decisionInvalid }),
    reason: z.string({ error: () => m.decisionReasonRequired }).trim().min(1, { error: () => m.decisionReasonRequired }).max(500, { error: () => m.decisionReasonRequired }),
    contentAction: z.enum(["hide", "remove"]).optional(),
  })
  .refine((d) => !d.contentAction || d.decision === "uphold", { error: () => m.decisionInvalid, path: ["contentAction"] });

export type CreateReportInput = z.infer<typeof createReportSchema>;
export type DecideReportInput = z.infer<typeof decideReportSchema>;
