import { beforeEach, describe, expect, it, vi } from "vitest";
import { code, fakeDb } from "../helpers/fake-db";

vi.mock("server-only", () => ({}));
const f = fakeDb();
vi.mock("@/server/db/server-client", () => ({ getServerClient: async () => f.db }));
const svc = await import("@/server/services/notes.service");

const UID = "11111111-1111-4111-8111-111111111111";
const OTHER = "99999999-9999-4999-8999-999999999999";
const AID = "33333333-3333-4333-8333-333333333333";
const N1 = "55555555-5555-4555-8555-555555555551";
const N2 = "55555555-5555-4555-8555-555555555552";
const N3 = "55555555-5555-4555-8555-555555555553";
const note = (id: string, author = OTHER) => ({ id, author_id: author, body: "Тайлбар бие хэсэг энд байна.", status: "visible", is_demo: false, created_at: "2026-12-06T00:00:00Z" });
const allow = { data: { allowed: true, remaining: 5, retry_after_sec: 0 } };

// AC-M4-06 (verified, one per article, not own), AC-M4-07 (shown only when bridged).
describe("notes.service", () => {
  beforeEach(() => {
    f.reset();
    f.on("rpc:is_verified", { data: true }).on("rpc:check_rate_limit", allow);
  });

  it("a verified user adds a note (rate limited); a second note is CONFLICT; unverified is NOT_VERIFIED", async () => {
    f.on("context_notes", { data: { id: N1 } });
    expect(await svc.addNote({ articleId: AID, body: "Энэ тоо 2024 оных." })).toEqual({ ok: true, data: { id: N1 } });
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([expect.objectContaining({ scope: "note" })]);
    f.on("context_notes", { error: { code: "23505" } });
    expect(code(await svc.addNote({ articleId: AID, body: "Энэ тоо 2024 оных." }))).toBe("CONFLICT");
    f.on("rpc:is_verified", { data: false });
    expect(code(await svc.addNote({ articleId: AID, body: "Энэ тоо 2024 оных." }))).toBe("NOT_VERIFIED");
  });

  it("rating inserts, then updates a second time; the own note is FORBIDDEN", async () => {
    f.on("note_ratings", {});
    expect(await svc.rateNote({ noteId: N1, helpful: true })).toEqual({ ok: true, data: { helpful: true } });
    expect(f.argsOf("rpc:check_rate_limit", "args")[0]).toEqual([expect.objectContaining({ scope: "note_rate" })]);
    f.on("note_ratings", { error: { code: "23505" } }, {});
    expect(code(await svc.rateNote({ noteId: N1, helpful: false }))).toBe("ok");
    expect(f.callsTo("note_ratings").at(-1)!.ops[0]).toEqual(["update", [expect.objectContaining({ helpful: false })]]);
    f.on("note_ratings", { error: { code: "42501" } });
    expect(code(await svc.rateNote({ noteId: N1, helpful: true }))).toBe("FORBIDDEN");
  });

  it("shows bridged notes to everyone and needs-more notes to verified raters only", async () => {
    f.on("context_notes", { data: [note(N1), note(N2), note(N3, UID)] })
      .on("rpc:note_bridge_status", { data: "shown" }, { data: "needs_more" }, { data: "needs_more" })
      .on("note_ratings", { data: [{ note_id: N2, helpful: true }] });
    const r = await svc.listNotes(AID);
    expect(r).toMatchObject({ ok: true, data: { canAdd: false, viewerVerified: true } });
    if (!r.ok) return;
    expect(r.data.shown.map((n) => n.id)).toEqual([N1]);
    expect(r.data.needsRating.map((n) => [n.id, n.myRating])).toEqual([[N2, true]]);
    expect(r.data.mine?.id).toBe(N3);
  });

  it("unverified readers get only shown notes and cannot add", async () => {
    f.on("rpc:is_verified", { data: false }).on("context_notes", { data: [note(N1)] }).on("rpc:note_bridge_status", { data: "shown" }).on("note_ratings", { data: [] });
    const r = await svc.listNotes(AID);
    expect(r).toMatchObject({ ok: true, data: { shown: [{ id: N1 }], needsRating: [], mine: null, canAdd: false } });
  });
});
