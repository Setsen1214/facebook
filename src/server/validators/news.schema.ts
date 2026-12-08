import { z } from "zod";
import { newsFormsCopy } from "@/lib/i18n/copy/news-forms";
import { newsNotesCopy } from "@/lib/i18n/copy/news-notes";
import { isSafeHttpUrl } from "@/lib/safe-url";

// News inputs (spec features M4 actions, AC-M4-01..06). Sources: 1-10 { label, url } with
// http/https only. FormData arrays arrive as JSON strings (sources, built by the form).
const f = newsFormsCopy.errors;
const n = newsNotesCopy.errors;
const CERT = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

const id = z.uuid({ error: () => f.idInvalid });
const text = (min: number, max: number, message: () => string) =>
  z.string({ error: message }).trim().min(min, { error: message }).max(max, { error: message });
const json = (v: unknown) => {
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return v; }
};
const checked = z.preprocess((v) => v === true || v === "true" || v === "on", z.literal(true, { error: () => f.consentRequired }));
const bool = (message: () => string) => z.preprocess((v) => (v === "true" ? true : v === "false" ? false : v), z.boolean({ error: message }));

export const applyOutletSchema = z.object({
  id,
  name: text(2, 80, () => f.nameInvalid),
  description: text(20, 1000, () => f.descriptionInvalid),
  certPath: z.string({ error: () => f.certRequired }).regex(CERT, { error: () => f.certRequired }),
  consent: checked,
}).refine((v) => v.certPath.startsWith(`${v.id}/`), { error: () => f.certRequired, path: ["certPath"] });

export const decideOutletSchema = z.object({
  id,
  decision: z.enum(["approve", "reject", "suspend"], { error: () => f.decisionInvalid }),
  reason: z.string().trim().max(500, { error: () => f.reasonRequired }).default(""),
}).refine((v) => v.decision === "approve" || v.reason.length > 0, { error: () => f.reasonRequired, path: ["reason"] });

export const sourceSchema = z.object({
  label: text(1, 120, () => f.sourceLabelInvalid),
  url: z.string({ error: () => f.sourceUrlInvalid }).trim().refine(isSafeHttpUrl, { error: () => f.sourceUrlInvalid }),
});

export const publishArticleSchema = z.object({
  outletId: id,
  title: text(5, 200, () => f.titleInvalid),
  body: text(20, 20000, () => f.bodyInvalid),
  authorName: text(2, 80, () => f.authorInvalid),
  sources: z.preprocess(json, z.array(sourceSchema, { error: () => f.sourcesInvalid }).min(1, { error: () => f.sourcesInvalid }).max(10, { error: () => f.sourcesInvalid })),
});

const optionalText = (min: number, max: number, message: () => string) =>
  z.string().trim().transform((v) => v || undefined).pipe(text(min, max, message).optional()).optional();

export const editArticleSchema = z.object({
  id,
  title: optionalText(5, 200, () => f.titleInvalid),
  body: optionalText(20, 20000, () => f.bodyInvalid),
  correctionSummary: text(10, 500, () => f.summaryInvalid),
});

export const outletIdSchema = z.object({ outletId: id });
export const addNoteSchema = z.object({ articleId: id, body: text(20, 800, () => n.bodyInvalid) });
export const rateNoteSchema = z.object({ noteId: z.uuid({ error: () => n.idInvalid }), helpful: bool(() => n.helpfulInvalid) });
export const newsQuerySchema = z.object({
  scope: z.enum(["followed", "all"]).catch("followed").default("followed"),
  outlet: z.uuid().optional().catch(undefined),
});

export type ApplyOutletInput = z.infer<typeof applyOutletSchema>;
export type DecideOutletInput = z.infer<typeof decideOutletSchema>;
export type PublishArticleInput = z.infer<typeof publishArticleSchema>;
export type EditArticleInput = z.infer<typeof editArticleSchema>;
export type AddNoteInput = z.infer<typeof addNoteSchema>;
export type RateNoteInput = z.infer<typeof rateNoteSchema>;
export type NewsQuery = z.infer<typeof newsQuerySchema>;
