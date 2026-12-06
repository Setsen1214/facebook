import { z } from "zod";
import { reportsCopy as m } from "@/lib/i18n/mn/reports";

// Report inputs (spec features M2 createReport/decideReport, AC-M2-19, AC-M2-21).

export const REPORT_TARGETS = ["post", "comment", "profile", "business", "message", "article", "note", "teen_post", "teen_group"] as const;
export const REPORT_REASONS = ["spam", "harassment", "scam", "impersonation", "minor_safety", "hate", "other"] as const;

export const createReportSchema = z.object({
  targetType: z.enum(REPORT_TARGETS, { message: m.targetInvalid }),
  targetId: z.uuid({ message: m.targetInvalid }),
  reason: z.enum(REPORT_REASONS, { message: m.reasonRequired }),
  note: z.string().trim().max(1000, { message: m.noteTooLong }).optional().transform((v) => v || undefined),
});

/** Staff decision; a content action is allowed only when upholding. */
export const decideReportSchema = z
  .object({
    id: z.uuid({ message: m.targetInvalid }),
    decision: z.enum(["uphold", "dismiss"], { message: m.decisionInvalid }),
    reason: z.string({ message: m.decisionReasonRequired }).trim().min(1, { message: m.decisionReasonRequired }).max(500, { message: m.decisionReasonRequired }),
    contentAction: z.enum(["hide", "remove"]).optional(),
  })
  .refine((d) => !d.contentAction || d.decision === "uphold", { message: m.decisionInvalid, path: ["contentAction"] });

export type CreateReportInput = z.infer<typeof createReportSchema>;
export type DecideReportInput = z.infer<typeof decideReportSchema>;
