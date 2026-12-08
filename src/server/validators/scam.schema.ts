import { z } from "zod";
import { scamCopy } from "@/lib/i18n/copy/scam";
import { normalizePhone } from "@/lib/phone";
import { handleFromProfileUrl, normalizeHandle } from "@/lib/scam-query";

// Scam report, response and staff decision inputs (spec features M3, AC-M3-09..14).
// The subject is parsed here: a phone stays only in memory until the service HMACs it.
const m = scamCopy.errors;
export const SCAM_TYPES = ["fake_listing", "non_delivery", "fake_payment", "impersonation", "other"] as const;
export const SUBJECT_KINDS = ["username", "phone", "profile"] as const;
const EVIDENCE = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

const id = z.uuid({ error: () => m.idInvalid });
const reason = z.string({ error: () => m.reasonRequired }).trim().min(1, { error: () => m.reasonRequired }).max(500, { error: () => m.reasonRequired });
const jsonArray = (v: unknown) => {
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return v; }
};
const checked = z.preprocess((v) => v === true || v === "true" || v === "on", z.literal(true, { error: () => m.consentRequired }));

export const submitScamReportSchema = z.object({
  reportId: id,
  subjectKind: z.enum(SUBJECT_KINDS, { error: () => m.subjectInvalid }),
  subject: z.string({ error: () => m.subjectInvalid }).trim().min(1, { error: () => m.subjectInvalid }).max(200, { error: () => m.subjectInvalid }),
  scamType: z.enum(SCAM_TYPES, { error: () => m.typeInvalid }),
  description: z.string({ error: () => m.descriptionInvalid }).trim().min(20, { error: () => m.descriptionInvalid }).max(2000, { error: () => m.descriptionInvalid }),
  evidencePaths: z.preprocess(jsonArray, z.array(z.string().regex(EVIDENCE, { error: () => m.evidenceRequired }), { error: () => m.evidenceRequired })
    .min(1, { error: () => m.evidenceRequired }).max(5, { error: () => m.evidenceRequired })),
  consent: checked,
}).transform((v, ctx) => {
  if (v.evidencePaths.some((p) => !p.startsWith(`${v.reportId}/`)) || new Set(v.evidencePaths).size !== v.evidencePaths.length) {
    ctx.addIssue({ code: "custom", path: ["evidencePaths"], message: m.evidenceRequired });
    return z.NEVER;
  }
  const subject = v.subjectKind === "phone" ? normalizePhone(v.subject)
    : v.subjectKind === "profile" ? handleFromProfileUrl(v.subject) ?? normalizeHandle(v.subject) : normalizeHandle(v.subject);
  if (!subject) {
    ctx.addIssue({ code: "custom", path: ["subject"], message: v.subjectKind === "phone" ? m.phoneInvalid : m.subjectInvalid });
    return z.NEVER;
  }
  return { ...v, subject };
});

export const respondScamSchema = z.object({
  reportId: id,
  kind: z.enum(["response", "appeal"], { error: () => m.bodyInvalid }),
  body: z.string({ error: () => m.bodyInvalid }).trim().min(10, { error: () => m.bodyInvalid }).max(2000, { error: () => m.bodyInvalid }),
});

export const decideScamReportSchema = z.object({ id, decision: z.enum(["uphold", "dismiss"]), reason });
export const decideScamResponseSchema = z.object({ id, decision: z.enum(["accept", "reject"]), reason });

/** GET /api/scam-check?q= */
export const scamCheckQuerySchema = z.object({
  q: z.string({ error: () => m.queryInvalid }).trim().min(3, { error: () => m.queryInvalid }).max(200, { error: () => m.queryInvalid }),
});

export type SubmitScamReportInput = z.infer<typeof submitScamReportSchema>;
export type RespondScamInput = z.infer<typeof respondScamSchema>;
