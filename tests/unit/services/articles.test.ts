import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeCursor, encodeCursor } from "@/lib/cursor";
import { editArticleSchema, publishArticleSchema } from "@/server/validators/news.schema";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/articles.service");
const read = await import("@/server/services/articles-query.service");

const OID = "22222222-2222-4222-8222-222222222222";
const AID = "33333333-3333-4333-8333-333333333333";
const A2 = "44444444-4444-4444-8444-444444444444";
const row = (id: string, at: string) => ({
  id, outlet_id: OID, author_name: "Б. Бат", title: "Гарчиг", body: "Мэдээний бие хэсэг.", published_at: at, updated_at: at,
  status: "published", is_demo: false, outlets: { name: "Сонин", slug: "sonin-abcdef", is_demo: false },
});
const publish = publishArticleSchema.parse({
  outletId: OID, title: "Шинэ сургууль", body: "Улаанбаатарт шинэ сургууль нээгдлээ.", authorName: "Б. Бат",
  sources: [{ label: "Яам", url: "https://example.mn" }],
});

// AC-M4-02..05.
describe("articles services", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true });
  });

  it("publishes through publish_article; a non-writer is FORBIDDEN; bad sources are VALIDATION", async () => {
    f.on("rpc:publish_article", { data: AID });
    expect(await svc.publishArticle(publish)).toEqual({ ok: true, data: { id: AID } });
    expect(f.argsOf("rpc:publish_article", "args")[0]).toEqual([expect.objectContaining({ p_sources: [{ label: "Яам", url: "https://example.mn" }] })]);
    f.on("rpc:publish_article", { error: { code: "42501" } });
    expect(code(await svc.publishArticle(publish))).toBe("FORBIDDEN");
    f.on("rpc:publish_article", { error: { code: "22023" } });
    expect(code(await svc.publishArticle(publish))).toBe("VALIDATION");
  });

  it("edits through edit_article with the correction summary", async () => {
    f.on("rpc:edit_article", { data: "c1" });
    const input = editArticleSchema.parse({ id: AID, title: "Шинэ гарчиг энд", correctionSummary: "Гарчгийн алдааг зассан." });
    expect(await svc.editArticle(input)).toEqual({ ok: true, data: { id: AID, correctionId: "c1" } });
    expect(f.argsOf("rpc:edit_article", "args")[0]).toEqual([{ p_id: AID, p_title: "Шинэ гарчиг энд", p_body: "", p_summary: "Гарчгийн алдааг зассан." }]);
    f.on("rpc:edit_article", { error: { code: "42501" } });
    expect(code(await svc.editArticle(input))).toBe("FORBIDDEN");
  });

  it("the default feed is the followed outlets only, newest first by published_at", async () => {
    f.on("outlet_follows", { data: [{ outlet_id: OID }] }).on("articles", { data: [row(A2, "2026-12-06T10:00:00Z"), row(AID, "2026-12-06T09:00:00Z")] });
    const r = await read.listNews({ scope: "followed", cursor: null, limit: 1 });
    expect(r).toMatchObject({ ok: true, data: { items: [{ id: A2, outletSlug: "sonin-abcdef" }] } });
    const ops = f.callsTo("articles")[0]!.ops;
    expect(ops).toContainEqual(["in", ["outlet_id", [OID]]]);
    expect(ops.filter(([o]) => o === "order")).toEqual([["order", ["published_at", { ascending: false }]], ["order", ["id", { ascending: false }]]]);
    expect(decodeCursor(r.ok ? r.data.nextCursor : null)).toEqual({ ts: "2026-12-06T10:00:00Z", id: A2 });
  });

  it("following nothing gives an empty feed without querying articles; the all scope does not filter", async () => {
    f.on("outlet_follows", { data: [] });
    expect(await read.listNews({ scope: "followed", cursor: null, limit: 15 })).toEqual({ ok: true, data: { items: [], nextCursor: null } });
    expect(f.callsTo("articles")).toHaveLength(0);
    f.on("articles", { data: [] });
    await read.listNews({ scope: "all", cursor: decodeCursor(encodeCursor({ ts: "2026-12-06T10:00:00Z", id: AID })), limit: 15 });
    const ops = f.callsTo("articles")[0]!.ops;
    expect(ops.some(([o]) => o === "in")).toBe(false);
    expect(ops).toContainEqual(["or", [expect.stringContaining("published_at.lt.")]]);
  });

  it("an article comes with sources, corrections newest first and the edit right", async () => {
    f.on("articles", { data: row(AID, "2026-12-06T10:00:00Z") })
      .on("article_sources", { data: [{ label: "Яам", url: "https://example.mn" }] })
      .on("article_corrections", { data: [{ id: "c2", summary: "Хоёр", corrected_at: "2026-12-06T12:00:00Z" }] })
      .on("rpc:is_outlet_writer", { data: true });
    const r = await read.getArticle(AID);
    expect(r).toMatchObject({ ok: true, data: { id: AID, canEdit: true, sources: [{ url: "https://example.mn" }], corrections: [{ id: "c2" }] } });
    f.on("articles", { data: null });
    expect(code(await read.getArticle(AID))).toBe("NOT_FOUND");
  });
});
