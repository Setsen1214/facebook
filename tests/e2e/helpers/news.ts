// M4 E2E fixtures: service-role outlets and articles (the forms are tested once), rater
// clusters for the bridging check, and ratings by many raters.
import { admin } from "../../rls/harness/admin";

const BODY = "Энэ бол туршилтын мэдээний үндсэн хэсэг бөгөөд хангалттай урт байна.";

/** An approved outlet owned by `ownerId`; returns its id and slug. */
export async function seedOutlet(ownerId: string, name: string): Promise<{ id: string; slug: string }> {
  const slug = `e2e-${crypto.randomUUID().slice(0, 12)}`;
  const { data, error } = await admin().from("outlets").insert({
    name, slug, description: "Туршилтын хэвлэл мэдээллийн байгууллага.", applicant_id: ownerId, status: "approved",
  }).select("id").single();
  if (error || !data) throw new Error(`seed outlet failed: ${error?.message}`);
  await admin().from("outlet_members").insert({ outlet_id: data.id, user_id: ownerId, role: "owner" });
  return { id: data.id, slug };
}

/** A published article with one source; returns its id. */
export async function seedArticle(outletId: string, authorId: string, title: string, publishedAt?: string): Promise<string> {
  const { data, error } = await admin().from("articles").insert({
    outlet_id: outletId, author_id: authorId, author_name: "Туршилтын сэтгүүлч", title, body: BODY,
    ...(publishedAt ? { published_at: publishedAt } : {}),
  }).select("id").single();
  if (error || !data) throw new Error(`seed article failed: ${error?.message}`);
  await admin().from("article_sources").insert({ article_id: data.id, label: "Эх сурвалж", url: "https://example.mn/source" });
  return data.id;
}

/** Puts raters into clusters (the daily job is unit tested); returns a cleanup. */
export async function clusterRaters(groups: [string[], string[]]): Promise<() => Promise<void>> {
  const rows = groups.flatMap((ids, cluster) => ids.map((rater_id) => ({ rater_id, cluster, ratings_count: 5 })));
  const { error } = await admin().from("note_rater_clusters").upsert(rows);
  if (error) throw new Error(`cluster failed: ${error.message}`);
  return async () => {
    await admin().from("note_rater_clusters").delete().in("rater_id", rows.map((r) => r.rater_id));
  };
}

/** Helpful ratings on a note by each rater (service role). */
export async function rateHelpful(noteId: string, raterIds: string[]): Promise<void> {
  const { error } = await admin().from("note_ratings").insert(raterIds.map((rater_id) => ({ note_id: noteId, rater_id, helpful: true })));
  if (error) throw new Error(`ratings failed: ${error.message}`);
}
