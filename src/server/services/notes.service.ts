import "server-only";
import { newsNotesCopy } from "@/lib/i18n/copy/news-notes";
import { fail, ok } from "@/server/http";
import { isVerified, verifiedViewer, viewer, type Db } from "@/server/services/viewer.service";
import type { AddNoteInput, RateNoteInput } from "@/server/validators/news.schema";
import type { ApiResult } from "@/types/api";
import type { ArticleNotes, BridgeStatus, NoteView } from "@/types/news";

// Context notes (spec features M4 addContextNote, rateNote; AC-M4-06, AC-M4-07). Verified
// users add one note per article and rate other people's notes (both rate limited). A
// note is shown to readers only when note_bridge_status() = 'shown'. Verified users also
// get the notes that still need ratings, labelled as such, so they can rate them;
// 'hidden' notes (many ratings, no agreement across clusters) are listed to nobody but
// their author. Labels only: nothing is deleted.
const e = newsNotesCopy.errors;
type NoteRow = { id: string; author_id: string; body: string; status: string; is_demo: boolean; created_at: string };

export async function addNote(input: AddNoteInput): Promise<ApiResult<{ id: string }>> {
  const who = await verifiedViewer("note");
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const { data, error } = await db.from("context_notes").insert({ article_id: input.articleId, author_id: uid, body: input.body }).select("id").single();
  if (!error && data) return ok({ id: data.id });
  if (error?.code === "23505") return fail("CONFLICT", { fields: { body: e.duplicate } });
  if (error?.code === "42501") return fail("FORBIDDEN");
  throw new Error("notes: add failed");
}

export async function rateNote(input: RateNoteInput): Promise<ApiResult<{ helpful: boolean }>> {
  const who = await verifiedViewer("note_rate");
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const first = await db.from("note_ratings").insert({ note_id: input.noteId, rater_id: uid, helpful: input.helpful });
  let error = first.error;
  if (error?.code === "23505") {
    const again = await db.from("note_ratings").update({ helpful: input.helpful, updated_at: new Date().toISOString() })
      .eq("note_id", input.noteId).eq("rater_id", uid);
    error = again.error;
  }
  if (!error) return ok({ helpful: input.helpful });
  if (error.code === "42501") return fail("FORBIDDEN", { fields: { helpful: e.ownNote } });
  throw new Error("notes: rate failed");
}

async function bridgeOf(db: Db, ids: string[]): Promise<Map<string, BridgeStatus>> {
  const results = await Promise.all(ids.map((id) => db.rpc("note_bridge_status", { p_note: id })));
  if (results.some((r) => r.error)) throw new Error("notes: bridge status failed");
  return new Map(ids.map((id, i) => [id, (results[i]!.data ?? "needs_more") as BridgeStatus]));
}

/** Notes of one article as the caller may see them (RLS first, then the bridge label). */
export async function listNotes(articleId: string): Promise<ApiResult<ArticleNotes>> {
  const who = await viewer();
  if (!who.ok) return who;
  const { db, uid } = who.data;
  const [notes, verified] = await Promise.all([
    db.from("context_notes").select("id, author_id, body, status, is_demo, created_at").eq("article_id", articleId).order("created_at"),
    isVerified(db, uid),
  ]);
  if (notes.error) throw new Error("notes: list failed");
  const rows = ((notes.data ?? []) as NoteRow[]).filter((r) => r.status === "visible" || r.author_id === uid);
  const ids = rows.map((r) => r.id);
  const [bridge, mine] = await Promise.all([
    bridgeOf(db, ids),
    ids.length ? db.from("note_ratings").select("note_id, helpful").eq("rater_id", uid).in("note_id", ids) : Promise.resolve({ data: [], error: null }),
  ]);
  if (mine.error) throw new Error("notes: ratings failed");
  const rated = new Map((mine.data ?? []).map((r) => [r.note_id, r.helpful]));
  const view = (r: NoteRow): NoteView => ({
    id: r.id, body: r.body, createdAt: r.created_at, isDemo: r.is_demo, isMine: r.author_id === uid,
    bridge: bridge.get(r.id) ?? "needs_more", myRating: rated.get(r.id) ?? null,
  });
  const views = rows.map(view);
  const own = views.find((n) => n.isMine) ?? null;
  return ok({
    shown: views.filter((n) => n.bridge === "shown" && rows.find((r) => r.id === n.id)?.status === "visible"),
    needsRating: verified ? views.filter((n) => !n.isMine && n.bridge === "needs_more") : [],
    mine: own,
    canAdd: verified && !own,
    viewerVerified: verified,
  });
}
