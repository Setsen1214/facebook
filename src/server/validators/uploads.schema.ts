import { z } from "zod";
import { feedCopy as m } from "@/lib/i18n/copy/feed";
import { detectImageKind, type ImageKind } from "@/lib/magic-bytes";

// uploadImage (spec features M2, AC-M2-04, AC-M1-31): one image per call. Checked on the
// server: size per kind (bucket limits), declared type and the real magic bytes. A dm
// image names its conversation; the folder must be one the caller can send to. A
// scam_evidence image names its (client-made) report id: it is the evidence folder (M3);
// an outlet_cert image names its (client-made) outlet id the same way (M4). A teen_media
// image (M5, WebP only) goes to the caller's own folder in the private teen-media bucket.

export const UPLOAD_KINDS = ["avatar", "post", "dm", "product", "listing", "scam_evidence", "outlet_cert", "teen_media"] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

const MB = 1024 * 1024;
export const UPLOAD_MAX_BYTES: Record<UploadKind, number> = { avatar: 1 * MB, post: 4 * MB, dm: 4 * MB, product: 4 * MB, listing: 4 * MB, scam_evidence: 4 * MB, outlet_cert: 4 * MB, teen_media: 4 * MB };
export const UPLOAD_MIME = ["image/jpeg", "image/png", "image/webp"] as const;

export type UploadInput = { kind: UploadKind; bytes: Uint8Array; imageKind: ImageKind; conversationId?: string; reportId?: string; outletId?: string };

export const uploadSchema = z
  .object({
    kind: z.enum(UPLOAD_KINDS, { error: () => m.imageInvalid }),
    conversationId: z.uuid({ error: () => m.idInvalid }).optional(),
    reportId: z.uuid({ error: () => m.idInvalid }).optional(),
    outletId: z.uuid({ error: () => m.idInvalid }).optional(),
    file: z
      .instanceof(Blob, { error: () => m.imageNotImage })
      .refine((f) => (UPLOAD_MIME as readonly string[]).includes(f.type), { error: () => m.imageNotImage }),
  })
  .refine((v) => v.kind !== "dm" || v.conversationId, { error: () => m.idInvalid, path: ["conversationId"] })
  .refine((v) => v.kind !== "scam_evidence" || v.reportId, { error: () => m.idInvalid, path: ["reportId"] })
  .refine((v) => v.kind !== "outlet_cert" || v.outletId, { error: () => m.idInvalid, path: ["outletId"] })
  .refine((v) => v.file.size > 0 && v.file.size <= UPLOAD_MAX_BYTES[v.kind], { error: () => m.imageTooBig, path: ["file"] })
  .transform(async (v, ctx): Promise<UploadInput> => {
    const bytes = new Uint8Array(await v.file.arrayBuffer());
    const imageKind = detectImageKind(bytes);
    // teen-media accepts WebP only (bucket rule, M5); the composer converts before upload.
    if (!imageKind || (v.kind === "teen_media" && imageKind !== "webp")) {
      ctx.addIssue({ code: "custom", path: ["file"], message: m.imageNotImage });
      return z.NEVER;
    }
    return { kind: v.kind, bytes, imageKind, conversationId: v.kind === "dm" ? v.conversationId : undefined,
      reportId: v.kind === "scam_evidence" ? v.reportId : undefined, outletId: v.kind === "outlet_cert" ? v.outletId : undefined };
  });
