import { describe, expect, it } from "vitest";
import { file, PNG, upload, uploadPathCases } from "./upload-cases";

// T-M6-10 (AC-M6-07): avatar (1 MB), post, DM and product images (4 MB).
describe("upload paths: avatar, post, dm, product", () => {
  for (const kind of ["avatar", "post", "dm", "product"] as const) uploadPathCases(kind, { bytes: PNG, type: "image/png" });

  it("a DM image needs its conversation id", async () => {
    expect((await upload("dm", file(PNG, "image/png"), {})).success).toBe(false);
  });
});
