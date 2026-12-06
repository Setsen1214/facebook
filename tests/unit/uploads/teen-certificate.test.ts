import { describe, expect, it } from "vitest";
import { file, PNG, upload, uploadPathCases, WEBP } from "./upload-cases";

// T-M6-10 (AC-M6-07): teen media (WebP only, private bucket) and outlet certificates.
describe("upload paths: teen media, outlet certificate", () => {
  uploadPathCases("teen_media", { bytes: WEBP, type: "image/webp" });
  uploadPathCases("outlet_cert", { bytes: PNG, type: "image/png" });

  it("teen media refuses a real PNG (WebP only)", async () => {
    expect((await upload("teen_media", file(PNG, "image/png"))).success).toBe(false);
  });

  it("an outlet certificate needs its outlet id", async () => {
    expect((await upload("outlet_cert", file(PNG, "image/png"), {})).success).toBe(false);
  });
});
