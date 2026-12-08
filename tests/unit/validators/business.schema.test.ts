import { describe, expect, it } from "vitest";
import { businessCopy as m } from "@/lib/i18n/copy/profile";
import { createBusinessSchema, directoryQuerySchema, upsertProductSchema } from "@/server/validators/business.schema";
import { sendMessageSchema } from "@/server/validators/messages.schema";
import { updateProfileSchema } from "@/server/validators/profile.schema";
import { createReportSchema, decideReportSchema } from "@/server/validators/reports.schema";

// Validators B (AC-M2-01, AC-M2-02, AC-M2-03, AC-M2-19, AC-M2-22).
const uid = "6f1b8d2e-3c4a-4b5d-8e6f-7a8b9c0d1e2f";
const base = { name: "Номин дэлгүүр", categoryId: uid, city: "УБ", bio: "" };
const msg = (r: { error?: { issues: { message: string }[] } }) => r.error?.issues[0]?.message;

describe("createBusinessSchema", () => {
  it("accepts a message contact and drops any value", () => {
    expect(createBusinessSchema.parse({ ...base, contactValue: "x" })).toMatchObject({ contactKind: "message", contactValue: null, bio: null });
  });

  it("email and phone contacts need a valid value", () => {
    expect(msg(createBusinessSchema.safeParse({ ...base, contactKind: "email" }))).toBe(m.contactValueRequired);
    expect(msg(createBusinessSchema.safeParse({ ...base, contactKind: "email", contactValue: "nope" }))).toBe(m.emailInvalid);
    expect(msg(createBusinessSchema.safeParse({ ...base, contactKind: "phone_link", contactValue: "abc" }))).toBe(m.phoneInvalid);
    expect(createBusinessSchema.safeParse({ ...base, contactKind: "phone_link", contactValue: "+976 9911 2233" }).success).toBe(true);
  });

  it("name 2-80 chars and a category are required", () => {
    expect(msg(createBusinessSchema.safeParse({ ...base, name: "x" }))).toBe(m.nameInvalid);
    expect(msg(createBusinessSchema.safeParse({ ...base, categoryId: "" }))).toBe(m.categoryRequired);
  });
});

describe("upsertProductSchema", () => {
  it("stores price as whole tugrik from number or typed text", () => {
    expect(upsertProductSchema.parse({ businessId: uid, name: "Талх", priceMnt: "12 500" }).priceMnt).toBe(12500);
    expect(upsertProductSchema.parse({ businessId: uid, name: "Талх", priceMnt: 0 }).priceMnt).toBe(0);
    for (const p of [-1, 1.5, "abc"]) expect(msg(upsertProductSchema.safeParse({ businessId: uid, name: "Талх", priceMnt: p }))).toBe(m.priceInvalid);
  });

  it("checks the product image path", () => {
    expect(upsertProductSchema.safeParse({ businessId: uid, name: "x", priceMnt: 1, imagePath: `posts/${uid}/${uid}.webp` }).success).toBe(false);
    expect(upsertProductSchema.safeParse({ businessId: uid, name: "x", priceMnt: 1, imagePath: `products/${uid}/${uid}.webp` }).success).toBe(true);
  });

  it("directory filters are optional", () => {
    expect(directoryQuerySchema.parse({})).toEqual({});
    expect(directoryQuerySchema.safeParse({ category: "x" }).success).toBe(false);
  });
});

describe("profile, message and report schemas", () => {
  it("profile bio max 300; empty fields become null", () => {
    expect(updateProfileSchema.parse({ displayName: "Бат", bio: " ", city: "" })).toMatchObject({ bio: null, city: null });
    expect(updateProfileSchema.safeParse({ displayName: "Бат", bio: "x".repeat(301) }).success).toBe(false);
  });

  it("message needs body or image in its own conversation folder", () => {
    expect(sendMessageSchema.safeParse({ conversationId: uid, body: "  " }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ conversationId: uid, imagePath: `${uid}/${uid}.webp` }).success).toBe(true);
    const other = "00000000-0000-4000-8000-000000000000";
    expect(sendMessageSchema.safeParse({ conversationId: uid, imagePath: `${other}/${uid}.webp` }).success).toBe(false);
  });

  it("report needs a reason; content action only when upholding", () => {
    expect(createReportSchema.safeParse({ targetType: "post", targetId: uid }).success).toBe(false);
    expect(createReportSchema.safeParse({ targetType: "message", targetId: uid, reason: "spam" }).success).toBe(true);
    expect(decideReportSchema.safeParse({ id: uid, decision: "dismiss", reason: "ok", contentAction: "hide" }).success).toBe(false);
    expect(decideReportSchema.safeParse({ id: uid, decision: "uphold", reason: " " }).success).toBe(false);
  });
});
