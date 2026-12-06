// Demo seed step: 6 context notes with ratings from 10 demo raters in two clusters
// (cluster 0 = raters 0-4, cluster 1 = raters 5-9), so the bridging rule (spec data 10)
// shows notes 0 and 1, hides 2, 3 and 5 (rated by one side only or split), and leaves note
// 4 as needs_more. Each rater has at least 5 ratings, so the daily cron reaches the same
// split. note_rater_clusters rows are written for the demo raters only.
import { insertMany } from "../lib/client.ts";
import type { SeedCtx } from "../lib/context.ts";
import { NOTES } from "../data/news-mn.ts";

const C0 = [0, 1, 2, 3, 4], C1 = [5, 6, 7, 8, 9], ALL = [...C0, ...C1];
// Per note: [rater index, helpful][].
const MATRIX: [number, boolean][][] = [
  ALL.map((i) => [i, true]),
  ALL.filter((i) => i !== 4 && i !== 9).map((i) => [i, true]),
  ALL.map((i) => [i, C0.includes(i)]),
  ALL.map((i) => [i, C1.includes(i)]),
  [[0, true], [4, true], [9, true]],
  ALL.map((i) => [i, [0, 1, 5, 6].includes(i)]),
];

export async function seedNotes(ctx: SeedCtx, articleIds: string[]): Promise<void> {
  const raters = ctx.users.slice(0, 10), authors = ctx.users.slice(14, 20);
  const notes = await insertMany(ctx.db, "context_notes", NOTES.map((body, n) => ({
    article_id: articleIds[n]!, author_id: authors[n]!.id, body, status: "visible", is_demo: true,
  })));
  const ratings = MATRIX.flatMap((row, n) => row.map(([i, helpful]) => ({ note_id: notes[n]!.id, rater_id: raters[i]!.id, helpful })));
  await insertMany(ctx.db, "note_ratings", ratings);
  const clusters = raters.map((u, i) => ({
    rater_id: u.id, cluster: C0.includes(i) ? 0 : 1, ratings_count: ratings.filter((x) => x.rater_id === u.id).length,
  }));
  await insertMany(ctx.db, "note_rater_clusters", clusters, "rater_id");
  ctx.log(`seed-demo: context notes ${notes.length}, ratings ${ratings.length}`);
}
