import "server-only";
import { randomUUID } from "node:crypto";
import { IMAGE_EXT, IMAGE_MIME } from "@/lib/magic-bytes";
import { AVATARS_BUCKET, DM_MEDIA_BUCKET, MEDIA_PUBLIC_BUCKET, OUTLET_DOCS_BUCKET, SCAM_EVIDENCE_BUCKET, TEEN_MEDIA_BUCKET, uploadObject } from "@/server/db/storage";
import { fail, ok } from "@/server/http";
import { verifiedViewer, viewer, type Viewer } from "@/server/services/viewer.service";
import type { UploadInput } from "@/server/validators/uploads.schema";
import type { ApiResult } from "@/types/api";

// uploadImage (spec features M2, data 9, AC-M2-04, AC-M1-31). The bytes were checked by
// the validator (size, type, magic bytes); the user's own client uploads, so the bucket
// policies apply too. Paths: avatars <uid>/<uuid>.<ext>, media-public <kind>/<uid>/<uuid>.<ext>,
// dm-media <conversation_id>/<uuid>.<ext>, scam-evidence <report_id>/<uuid>.<ext> (M3),
// outlet-docs <outlet_id>/<uuid>.<ext> (M4).
// teen-media <uid>/<uuid>.webp (M5; the bucket policy allows approved teens only).
// Every kind but avatar and teen_media needs a verified user (teens are never ID-verified).

type Target = { bucket: string; path: string };

async function canSend(v: Viewer, conversationId: string): Promise<boolean> {
  const { data, error } = await v.db.rpc("can_send_message", { p_conversation: conversationId });
  if (error) throw new Error("uploads: can_send_message failed");
  return data === true;
}

function targetOf(input: UploadInput, uid: string): Target {
  const name = `${randomUUID()}.${IMAGE_EXT[input.imageKind]}`;
  if (input.kind === "avatar") return { bucket: AVATARS_BUCKET, path: `${uid}/${name}` };
  if (input.kind === "dm") return { bucket: DM_MEDIA_BUCKET, path: `${input.conversationId}/${name}` };
  if (input.kind === "scam_evidence") return { bucket: SCAM_EVIDENCE_BUCKET, path: `${input.reportId}/${name}` };
  if (input.kind === "teen_media") return { bucket: TEEN_MEDIA_BUCKET, path: `${uid}/${name}` };
  if (input.kind === "outlet_cert") return { bucket: OUTLET_DOCS_BUCKET, path: `${input.outletId}/${name}` };
  const folder = input.kind === "post" ? "posts" : input.kind === "listing" ? "listings" : "products";
  return { bucket: MEDIA_PUBLIC_BUCKET, path: `${folder}/${uid}/${name}` };
}

export async function uploadImage(input: UploadInput): Promise<ApiResult<{ path: string }>> {
  const v = input.kind === "avatar" || input.kind === "teen_media" ? await viewer() : await verifiedViewer();
  if (!v.ok) return v;
  if (input.kind === "dm" && (!input.conversationId || !(await canSend(v.data, input.conversationId)))) {
    return fail("FORBIDDEN");
  }
  const { bucket, path } = targetOf(input, v.data.uid);
  const stored = await uploadObject(v.data.db, bucket, path, input.bytes, IMAGE_MIME[input.imageKind]);
  return stored ? ok({ path }) : fail("FORBIDDEN");
}
