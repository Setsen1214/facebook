import type { SupabaseClient } from "@supabase/supabase-js";
import type { UpsertCategoryInput } from "@/server/validators/admin-categories.schema";
import type { Database } from "@/types/database.types";
import type { AdminCategory, CategoryKind } from "@/types/admin";

// Category admin queries (AC-M2-30). Reads with the admin's own client; writes with the
// service client only (categories have no client write grant).
type Db = SupabaseClient<Database>;
type Row = { id: string; kind: string; slug: string; name_mn: string; sort: number; active: boolean };

const toCategory = (r: Row): AdminCategory => ({ id: r.id, kind: r.kind as CategoryKind, slug: r.slug, nameMn: r.name_mn, sort: r.sort, active: r.active });

export async function selectAll(db: Db, kind: CategoryKind): Promise<AdminCategory[]> {
  const { data, error } = await db.from("categories").select("id, kind, slug, name_mn, sort, active")
    .eq("kind", kind).order("sort").order("slug");
  if (error) throw new Error("admin-categories: select failed");
  return (data ?? []).map(toCategory);
}

/** Service client only. Returns the row, or the Postgres error code. */
export async function upsert(service: Db, input: UpsertCategoryInput): Promise<{ row: AdminCategory | null; code: string | null }> {
  const fields = { kind: input.kind, slug: input.slug, name_mn: input.nameMn, sort: input.sort, active: input.active };
  const query = input.id
    ? service.from("categories").update(fields).eq("id", input.id)
    : service.from("categories").insert(fields);
  const { data, error } = await query.select("id, kind, slug, name_mn, sort, active").maybeSingle();
  if (error) return { row: null, code: error.code ?? "unknown" };
  return { row: data ? toCategory(data) : null, code: data ? null : "P0002" };
}
