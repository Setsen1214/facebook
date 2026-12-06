// M4 news fixtures: outlets (approved through the service role or applied through the
// function), articles through publish_article(), notes, ratings and rater clusters.
import { admin } from "./admin";
import type { FreshUser } from "./fresh";
import { TINY_PNG } from "./verification";
import { CONSENT_VERSIONS } from "@/config/consent-versions";

export const SOURCES = [{ label: "Үндэсний статистикийн хороо", url: "https://example.mn/stat" }];
const BODY = "Энэ бол туршилтын мэдээний үндсэн хэсэг бөгөөд хангалттай урт байна.";

/** An approved outlet with `owner` as its owner member (service role); returns its id. */
export async function approvedOutlet(owner: FreshUser, status = "approved"): Promise<string> {
  const slug = `rls-${crypto.randomUUID().slice(0, 12)}`;
  const { data, error } = await admin().from("outlets").insert({
    name: `Туршилтын сонин ${slug.slice(4, 8)}`, slug, description: "Туршилтын хэвлэл мэдээллийн байгууллага.",
    applicant_id: owner.id, status,
  }).select("id").single();
  if (error || !data) throw new Error(`outlet failed: ${error?.message}`);
  const member = await admin().from("outlet_members").insert({ outlet_id: data.id, user_id: owner.id, role: "owner" });
  if (member.error) throw new Error(`outlet member failed: ${member.error.message}`);
  return data.id;
}

/** Uploads a certificate into outlet-docs/<id>/ as the user and applies; returns the rpc result. */
export async function applyAs(u: FreshUser, opts: { upload?: boolean } = {}) {
  const id = crypto.randomUUID();
  const path = `${id}/${crypto.randomUUID()}.png`;
  if (opts.upload ?? true) {
    const up = await u.db.storage.from("outlet-docs").upload(path, TINY_PNG, { contentType: "image/png" });
    if (up.error) throw new Error(`cert upload failed: ${up.error.message}`);
  }
  const res = await u.db.rpc("apply_outlet", {
    p_id: id, p_name: "Шинэ сонин", p_slug: `rls-${id.slice(0, 12)}`, p_description: "Бидний зорилго бол үнэн зөв мэдээлэл түгээх.",
    p_cert_path: path, p_consent_version: CONSENT_VERSIONS.outlet_application,
  });
  return { ...res, id, path };
}

export function publish(u: FreshUser, outletId: string, sources: unknown = SOURCES, title = "Туршилтын мэдээ") {
  return u.db.rpc("publish_article", {
    p_outlet: outletId, p_title: title, p_body: BODY, p_author_name: "Туршилтын сэтгүүлч", p_sources: sources as never,
  });
}

/** Publishes as the user and returns the article id (throws on denial). */
export async function articleAs(u: FreshUser, outletId: string, title?: string): Promise<string> {
  const { data, error } = await publish(u, outletId, SOURCES, title);
  if (error || !data) throw new Error(`publish failed: ${error?.message}`);
  return data;
}

export function noteInsert(u: FreshUser, articleId: string, body = "Энэ мэдээнд дурдсан тоо баримт 2024 оных байна.") {
  return u.db.from("context_notes").insert({ article_id: articleId, author_id: u.id, body }).select("id").single();
}

export async function noteAs(u: FreshUser, articleId: string): Promise<string> {
  const { data, error } = await noteInsert(u, articleId);
  if (error || !data) throw new Error(`note failed: ${error?.message}`);
  return data.id;
}

/** Rates a note; a second rating by the same rater changes the first (as the service does). */
export async function rate(u: FreshUser, noteId: string, helpful: boolean) {
  const res = await u.db.from("note_ratings").insert({ note_id: noteId, rater_id: u.id, helpful });
  if (res.error?.code !== "23505") return res;
  return u.db.from("note_ratings").update({ helpful, updated_at: new Date().toISOString() }).eq("note_id", noteId).eq("rater_id", u.id);
}

/** Puts raters into clusters directly (service role); the cron job is tested separately. */
export async function cluster(rows: { id: string; cluster: 0 | 1; count?: number }[]): Promise<void> {
  const { error } = await admin().from("note_rater_clusters").upsert(
    rows.map((r) => ({ rater_id: r.id, cluster: r.cluster, ratings_count: r.count ?? 5 })),
  );
  if (error) throw new Error(`cluster failed: ${error.message}`);
}

export async function dropClusters(ids: string[]): Promise<void> {
  if (ids.length) await admin().from("note_rater_clusters").delete().in("rater_id", ids);
}
