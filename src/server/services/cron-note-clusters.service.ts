import "server-only";
import { clusterRaters, type Rating } from "@/lib/bridging";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/server/db/service-client";
import { ok } from "@/server/http";
import type { ApiResult } from "@/types/api";

// Daily rater clustering for context notes (spec data 10.4, AC-M4-08, AC-M4-09). System
// job: service role. Reads the ratings of notes from the last 90 days (paged, stable
// order), clusters raters with lib/bridging (deterministic 2-means, raters under 5
// ratings left out) and replaces note_rater_clusters in one transaction. No ids are logged.
const PAGE = 1000;

export type NoteClusterResult = { ratings: number; clustered: number };

async function recentRatings(db: ReturnType<typeof getServiceClient>): Promise<Rating[]> {
  const out: Rating[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.rpc("note_ratings_recent").range(from, from + PAGE - 1);
    if (error) throw new Error("cron.note-clusters: reading ratings failed");
    const rows = data ?? [];
    out.push(...rows.map((r) => ({ raterId: r.rater_id, noteId: r.note_id, helpful: r.helpful })));
    if (rows.length < PAGE) return out;
  }
}

export async function computeNoteClusters(): Promise<ApiResult<NoteClusterResult>> {
  const db = getServiceClient();
  const ratings = await recentRatings(db);
  const assignments = clusterRaters(ratings);
  const rows = assignments.map((a) => ({ rater_id: a.raterId, cluster: a.cluster, ratings_count: a.ratingsCount }));
  const { error } = await db.rpc("replace_note_clusters", { p_rows: rows });
  if (error) throw new Error("cron.note-clusters: replacing clusters failed");
  logger.info("cron.note-clusters: done", { ratings: ratings.length, clustered: rows.length });
  return ok({ ratings: ratings.length, clustered: rows.length });
}
