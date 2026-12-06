import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import type { ParentLink, ParentLinkStatus } from "@/types/teen";

// Parent-link queries with the request-scoped client (RLS: the teen, the linked parent,
// staff). Hashes are never selected; writes go through the m5 SQL functions.
type Db = SupabaseClient<Database>;
type DbError = { message?: string; code?: string } | null;

const COLUMNS = "id, teen_id, parent_id, status, approved_at, expires_at, created_at";

export async function createLink(db: Db, emailHash: string, tokenHash: string): Promise<{ id: string | null; error: DbError }> {
  const { data, error } = await db.rpc("create_parent_link", { p_email_hash: emailHash, p_token_hash: tokenHash });
  return { id: (data as string | null) ?? null, error };
}

export async function previewLink(db: Db, tokenHash: string) {
  return db.rpc("parent_link_preview", { p_token_hash: tokenHash });
}

export async function respondLink(db: Db, tokenHash: string, accept: boolean, attest: boolean, consentVersion: string) {
  return db.rpc("respond_parent_link", { p_token_hash: tokenHash, p_accept: accept, p_attest: attest, p_consent_version: consentVersion });
}

export async function revokeLink(db: Db, linkId: string): Promise<DbError> {
  const { error } = await db.rpc("revoke_parent_link", { p_link: linkId });
  return error;
}

/** Links where the caller is the teen or the parent, newest first. */
export async function selectLinks(db: Db, column: "teen_id" | "parent_id", uid: string): Promise<ParentLink[]> {
  const { data, error } = await db.from("parent_links").select(COLUMNS).eq(column, uid).order("created_at", { ascending: false }).limit(20);
  if (error) throw new Error("teen-links: select failed");
  return (data ?? []).map((r) => ({
    id: r.id,
    teenId: r.teen_id,
    parentId: r.parent_id,
    status: r.status as ParentLinkStatus,
    approvedAt: r.approved_at,
    expiresAt: r.expires_at,
    createdAt: r.created_at,
  }));
}
