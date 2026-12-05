import { describe, expect, it } from "vitest";
import { createListingSchema, listingsQuerySchema, markSoldSchema, submitReviewSchema } from "@/server/validators/market.schema";
import { submitScamReportSchema } from "@/server/validators/scam.schema";

// Market and scam inputs (AC-M3-02, AC-M3-03, AC-M3-06, AC-M3-09, AC-M3-10).
const uid = "11111111-1111-4111-8111-111111111111";
const img = (n: number) => `listings/${uid}/2222222${n}-2222-4222-8222-222222222222.webp`;
const listing = { title: "Ноутбук", priceMnt: "1 250 000", categoryId: uid, city: "УБ", condition: "used" };
const fields = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) => r.error?.issues.map((i) => i.path.join(".")) ?? [];

describe("createListingSchema", () => {
  it("accepts a valid listing; parses the ₮ price and JSON image paths", () => {
    const r = createListingSchema.parse({ ...listing, imagePaths: JSON.stringify([img(1), img(2)]) });
    expect(r).toMatchObject({ priceMnt: 1_250_000, imagePaths: [img(1), img(2)], description: null });
  });

  it("rejects bad title, price, condition, 7 photos, foreign folders and duplicates", () => {
    expect(fields(createListingSchema.safeParse({ ...listing, title: "ab" }))).toContain("title");
    for (const p of [-1, 1.5, "abc", 10_000_000_001]) expect(fields(createListingSchema.safeParse({ ...listing, priceMnt: p }))).toContain("priceMnt");
    expect(fields(createListingSchema.safeParse({ ...listing, condition: "broken" }))).toContain("condition");
    expect(fields(createListingSchema.safeParse({ ...listing, imagePaths: [1, 2, 3, 4, 5, 6, 7].map(img) }))).toContain("imagePaths");
    expect(createListingSchema.safeParse({ ...listing, imagePaths: ["posts/x/y.webp"] }).success).toBe(false);
    expect(createListingSchema.safeParse({ ...listing, imagePaths: [img(1), img(1)] }).success).toBe(false);
    expect(createListingSchema.safeParse({ ...listing, description: "x".repeat(2001) }).success).toBe(false);
  });

  it("markSold reads FormData booleans", () => {
    expect(markSoldSchema.parse({ id: uid, sold: "false" }).sold).toBe(false);
    expect(markSoldSchema.parse({ id: uid }).sold).toBe(true);
  });
});

describe("reviews and listing filters", () => {
  it("stars are whole 1-5", () => {
    expect(submitReviewSchema.parse({ dealId: uid, stars: "4" }).stars).toBe(4);
    for (const s of [0, 6, 2.5, "x"]) expect(submitReviewSchema.safeParse({ dealId: uid, stars: s }).success).toBe(false);
    expect(submitReviewSchema.safeParse({ dealId: uid, stars: 5, body: "x".repeat(1001) }).success).toBe(false);
  });

  it("filters default to newest, drop empty values and need min <= max", () => {
    expect(listingsQuerySchema.parse({ q: "", city: "", sort: "" })).toMatchObject({ sort: "newest", q: undefined, city: undefined });
    expect(listingsQuerySchema.parse({ minPrice: "100", maxPrice: "200", condition: "new" })).toMatchObject({ minPrice: 100, maxPrice: 200 });
    expect(listingsQuerySchema.safeParse({ minPrice: "300", maxPrice: "200" }).success).toBe(false);
    expect(listingsQuerySchema.safeParse({ sort: "random" }).success).toBe(false);
  });
});

describe("submitScamReportSchema", () => {
  const ev = (n: number) => `${uid}/3333333${n}-3333-4333-8333-333333333333.png`;
  const base = { reportId: uid, subjectKind: "username", subject: "@Bat.Erdene", scamType: "non_delivery", description: "Мөнгө авсан ч бараа өгөөгүй хүн.", evidencePaths: [ev(1)], consent: "on" };

  it("normalizes the subject per kind", () => {
    expect(submitScamReportSchema.parse(base).subject).toBe("bat.erdene");
    expect(submitScamReportSchema.parse({ ...base, subjectKind: "phone", subject: "+976 9911-2233" }).subject).toBe("99112233");
    expect(submitScamReportSchema.parse({ ...base, subjectKind: "profile", subject: "https://x.mn/u/bat_1?tab=posts" }).subject).toBe("bat_1");
  });

  it("needs consent, 20+ chars, 1-5 evidence files in the report folder, a valid phone", () => {
    expect(fields(submitScamReportSchema.safeParse({ ...base, consent: undefined }))).toContain("consent");
    expect(fields(submitScamReportSchema.safeParse({ ...base, description: "богино" }))).toContain("description");
    expect(fields(submitScamReportSchema.safeParse({ ...base, evidencePaths: [] }))).toContain("evidencePaths");
    expect(fields(submitScamReportSchema.safeParse({ ...base, evidencePaths: [1, 2, 3, 4, 5, 6].map(ev) }))).toContain("evidencePaths");
    const foreign = `44444444-4444-4444-8444-444444444444/${ev(1).split("/")[1]}`;
    expect(fields(submitScamReportSchema.safeParse({ ...base, evidencePaths: [foreign] }))).toContain("evidencePaths");
    expect(fields(submitScamReportSchema.safeParse({ ...base, subjectKind: "phone", subject: "12345" }))).toContain("subject");
  });
});
