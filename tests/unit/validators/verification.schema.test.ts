import { describe, expect, it } from "vitest";
import { decideSchema, idImageSchema, MAX_ID_IMAGE_BYTES, submitSchema, unlockSchema } from "@/server/validators/verification.schema";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const file = (bytes: number[] | Uint8Array, type: string, name = "id.jpg") => new File([new Uint8Array(bytes)], name, { type });
const parse = (kind: string, f: unknown) => idImageSchema.safeParseAsync({ kind, file: f });
const ID = "0f8b6c1e-2a3b-4c5d-8e9f-a0b1c2d3e4f5";

// AC-M1-31: size, type and magic bytes are checked on the server.
describe("idImageSchema", () => {
  it("accepts a real PNG and reports its kind", async () => {
    const res = await parse("front", file(PNG, "image/png"));
    expect(res.success && res.data.imageKind).toBe("png");
  });

  it("rejects files over 4 MB", async () => {
    const big = new Uint8Array(MAX_ID_IMAGE_BYTES + 1);
    big.set(PNG);
    expect((await parse("front", file(big, "image/png"))).success).toBe(false);
  });

  it("rejects non-image types, a .jpg name with text bytes, empty files and bad kinds", async () => {
    expect((await parse("front", file([1, 2, 3], "application/pdf"))).success).toBe(false);
    const fake = await parse("selfie", file([...Buffer.from("not an image at all")], "image/jpeg", "photo.jpg"));
    expect(fake.success).toBe(false);
    expect((await parse("front", file([], "image/png"))).success).toBe(false);
    expect((await parse("back", file(PNG, "image/png"))).success).toBe(false);
    expect((await parse("front", "string")).success).toBe(false);
  });
});

describe("decide, submit and unlock schemas", () => {
  it("approve needs a valid register number and normalizes it", () => {
    const ok = decideSchema.safeParse({ requestId: ID, decision: "approve", registerNumber: "уб 90010112" });
    expect(ok.success && ok.data.registerNumber).toBe("УБ90010112");
    expect(decideSchema.safeParse({ requestId: ID, decision: "approve" }).success).toBe(false);
    expect(decideSchema.safeParse({ requestId: ID, decision: "approve", registerNumber: "123" }).success).toBe(false);
  });

  it("reject needs a reason code and a note for other (AC-M1-35)", () => {
    expect(decideSchema.safeParse({ requestId: ID, decision: "reject" }).success).toBe(false);
    expect(decideSchema.safeParse({ requestId: ID, decision: "reject", reasonCode: "blurry" }).success).toBe(true);
    expect(decideSchema.safeParse({ requestId: ID, decision: "reject", reasonCode: "other" }).success).toBe(false);
    expect(decideSchema.safeParse({ requestId: ID, decision: "reject", reasonCode: "other", reasonNote: "x" }).success).toBe(true);
    expect(decideSchema.safeParse({ requestId: ID, decision: "reject", reasonCode: "duplicate" }).success).toBe(false);
    expect(decideSchema.safeParse({ requestId: "1", decision: "reject", reasonCode: "blurry" }).success).toBe(false);
  });

  it("submit needs consent and both paths; unlock needs a reason", () => {
    expect(submitSchema.safeParse({ consent: true, frontPath: "a", selfiePath: "b" }).success).toBe(true);
    expect(submitSchema.safeParse({ frontPath: "a", selfiePath: "b" }).success).toBe(false);
    expect(submitSchema.safeParse({ consent: true, frontPath: "", selfiePath: "b" }).success).toBe(false);
    expect(unlockSchema.safeParse({ userId: ID, reason: "ok" }).success).toBe(false);
    expect(unlockSchema.safeParse({ userId: ID, reason: "Утсаар шалгасан" }).success).toBe(true);
  });
});
