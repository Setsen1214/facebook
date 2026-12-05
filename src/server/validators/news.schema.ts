import { z } from "zod";
import { newsFormsCopy } from "@/lib/i18n/mn/news-forms";
import { newsNotesCopy } from "@/lib/i18n/mn/news-notes";
import { isSafeHttpUrl } from "@/lib/safe-url";

// News inputs (spec features M4 actions, AC-M4-01..06). Sources: 1-10 { label, url } with
// http/https only. FormData arrays arrive as JSON strings (sources, built by the form).
const f = newsFormsCopy.errors;
const n = newsNotesCopy.errors;
const CERT = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

const id = z.uuid({ message: f.idInvalid });
const text = (min: number, max: number, message: string) =>
  z.string({ message }).trim().min(min, { message }).max(max, { message });
const json = (v: unknown) => {
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return v; }
};
const checked = z.preprocess((v) => v === true || v === "true" || v === "on", z.literal(true, { message: f.consentRequired }));
const bool = (message: string) => z.preprocess((v) => (v === "true" ? true : v === "false" ? false : v), z.boolean({ message }));

export const applyOutletSchema = z.object({
  id,
  name: text(2, 80, f.nameInvalid),
  description: text(20, 1000, f.descriptionInvalid),
  certPath: z.string({ message: f.certRequired }).regex(CERT, { message: f.certRequired }),
  consent: checked,
}).refine((v) => v.certPath.startsWith(`${v.id}/`), { message: f.certRequired, path: ["certPath"] });

export const decideOutletSchema = z.object({
  id,
  decision: z.enum(["approve", "reject", "suspend"], { message: f.decisionInvalid }),
  reason: z.string().trim().max(500, { message: f.reasonRequired }).default(""),
}).refine((v) => v.decision === "approve" || v.reason.length > 0, { message: f.reasonRequired, path: ["reason"] });

export const sourceSchema = z.object({
  label: text(1, 120, f.sourceLabelInvalid),
  url: z.string({ message: f.sourceUrlInvalid }).trim().refine(isSafeHttpUrl, { message: f.sourceUrlInvalid }),
});

export const publishArticleSchema = z.object({
  outletId: id,
  title: text(5, 200, f.titleInvalid),
  body: text(20, 20000, f.bodyInvalid),
  authorName: text(2, 80, f.authorInvalid),
  sources: z.preprocess(json, z.array(sourceSchema, { message: f.sourcesInvalid }).min(1, { message: f.sourcesInvalid }).max(10, { message: f.sourcesInvalid })),
});

const optionalText = (min: number, max: number, message: string) =>
  z.string().trim().transform((v) => v || undefined).pipe(text(min, max, message).optional()).optional();

export const editArticleSchema = z.object({
  id,
  title: optionalText(5, 200, f.titleInvalid),
  body: optionalText(20, 20000, f.bodyInvalid),
  correctionSummary: text(10, 500, f.summaryInvalid),
});

export const outletIdSchema = z.object({ outletId: id });
export const addNoteSchema = z.object({ articleId: id, body: text(20, 800, n.bodyInvalid) });
export const rateNoteSchema = z.object({ noteId: z.uuid({ message: n.idInvalid }), helpful: bool(n.helpfulInvalid) });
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
