import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const { GET } = await import("@/app/api/news/route");

const OID = "22222222-2222-4222-8222-222222222222";
const ids = ["a", "b", "c"].map((c) => `${c.repeat(8)}-0000-4000-8000-000000000000`);
const row = (id: string, at: string) => ({
  id, outlet_id: OID, author_name: "Б", title: "Гарчиг", body: "Бие", published_at: at, updated_at: at, status: "published",
  is_demo: false, outlets: { name: "Сонин", slug: "sonin", is_demo: false },
});
const rows = [row(ids[0]!, "2026-12-06T12:00:00Z"), row(ids[1]!, "2026-12-06T11:00:00Z"), row(ids[2]!, "2026-12-06T10:00:00Z")];

async function feed(noteCounts: Record<string, number>) {
  f.reset();
  f.on("outlet_follows", { data: [{ outlet_id: OID }] }).on("articles", { data: rows });
  f.on("context_notes", { data: Object.entries(noteCounts).flatMap(([id, n]) => Array.from({ length: n }, () => ({ article_id: id }))) });
  const res = await GET(new Request("https://x/api/news?scope=followed&sort=likes"));
  return { body: (await res.json()) as { ok: boolean; data: { items: { id: string }[] } }, ops: f.callsTo("articles")[0]!.ops };
}

// AC-M4-05, AC-X-06: chronological only; engagement (note counts, likes) never changes order.
describe("GET /api/news order", () => {
  beforeEach(() => f.reset());

  it("varying note counts do not change the order or the query", async () => {
    const a = await feed({ [ids[2]!]: 50 });
    const b = await feed({ [ids[0]!]: 0, [ids[1]!]: 99 });
    expect(a.body.data.items.map((i) => i.id)).toEqual(ids);
    expect(b.body.data.items.map((i) => i.id)).toEqual(ids);
    expect(a.ops).toEqual(b.ops);
    expect(f.callsTo("context_notes")).toHaveLength(0);
    expect(a.ops.filter(([o]) => o === "order")).toEqual([["order", ["published_at", { ascending: false }]], ["order", ["id", { ascending: false }]]]);
  });

  it("the feed code reads no engagement or boost field", () => {
    for (const file of ["src/server/services/articles-query.service.ts", "src/server/db/queries/news.ts", "src/app/api/news/route.ts"]) {
      const code = readFileSync(file, "utf8").replace(/\/\/.*$/gm, "");
      expect(code, file).not.toMatch(/like|boost|score|rank|engagement|view_count|note_ratings|context_notes/i);
    }
  });
});
