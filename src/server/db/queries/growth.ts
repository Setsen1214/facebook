import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

// Source queries with the request-scoped client (RLS: staff read, admin write).
type Db = SupabaseClient<Database>;

export type SourceRow = { id: string; slug: string; label: string; kind: string; active: boolean; created_at: string };

export async function createSourceAudited(db: Db, slug: string, label: string, kind: string) {
  return db.rpc("create_source", { p_slug: slug, p_label: label, p_kind: kind });
}

export async function selectSources(db: Db): Promise<SourceRow[]> {
  const { data, error } = await db
    .from("sources")
    .select("id, slug, label, kind, active, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error("sources: select failed");
  return data ?? [];
}

export async function selectSourceSlug(db: Db, id: string): Promise<string | null> {
  const { data, error } = await db.from("sources").select("slug").eq("id", id).maybeSingle();
  if (error) throw new Error("sources: select failed");
  return data?.slug ?? null;
}
