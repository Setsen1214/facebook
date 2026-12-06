import { expect, it } from "vitest";
import { UPLOAD_MAX_BYTES, uploadSchema, type UploadKind } from "@/server/validators/uploads.schema";

// Shared cases for T-M6-10 (AC-M6-07): one upload path per call, checked for size, declared
// type and magic bytes, through the same server schema the upload action uses.
export const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
export const WEBP = [0x52, 0x49, 0x46, 0x46, 26, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x4c];
export const ID = "0f8b6c1e-2a3b-4c5d-8e9f-a0b1c2d3e4f5";
export const file = (bytes: number[] | Uint8Array, type: string, name = "a.png") => new File([new Uint8Array(bytes)], name, { type });

const EXTRA: Partial<Record<UploadKind, Record<string, string>>> = {
  dm: { conversationId: ID }, scam_evidence: { reportId: ID }, outlet_cert: { outletId: ID },
};
export const upload = (kind: UploadKind, f: File, extra = EXTRA[kind] ?? {}) => uploadSchema.safeParseAsync({ kind, file: f, ...extra });

/** Valid file, too big, wrong declared type, image type with text bytes, empty file. */
export function uploadPathCases(kind: UploadKind, valid: { bytes: number[]; type: string }) {
  it(`${kind}: accepts a real image`, async () => {
    expect((await upload(kind, file(valid.bytes, valid.type))).success).toBe(true);
  });
  it(`${kind}: rejects a file over ${UPLOAD_MAX_BYTES[kind] / 1024 / 1024} MB`, async () => {
    const big = new Uint8Array(UPLOAD_MAX_BYTES[kind] + 1);
    big.set(valid.bytes);
    expect((await upload(kind, file(big, valid.type))).success).toBe(false);
  });
  it(`${kind}: rejects a non-image type, fake image bytes and an empty file`, async () => {
    expect((await upload(kind, file(valid.bytes, "application/pdf"))).success).toBe(false);
    expect((await upload(kind, file([...Buffer.from("<script>x</script>")], valid.type, "x.png"))).success).toBe(false);
    expect((await upload(kind, file([], valid.type))).success).toBe(false);
  });
}
