import { z } from "zod";
import { reviewCopy } from "@/lib/i18n/copy/verification-admin";
import { verificationCopy as t } from "@/lib/i18n/copy/verification";
import { detectImageKind, type ImageKind } from "@/lib/magic-bytes";
import { parseRegisterNumber } from "@/lib/register-number";

// Verification inputs (spec features M1 actions, AC-M1-31, AC-M1-35). Upload checks run on
// the server: size, declared type and the real magic bytes.

export const MAX_ID_IMAGE_BYTES = 4 * 1024 * 1024;
export const ID_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
const UUID = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
const consent = z.union([z.literal(true), z.literal("on"), z.literal("true")], { error: () => t.consentRequired });

export const consentSchema = z.object({ consent });

export type IdImage = { kind: "front" | "selfie"; bytes: Uint8Array; imageKind: ImageKind };

export const idImageSchema = z
  .object({
    kind: z.enum(["front", "selfie"]),
    file: z
      .instanceof(Blob, { error: () => t.fileNotImage })
      .refine((f) => f.size > 0 && f.size <= MAX_ID_IMAGE_BYTES, { error: () => t.fileTooBig })
      .refine((f) => (ID_IMAGE_MIME as readonly string[]).includes(f.type), { error: () => t.fileNotImage }),
  })
  .transform(async (v, ctx): Promise<IdImage> => {
    const bytes = new Uint8Array(await v.file.arrayBuffer());
    const imageKind = detectImageKind(bytes);
    if (!imageKind) {
      ctx.addIssue({ code: "custom", path: ["file"], message: t.fileNotImage });
      return z.NEVER;
    }
    return { kind: v.kind, bytes, imageKind };
  });

const path = z.string().min(1, { error: () => t.bothRequired }).max(200);
export const submitSchema = z.object({ consent, frontPath: path, selfiePath: path });

const REJECT = ["blurry", "mismatch", "expired", "other"] as const;

export type DecideInput = {
  requestId: string;
  decision: "approve" | "reject";
  reasonCode?: (typeof REJECT)[number];
  reasonNote?: string;
  registerNumber?: string | null;
};

export const decideSchema = z
  .object({
    requestId: UUID,
    decision: z.enum(["approve", "reject"]),
    reasonCode: z.enum(REJECT, { error: () => reviewCopy.reasonRequired }).optional(),
    reasonNote: z.string().trim().max(500, { error: () => reviewCopy.noteTooLong }).optional(),
    registerNumber: z.string().max(40).optional(),
  })
  .transform((v, ctx): DecideInput => {
    const register = v.registerNumber ? parseRegisterNumber(v.registerNumber) : null;
    if (v.decision === "approve" && !register) {
      ctx.addIssue({ code: "custom", path: ["registerNumber"], message: reviewCopy.registerInvalid });
    }
    if (v.decision === "reject" && !v.reasonCode) {
      ctx.addIssue({ code: "custom", path: ["reasonCode"], message: reviewCopy.reasonRequired });
    }
    if (v.decision === "reject" && v.reasonCode === "other" && !v.reasonNote) {
      ctx.addIssue({ code: "custom", path: ["reasonNote"], message: reviewCopy.noteRequired });
    }
    return { requestId: v.requestId, decision: v.decision, reasonCode: v.reasonCode, reasonNote: v.reasonNote || undefined, registerNumber: register };
  });

export const unlockSchema = z.object({
  userId: UUID,
  reason: z.string().trim().min(3, { error: () => reviewCopy.unlockReasonInvalid }).max(300, { error: () => reviewCopy.unlockReasonInvalid }),
});

export type UnlockInput = z.output<typeof unlockSchema>;
