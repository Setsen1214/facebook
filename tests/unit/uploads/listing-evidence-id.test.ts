import { describe, expect, it } from "vitest";
import { idImageSchema, MAX_ID_IMAGE_BYTES } from "@/server/validators/verification.schema";
import { file, PNG, upload, uploadPathCases } from "./upload-cases";

// T-M6-10 (AC-M6-07): listing and scam evidence images (uploadSchema), ID images (own schema).
describe("upload paths: listing, scam evidence, ID", () => {
  uploadPathCases("listing", { bytes: PNG, type: "image/png" });
  uploadPathCases("scam_evidence", { bytes: PNG, type: "image/png" });

  it("scam evidence needs its report id", async () => {
    expect((await upload("scam_evidence", file(PNG, "image/png"), {})).success).toBe(false);
  });

  it("ID images: real image yes; too big, wrong type, fake bytes, empty no", async () => {
    const parse = (f: File) => idImageSchema.safeParseAsync({ kind: "front", file: f });
    expect((await parse(file(PNG, "image/png"))).success).toBe(true);
    const big = new Uint8Array(MAX_ID_IMAGE_BYTES + 1);
    big.set(PNG);
    expect((await parse(file(big, "image/png"))).success).toBe(false);
    expect((await parse(file(PNG, "application/pdf"))).success).toBe(false);
    expect((await parse(file([...Buffer.from("not an image")], "image/jpeg", "id.jpg"))).success).toBe(false);
    expect((await parse(file([], "image/png"))).success).toBe(false);
  });
});
