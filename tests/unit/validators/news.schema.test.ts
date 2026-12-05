import { describe, expect, it } from "vitest";
import { isSafeHttpUrl } from "@/lib/safe-url";
import {
  addNoteSchema, applyOutletSchema, decideOutletSchema, editArticleSchema, newsQuerySchema, publishArticleSchema, rateNoteSchema,
} from "@/server/validators/news.schema";

// AC-M4-01..06 input rules.
const ID = "11111111-1111-4111-8111-111111111111";
const article = {
  outletId: ID, title: "Шинэ сургууль нээгдлээ", body: "Улаанбаатарт шинэ сургууль нээгдэж 600 сурагч хүлээн авна.",
  authorName: "Б. Сэтгүүлч", sources: [{ label: "Боловсролын яам", url: "https://example.mn/a" }],
};

describe("safe URLs", () => {
  it("accepts http and https with a host only", () => {
    for (const ok of ["https://example.mn", "http://example.mn/a?b=1#c", "HTTPS://EXAMPLE.MN/x"]) expect(isSafeHttpUrl(ok), ok).toBe(true);
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "ftp://a.mn", "//a.mn", "/news", "https://", "https:// a.mn", "jav\tascript:x", "https:///path"]) {
      expect(isSafeHttpUrl(bad), bad).toBe(false);
    }
    expect(isSafeHttpUrl(`https://a.mn/${"x".repeat(2000)}`)).toBe(false);
  });
});

describe("news schemas", () => {
  it("publish needs title, body, author and 1-10 safe sources", () => {
    expect(publishArticleSchema.safeParse(article).success).toBe(true);
    expect(publishArticleSchema.safeParse({ ...article, sources: JSON.stringify(article.sources) }).success).toBe(true);
    expect(publishArticleSchema.safeParse({ ...article, sources: [] }).success).toBe(false);
    expect(publishArticleSchema.safeParse({ ...article, sources: Array(11).fill(article.sources[0]) }).success).toBe(false);
    const js = publishArticleSchema.safeParse({ ...article, sources: [{ label: "x", url: "javascript:alert(1)" }] });
    expect(js.success).toBe(false);
    expect(publishArticleSchema.safeParse({ ...article, sources: [{ label: "x", url: "data:text/html,x" }] }).success).toBe(false);
    expect(publishArticleSchema.safeParse({ ...article, title: "abc" }).success).toBe(false);
    expect(publishArticleSchema.safeParse({ ...article, authorName: "" }).success).toBe(false);
  });

  it("edit needs a 10-500 character correction summary; title and body are optional", () => {
    expect(editArticleSchema.safeParse({ id: ID, correctionSummary: "Тоо баримтыг зассан." }).success).toBe(true);
    expect(editArticleSchema.safeParse({ id: ID, title: "", body: "", correctionSummary: "Тоо баримтыг зассан." }).data).toMatchObject({ title: undefined, body: undefined });
    expect(editArticleSchema.safeParse({ id: ID, correctionSummary: "богино" }).success).toBe(false);
    expect(editArticleSchema.safeParse({ id: ID, title: "abc", correctionSummary: "Тоо баримтыг зассан." }).success).toBe(false);
  });

  it("apply needs consent and a certificate in the outlet's folder", () => {
    const ok = { id: ID, name: "Үнэн мэдээ", description: "Бид үнэн зөв мэдээ хүргэх зорилготой.", certPath: `${ID}/${ID}.png`, consent: "on" };
    expect(applyOutletSchema.safeParse(ok).success).toBe(true);
    expect(applyOutletSchema.safeParse({ ...ok, consent: undefined }).success).toBe(false);
    expect(applyOutletSchema.safeParse({ ...ok, certPath: `22222222-2222-4222-8222-222222222222/${ID}.png` }).success).toBe(false);
  });

  it("reject and suspend need a reason; approve does not", () => {
    expect(decideOutletSchema.safeParse({ id: ID, decision: "approve" }).success).toBe(true);
    expect(decideOutletSchema.safeParse({ id: ID, decision: "reject", reason: " " }).success).toBe(false);
    expect(decideOutletSchema.safeParse({ id: ID, decision: "suspend", reason: "Дүрэм зөрчсөн" }).success).toBe(true);
  });

  it("notes are 20-800 characters; ratings are booleans", () => {
    expect(addNoteSchema.safeParse({ articleId: ID, body: "богино" }).success).toBe(false);
    expect(addNoteSchema.safeParse({ articleId: ID, body: "Энэ тоо 2024 оны тайлангаас авсан." }).success).toBe(true);
    expect(rateNoteSchema.safeParse({ noteId: ID, helpful: "false" }).data?.helpful).toBe(false);
    expect(rateNoteSchema.safeParse({ noteId: ID, helpful: "maybe" }).success).toBe(false);
  });

  it("the feed query defaults to followed and never takes a sort", () => {
    expect(newsQuerySchema.parse({})).toEqual({ scope: "followed" });
    expect(newsQuerySchema.parse({ scope: "popular", sort: "likes" })).toEqual({ scope: "followed" });
  });
});
